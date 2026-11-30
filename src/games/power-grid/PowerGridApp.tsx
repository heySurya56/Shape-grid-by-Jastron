import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DifficultyLevel, Direction, GameMode } from '../shape-grid/types';
import { DIFFICULTY_LIST, DIFFICULTY_PROFILES } from '../shape-grid/engine/boardEngine';
import {
  ArrowLeft,
  Dices,
  Home,
  Infinity as InfinityIcon,
  Moon,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
  Trophy,
  Undo2,
  Zap,
} from 'lucide-react';

/**
 * POWER GRID — Completely Independent Companion Game
 * Uses its own isolated storage namespace (`power_grid_v1_*`) and numeric power-of-2 merging rules.
 * Never reads or modifies any `shape_grid_v1_*` keys or `shape_grid_db_v1`.
 */

const PG_KEYS = {
  stats: 'power_grid_v1_stats',
  session: 'power_grid_v1_session',
  theme: 'power_grid_v1_theme',
} as const;

interface PowerTile {
  id: string;
  value: number; // 2, 4, 8, 16, ...
  row: number;
  col: number;
  isNew?: boolean;
  justMerged?: boolean;
}

interface PowerConfig {
  mode: GameMode;
  rows: number;
  cols: number;
  difficulty: DifficultyLevel;
  mergeCount: number;
  targetValue: number | null;
}

interface PowerSession {
  config: PowerConfig;
  tiles: PowerTile[];
  score: number;
  moves: number;
  merges: number;
  highestValue: number;
  isGameOver: boolean;
  reachedTarget: boolean;
  continuedPastTarget: boolean;
  undoStack: Array<{ tiles: PowerTile[]; score: number; moves: number; merges: number }>;
}

interface PowerStats {
  bestScore: number;
  highestTile: number;
  gamesPlayed: number;
  totalMerges: number;
}

type PowerScreen = 'home' | 'wish' | 'random' | 'gameplay';

let pgCounter = 0;
function nextPgId(): string {
  pgCounter += 1;
  return `pg_${Date.now().toString(36)}_${pgCounter}`;
}

function loadPgStats(): PowerStats {
  try {
    const raw = window.localStorage.getItem(PG_KEYS.stats);
    if (raw) return { bestScore: 0, highestTile: 2, gamesPlayed: 0, totalMerges: 0, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { bestScore: 0, highestTile: 2, gamesPlayed: 0, totalMerges: 0 };
}

function savePgStats(stats: PowerStats) {
  try {
    window.localStorage.setItem(PG_KEYS.stats, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

function loadPgSession(): PowerSession | null {
  try {
    const raw = window.localStorage.getItem(PG_KEYS.session);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PowerSession;
    if (parsed && parsed.config && Array.isArray(parsed.tiles) && !parsed.isGameOver) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function savePgSession(session: PowerSession | null) {
  try {
    if (!session) window.localStorage.removeItem(PG_KEYS.session);
    else window.localStorage.setItem(PG_KEYS.session, JSON.stringify(session));
  } catch {
    // ignore
  }
}

function getEmptyPgCells(rows: number, cols: number, tiles: PowerTile[]) {
  const occ = new Set(tiles.map((t) => `${t.row}:${t.col}`));
  const out: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!occ.has(`${r}:${c}`)) out.push({ row: r, col: c });
    }
  }
  return out;
}

function hasPgMoves(rows: number, cols: number, tiles: PowerTile[], mergeCount: number): boolean {
  if (tiles.length < rows * cols) return true;
  const grid: (PowerTile | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );
  for (const t of tiles) grid[t.row][t.col] = t;
  for (let r = 0; r < rows; r++) {
    let run = 1;
    for (let c = 1; c < cols; c++) {
      if (grid[r][c] && grid[r][c - 1] && grid[r][c]!.value === grid[r][c - 1]!.value) {
        run += 1;
        if (run >= mergeCount) return true;
      } else run = 1;
    }
  }
  for (let c = 0; c < cols; c++) {
    let run = 1;
    for (let r = 1; r < rows; r++) {
      if (grid[r][c] && grid[r - 1][c] && grid[r][c]!.value === grid[r - 1][c]!.value) {
        run += 1;
        if (run >= mergeCount) return true;
      } else run = 1;
    }
  }
  return false;
}

function spawnPgValue(difficulty: DifficultyLevel): number {
  const r = Math.random();
  if (difficulty === 'explorer') return r < 0.92 ? 2 : 4;
  if (difficulty === 'strategist') return r < 0.85 ? 2 : 4;
  if (difficulty === 'mastermind') return r < 0.65 ? 2 : r < 0.9 ? 4 : 8;
  return r < 0.5 ? 2 : r < 0.8 ? 4 : 8;
}

function createPgBoard(config: PowerConfig): PowerSession {
  const total = config.rows * config.cols;
  const profile = DIFFICULTY_PROFILES[config.difficulty];
  const initialCount = Math.max(2, Math.min(total - 3, Math.round(total * profile.initialFillRatio)));
  const empty = getEmptyPgCells(config.rows, config.cols, []);
  for (let i = empty.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [empty[i], empty[j]] = [empty[j], empty[i]];
  }
  const tiles: PowerTile[] = empty.slice(0, initialCount).map((pos, idx) => ({
    id: nextPgId(),
    value: idx < 2 ? 2 : spawnPgValue(config.difficulty),
    row: pos.row,
    col: pos.col,
    isNew: true,
  }));
  const highestValue = tiles.reduce((m, t) => Math.max(m, t.value), 2);
  return {
    config,
    tiles,
    score: 0,
    moves: 0,
    merges: 0,
    highestValue,
    isGameOver: false,
    reachedTarget: false,
    continuedPastTarget: false,
    undoStack: [],
  };
}

function executePgMove(session: PowerSession, dir: Direction): PowerSession | null {
  const { rows, cols, mergeCount, difficulty, targetValue } = session.config;
  const grid: (PowerTile | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );
  for (const t of session.tiles) grid[t.row][t.col] = t;

  const nextTiles: PowerTile[] = [];
  let moved = false;
  let scoreGained = 0;
  let mergesCount = 0;

  const processLine = (line: PowerTile[]) => {
    const out: PowerTile[] = [];
    let i = 0;
    while (i < line.length) {
      let match = i + mergeCount <= line.length;
      if (match) {
        for (let k = 1; k < mergeCount; k++) {
          if (line[i + k].value !== line[i].value) {
            match = false;
            break;
          }
        }
      }
      if (match) {
        const nextVal = line[i].value * 2;
        scoreGained += nextVal;
        mergesCount += 1;
        out.push({
          id: nextPgId(),
          value: nextVal,
          row: line[i].row,
          col: line[i].col,
          justMerged: true,
        });
        i += mergeCount;
        moved = true;
      } else {
        out.push({ ...line[i], isNew: false, justMerged: false });
        i += 1;
      }
    }
    return out;
  };

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < rows; r++) {
      const line: PowerTile[] = [];
      if (dir === 'left') {
        for (let c = 0; c < cols; c++) if (grid[r][c]) line.push(grid[r][c]!);
      } else {
        for (let c = cols - 1; c >= 0; c--) if (grid[r][c]) line.push(grid[r][c]!);
      }
      const processed = processLine(line);
      processed.forEach((tile, idx) => {
        const targetCol = dir === 'left' ? idx : cols - 1 - idx;
        if (tile.row !== r || tile.col !== targetCol) moved = true;
        nextTiles.push({ ...tile, row: r, col: targetCol });
      });
    }
  } else {
    for (let c = 0; c < cols; c++) {
      const line: PowerTile[] = [];
      if (dir === 'up') {
        for (let r = 0; r < rows; r++) if (grid[r][c]) line.push(grid[r][c]!);
      } else {
        for (let r = rows - 1; r >= 0; r--) if (grid[r][c]) line.push(grid[r][c]!);
      }
      const processed = processLine(line);
      processed.forEach((tile, idx) => {
        const targetRow = dir === 'up' ? idx : rows - 1 - idx;
        if (tile.row !== targetRow || tile.col !== c) moved = true;
        nextTiles.push({ ...tile, row: targetRow, col: c });
      });
    }
  }

  if (!moved) return null;

  const empty = getEmptyPgCells(rows, cols, nextTiles);
  if (empty.length > 0) {
    const pick = empty[Math.floor(Math.random() * empty.length)];
    nextTiles.push({
      id: nextPgId(),
      value: spawnPgValue(difficulty),
      row: pick.row,
      col: pick.col,
      isNew: true,
    });
  }

  const highestValue = nextTiles.reduce((m, t) => Math.max(m, t.value), session.highestValue);
  const isGameOver = !hasPgMoves(rows, cols, nextTiles, mergeCount);
  const reachedTarget = targetValue !== null && highestValue >= targetValue;

  return {
    ...session,
    tiles: nextTiles,
    score: session.score + scoreGained,
    moves: session.moves + 1,
    merges: session.merges + mergesCount,
    highestValue,
    isGameOver,
    reachedTarget: session.reachedTarget || reachedTarget,
    undoStack: [
      ...session.undoStack.slice(-10),
      { tiles: session.tiles, score: session.score, moves: session.moves, merges: session.merges },
    ],
  };
}

function getTileColors(value: number): { bg: string; text: string } {
  const palette: Record<number, { bg: string; text: string }> = {
    2: { bg: '#E2E8F0', text: '#0F172A' },
    4: { bg: '#CBD5E1', text: '#0F172A' },
    8: { bg: '#FDBA74', text: '#431407' },
    16: { bg: '#FB923C', text: '#FFFFFF' },
    32: { bg: '#F97316', text: '#FFFFFF' },
    64: { bg: '#EF4444', text: '#FFFFFF' },
    128: { bg: '#FACC15', text: '#422006' },
    256: { bg: '#EAB308', text: '#FFFFFF' },
    512: { bg: '#10B981', text: '#FFFFFF' },
    1024: { bg: '#06B6D4', text: '#FFFFFF' },
    2048: { bg: '#6366F1', text: '#FFFFFF' },
  };
  return palette[value] ?? { bg: '#8B5CF6', text: '#FFFFFF' };
}

interface PowerGridAppProps {
  onSwitchToShapeGrid: () => void;
}

export const PowerGridApp: React.FC<PowerGridAppProps> = ({ onSwitchToShapeGrid }) => {
  const [screen, setScreen] = useState<PowerScreen>('home');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(PG_KEYS.theme) !== 'light';
    } catch {
      return true;
    }
  });
  const [stats, setStats] = useState<PowerStats>(() => loadPgStats());
  const [session, setSession] = useState<PowerSession | null>(() => loadPgSession());
  const [isPaused, setIsPaused] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);

  // Your Wish & Random config state
  const [wishRows, setWishRows] = useState(4);
  const [wishCols, setWishCols] = useState(4);
  const [wishDiff, setWishDiff] = useState<DifficultyLevel>('strategist');
  const [wishMerge, setWishMerge] = useState(2);

  const rollRandomConfig = (): PowerConfig => {
    const cols = 3 + Math.floor(Math.random() * 4); // 3..6
    const rows = cols + 1 + Math.floor(Math.random() * Math.max(1, 9 - cols)); // strictly rows > cols
    const diffs: DifficultyLevel[] = ['explorer', 'strategist', 'mastermind', 'legend'];
    return {
      mode: 'random',
      rows: Math.min(9, rows),
      cols,
      difficulty: diffs[Math.floor(Math.random() * diffs.length)],
      mergeCount: Math.random() < 0.3 && cols >= 4 ? 3 : 2,
      targetValue: 2048,
    };
  };

  const [randomConfig, setRandomConfig] = useState<PowerConfig>(() => rollRandomConfig());
  const pointerStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(PG_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const startBoard = useCallback((config: PowerConfig) => {
    const fresh = createPgBoard(config);
    setSession(fresh);
    savePgSession(fresh);
    setStats((prev) => {
      const next = { ...prev, gamesPlayed: prev.gamesPlayed + 1 };
      savePgStats(next);
      return next;
    });
    setIsPaused(false);
    setConfirmRestart(false);
    setScreen('gameplay');
  }, []);

  const handleMove = useCallback(
    (dir: Direction) => {
      if (!session || isPaused || confirmRestart || session.isGameOver) return;
      if (session.reachedTarget && !session.continuedPastTarget) return;
      const next = executePgMove(session, dir);
      if (!next) return;
      setSession(next);
      savePgSession(next.isGameOver ? null : next);
      setStats((prev) => {
        const updated: PowerStats = {
          ...prev,
          bestScore: Math.max(prev.bestScore, next.score),
          highestTile: Math.max(prev.highestTile, next.highestValue),
          totalMerges: prev.totalMerges + (next.merges - session.merges),
        };
        savePgStats(updated);
        return updated;
      });
    },
    [session, isPaused, confirmRestart]
  );

  useEffect(() => {
    if (screen !== 'gameplay') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmRestart) setConfirmRestart(false);
        else setIsPaused((p) => !p);
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); handleMove('up'); }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); handleMove('down'); }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); handleMove('left'); }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); handleMove('right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, confirmRestart, handleMove]);

  const handleUndo = () => {
    if (!session || session.undoStack.length === 0) return;
    const prev = session.undoStack[session.undoStack.length - 1];
    const restored: PowerSession = {
      ...session,
      tiles: prev.tiles,
      score: prev.score,
      moves: prev.moves,
      merges: prev.merges,
      isGameOver: false,
      undoStack: session.undoStack.slice(0, -1),
    };
    setSession(restored);
    savePgSession(restored);
  };

  const boardLayout = useMemo(() => {
    const rows = session?.config.rows ?? 4;
    const cols = session?.config.cols ?? 4;
    const cell = Math.max(38, Math.min(82, Math.floor(340 / Math.max(rows, cols))));
    const gap = 8;
    const pad = 12;
    return {
      rows,
      cols,
      cell,
      gap,
      pad,
      width: pad * 2 + cols * cell + (cols - 1) * gap,
      height: pad * 2 + rows * cell + (rows - 1) * gap,
    };
  }, [session?.config.rows, session?.config.cols]);

  return (
    <div className="min-h-[100dvh] bg-[#F4F5F7] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {screen === 'home' && (
        <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-8 py-6 flex flex-col justify-between">
          {/* Top bar with Collection Game Switcher */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-2xl bg-slate-900/[0.06] dark:bg-white/[0.06] border border-slate-900/[0.08] dark:border-white/[0.08]">
              <button
                type="button"
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500 text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                POWER GRID
              </button>
              <button
                type="button"
                onClick={onSwitchToShapeGrid}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                SHAPE GRID
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label="Toggle theme"
              className="p-2.5 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-8">
            <div className="lg:col-span-5 space-y-4 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Zap className="w-4 h-4" />
                <span>Numeric Power Merging · Independent Save</span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-950 dark:text-white">
                POWER GRID
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Classic power-of-two tactical merging (2 → 4 → 8 → 2048+). Your scores, runs, and records stay completely isolated from SHAPE GRID.
              </p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Best <strong className="font-mono-num text-slate-900 dark:text-white">{stats.bestScore.toLocaleString()}</strong>
                </span>
                <span>·</span>
                <span>
                  Peak Tile <strong className="font-mono-num text-slate-900 dark:text-white">{stats.highestTile}</strong>
                </span>
                <span>·</span>
                <span>
                  Runs <strong className="font-mono-num text-slate-900 dark:text-white">{stats.gamesPlayed}</strong>
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3.5">
              <div className="rounded-3xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-300 dark:text-slate-600">4 × 4 · Strategist · Target 2048</div>
                  <h2 className="font-display text-2xl font-bold mt-1">Quick Play</h2>
                  <p className="text-sm text-slate-300 dark:text-slate-600 mt-1">
                    {session && session.moves > 0
                      ? `Resume saved board (${session.score.toLocaleString()} pts) or start fresh.`
                      : 'Launch a standard POWER GRID run immediately.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {session && session.moves > 0 && (
                    <button
                      type="button"
                      onClick={() => setScreen('gameplay')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Resume</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      startBoard({
                        mode: 'quick',
                        rows: 4,
                        cols: 4,
                        difficulty: 'strategist',
                        mergeCount: 2,
                        targetValue: 2048,
                      })
                    }
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-semibold text-sm cursor-pointer ${
                      session && session.moves > 0
                        ? 'bg-white/15 dark:bg-slate-900/15'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{session && session.moves > 0 ? 'New' : 'Play Now'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <button
                  type="button"
                  onClick={() =>
                    startBoard({
                      mode: 'unlimited',
                      rows: 5,
                      cols: 5,
                      difficulty: 'strategist',
                      mergeCount: 2,
                      targetValue: null,
                    })
                  }
                  className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 transition-colors cursor-pointer"
                >
                  <InfinityIcon className="w-5 h-5 text-amber-500" />
                  <div className="mt-3 font-display text-lg font-semibold">Unlimited</div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    5 × 5 endless power climbing beyond 2048.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScreen('wish')}
                  className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 transition-colors cursor-pointer"
                >
                  <Sliders className="w-5 h-5 text-emerald-500" />
                  <div className="mt-3 font-display text-lg font-semibold">Your Wish</div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Custom rows, columns, difficulty & merge count.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRandomConfig(rollRandomConfig());
                    setScreen('random');
                  }}
                  className="text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 transition-colors cursor-pointer"
                >
                  <Dices className="w-5 h-5 text-indigo-500" />
                  <div className="mt-3 font-display text-lg font-semibold">Random</div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Surprise tall rectangular board with reroll.
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            Arrow Keys, WASD, or Swipe to Merge · Esc Pause
          </div>
        </div>
      )}

      {screen === 'wish' && (
        <div className="min-h-[100dvh] max-w-xl mx-auto px-4 py-6 space-y-6">
          <button
            type="button"
            onClick={() => setScreen('home')}
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-950 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>POWER GRID Home</span>
          </button>
          <h1 className="font-display text-3xl font-bold">POWER GRID · Your Wish</h1>
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Rows</span>
                  <span className="font-mono-num font-bold">{wishRows}</span>
                </div>
                <input type="range" min={3} max={8} value={wishRows} onChange={(e) => setWishRows(Number(e.target.value))} className="w-full accent-amber-500" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Columns</span>
                  <span className="font-mono-num font-bold">{wishCols}</span>
                </div>
                <input type="range" min={3} max={8} value={wishCols} onChange={(e) => setWishCols(Number(e.target.value))} className="w-full accent-amber-500" />
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-2">Difficulty</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DIFFICULTY_LIST.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setWishDiff(d.id)}
                    className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      wishDiff === d.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-2">Merge Count</div>
              <div className="grid grid-cols-3 gap-2">
                {[2, 3, 4].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setWishMerge(m)}
                    className={`py-2 rounded-xl text-xs font-semibold font-mono-num cursor-pointer ${
                      wishMerge === m
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    {m}× Merge
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                startBoard({
                  mode: 'wish',
                  rows: wishRows,
                  cols: wishCols,
                  difficulty: wishDiff,
                  mergeCount: wishMerge,
                  targetValue: 2048,
                })
              }
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Launch Custom POWER GRID
            </button>
          </div>
        </div>
      )}

      {screen === 'random' && (
        <div className="min-h-[100dvh] max-w-xl mx-auto px-4 py-6 space-y-6">
          <button
            type="button"
            onClick={() => setScreen('home')}
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-950 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>POWER GRID Home</span>
          </button>
          <h1 className="font-display text-3xl font-bold">POWER GRID · Random</h1>
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <div className="text-[11px] text-slate-500">Grid</div>
                <div className="text-lg font-bold font-mono-num">
                  {randomConfig.rows} × {randomConfig.cols}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <div className="text-[11px] text-slate-500">Difficulty</div>
                <div className="text-sm font-bold mt-1">
                  {DIFFICULTY_PROFILES[randomConfig.difficulty].label}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800">
                <div className="text-[11px] text-slate-500">Merge</div>
                <div className="text-lg font-bold font-mono-num">{randomConfig.mergeCount}×</div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRandomConfig(rollRandomConfig())}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-slate-200 dark:bg-slate-800 font-semibold text-sm cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reroll</span>
              </button>
              <button
                type="button"
                onClick={() => startBoard(randomConfig)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'gameplay' && session && (
        <div className="min-h-[100dvh] max-w-3xl mx-auto px-4 py-4 flex flex-col justify-between select-none">
          <div className="w-full max-w-[460px] mx-auto space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-950 dark:text-white">POWER GRID</strong> ·{' '}
                <span className="font-mono-num">
                  {session.config.rows}×{session.config.cols}
                </span>{' '}
                · {DIFFICULTY_PROFILES[session.config.difficulty].label}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={session.undoStack.length === 0}
                  onClick={handleUndo}
                  aria-label="Undo"
                  className="p-2.5 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestart(true)}
                  aria-label="Restart"
                  className="p-2.5 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaused(true)}
                  aria-label="Pause"
                  className="p-2.5 rounded-xl bg-slate-900/[0.05] dark:bg-white/[0.06] cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Score</div>
                <div className="text-lg font-bold font-mono-num">{session.score.toLocaleString()}</div>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Best</div>
                <div className="text-lg font-bold font-mono-num">
                  {Math.max(stats.bestScore, session.score).toLocaleString()}
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] text-slate-500">Peak Tile</div>
                <div className="text-lg font-bold font-mono-num text-amber-500">
                  {session.highestValue}
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center py-4">
            <div
              className="relative rounded-3xl bg-slate-300/80 dark:bg-slate-800/90 border border-slate-400/20 touch-none"
              style={{ width: boardLayout.width, height: boardLayout.height }}
              onPointerDown={(e) => {
                pointerStart.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                if (!pointerStart.current) return;
                const dx = e.clientX - pointerStart.current.x;
                const dy = e.clientY - pointerStart.current.y;
                pointerStart.current = null;
                if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
                if (Math.abs(dx) > Math.abs(dy)) handleMove(dx > 0 ? 'right' : 'left');
                else handleMove(dy > 0 ? 'down' : 'up');
              }}
            >
              <div
                className="grid absolute inset-0"
                style={{
                  padding: boardLayout.pad,
                  gap: boardLayout.gap,
                  gridTemplateColumns: `repeat(${boardLayout.cols}, ${boardLayout.cell}px)`,
                  gridTemplateRows: `repeat(${boardLayout.rows}, ${boardLayout.cell}px)`,
                }}
              >
                {Array.from({ length: boardLayout.rows * boardLayout.cols }).map((_, i) => (
                  <div key={i} className="rounded-xl bg-slate-200/80 dark:bg-slate-900/70" />
                ))}
              </div>
              {session.tiles.map((t) => {
                const c = getTileColors(t.value);
                const x = boardLayout.pad + t.col * (boardLayout.cell + boardLayout.gap);
                const y = boardLayout.pad + t.row * (boardLayout.cell + boardLayout.gap);
                return (
                  <div
                    key={t.id}
                    className="absolute rounded-xl flex items-center justify-center font-mono-num font-bold shadow-sm transition-transform duration-150"
                    style={{
                      width: boardLayout.cell,
                      height: boardLayout.cell,
                      transform: `translate3d(${x}px, ${y}px, 0)`,
                      backgroundColor: c.bg,
                      color: c.text,
                      fontSize: t.value >= 1024 ? '0.9rem' : '1.15rem',
                    }}
                  >
                    {t.value}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            Moves <span className="font-mono-num">{session.moves}</span> · Merges{' '}
            <span className="font-mono-num">{session.merges}</span>
          </div>

          {confirmRestart && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-xl font-bold">Restart POWER GRID?</h2>
                <p className="text-sm text-slate-500">Start a fresh board with the same rules?</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={() => setConfirmRestart(false)} className="py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-medium cursor-pointer">
                    Cancel
                  </button>
                  <button type="button" onClick={() => startBoard(session.config)} className="py-3 rounded-2xl bg-rose-600 text-white text-sm font-semibold cursor-pointer">
                    Yes, Restart
                  </button>
                </div>
              </div>
            </div>
          )}

          {isPaused && !confirmRestart && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 space-y-4 text-center">
                <h2 className="font-display text-2xl font-bold">Paused</h2>
                <button type="button" onClick={() => setIsPaused(false)} className="w-full py-3.5 rounded-2xl bg-amber-500 text-slate-950 font-semibold text-sm cursor-pointer">
                  Resume
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={() => { setIsPaused(false); setConfirmRestart(true); }} className="py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-medium cursor-pointer">
                    Restart
                  </button>
                  <button type="button" onClick={() => { setIsPaused(false); setScreen('home'); }} className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-medium cursor-pointer">
                    <Home className="w-4 h-4" />
                    <span>Home</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {session.reachedTarget && !session.continuedPastTarget && !session.isGameOver && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 text-center space-y-4">
                <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                <h2 className="font-display text-2xl font-bold">2048 Reached!</h2>
                <button
                  type="button"
                  onClick={() => setSession({ ...session, continuedPastTarget: true })}
                  className="w-full py-3.5 rounded-2xl bg-amber-500 text-slate-950 font-semibold text-sm cursor-pointer"
                >
                  Continue Endless
                </button>
                <button type="button" onClick={() => setScreen('home')} className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-medium cursor-pointer">
                  Home
                </button>
              </div>
            </div>
          )}

          {session.isGameOver && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 p-6 text-center space-y-4">
                <h2 className="font-display text-2xl font-bold">Board Complete</h2>
                <div className="text-2xl font-bold font-mono-num">{session.score.toLocaleString()} pts</div>
                <button type="button" onClick={() => startBoard(session.config)} className="w-full py-3.5 rounded-2xl bg-amber-500 text-slate-950 font-semibold text-sm cursor-pointer">
                  Play Again
                </button>
                <button type="button" onClick={() => setScreen('home')} className="w-full py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-medium cursor-pointer">
                  Home
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PowerGridApp;
