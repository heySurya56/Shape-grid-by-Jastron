/**
 * POWER GRID — Pure Mathematical Puzzle Engine
 *
 * Core Rules:
 * - Arbitrary positive integer base B > 1 (e.g., 2, 3, 5, 10, 7, 12, 99...).
 * - Custom independent rows (2..10) and columns (2..10), supporting square & rectangular grids.
 * - Custom merge count K >= 2 (validated against max(rows, cols)).
 * - Progression rule: K identical tiles of value V = B^e merge into 1 tile of value V * B = B^(e+1).
 * - Deterministic greedy edge-first grouping:
 *   When sliding toward an edge, tiles along each line are scanned starting from that edge.
 *   If the next K consecutive tiles share the exact same exponent, all K combine into ONE upgraded
 *   tile of exponent + 1, and the scanner advances by K (so a newly created tile NEVER merges
 *   again in the same move, and extra matching tiles beyond K are preserved intact, e.g. 5 matching
 *   tiles with K = 3 yield [merged(e+1), tile(e), tile(e)]).
 * - Invalid moves (where zero tiles slide or merge) do NOT spawn new tiles and do NOT mutate state.
 * - Scoring uses pure BigInt arithmetic with zero Number precision loss.
 */

import type {
  BigIntString,
  PowerConfig,
  PowerDifficulty,
  PowerDirection,
  PowerSession,
  PowerTile,
} from '../types';
import {
  addBigIntStr,
  getDefaultTargetExponent,
  maxBigIntStr,
  parseSafeBigInt,
  powBigInt,
} from './bigIntMath';

export interface PowerDifficultyProfile {
  id: PowerDifficulty;
  label: string;
  tagline: string;
  description: string;
  initialFillRatio: number;
  spawnWeights: Array<{ offset: number; probability: number }>; // offset added to startingExponent
  doubleSpawnChance: number;
  scoreScaleNum: number; // Integer numerator (denominator = 100) for exact BigInt score scaling
  scoreScaleDen: number;
  xpMultiplier: number;
  accentHex: string;
}

export const POWER_DIFFICULTY_PROFILES: Record<PowerDifficulty, PowerDifficultyProfile> = {
  explorer: {
    id: 'explorer',
    label: 'Explorer',
    tagline: 'Gentle pace & open board',
    description:
      'Lower starting density (~18% filled). Spawns 92% base tiles and 8% tier+1 tiles. Single tile spawn per move.',
    initialFillRatio: 0.18,
    spawnWeights: [
      { offset: 0, probability: 0.92 },
      { offset: 1, probability: 0.08 },
    ],
    doubleSpawnChance: 0,
    scoreScaleNum: 100,
    scoreScaleDen: 100,
    xpMultiplier: 1.0,
    accentHex: '#10B981',
  },
  strategist: {
    id: 'strategist',
    label: 'Strategist',
    tagline: 'Balanced tactical depth',
    description:
      'Moderate density (~24% filled). Spawns 80% base, 18% tier+1, 2% tier+2 tiles with an 8% chance of double spawn.',
    initialFillRatio: 0.24,
    spawnWeights: [
      { offset: 0, probability: 0.8 },
      { offset: 1, probability: 0.18 },
      { offset: 2, probability: 0.02 },
    ],
    doubleSpawnChance: 0.08,
    scoreScaleNum: 125,
    scoreScaleDen: 100,
    xpMultiplier: 1.25,
    accentHex: '#3B82F6',
  },
  mastermind: {
    id: 'mastermind',
    label: 'Mastermind',
    tagline: 'Tight board & mixed spawns',
    description:
      'Higher starting density (~32% filled). Spawns 62% base, 28% tier+1, 10% tier+2 tiles with 18% double-spawn pressure.',
    initialFillRatio: 0.32,
    spawnWeights: [
      { offset: 0, probability: 0.62 },
      { offset: 1, probability: 0.28 },
      { offset: 2, probability: 0.1 },
    ],
    doubleSpawnChance: 0.18,
    scoreScaleNum: 160,
    scoreScaleDen: 100,
    xpMultiplier: 1.6,
    accentHex: '#F59E0B',
  },
  legend: {
    id: 'legend',
    label: 'Legend',
    tagline: 'Maximum board pressure',
    description:
      'Dense starting board (~40% filled). Spawns 48% base, 32% tier+1, 20% tier+2 tiles with 30% double-spawn pressure.',
    initialFillRatio: 0.4,
    spawnWeights: [
      { offset: 0, probability: 0.48 },
      { offset: 1, probability: 0.32 },
      { offset: 2, probability: 0.2 },
    ],
    doubleSpawnChance: 0.3,
    scoreScaleNum: 210,
    scoreScaleDen: 100,
    xpMultiplier: 2.1,
    accentHex: '#F43F5E',
  },
};

export const POWER_DIFFICULTY_LIST: PowerDifficultyProfile[] = [
  POWER_DIFFICULTY_PROFILES.explorer,
  POWER_DIFFICULTY_PROFILES.strategist,
  POWER_DIFFICULTY_PROFILES.mastermind,
  POWER_DIFFICULTY_PROFILES.legend,
];

export const BASE_PRESETS = [2, 3, 5, 10] as const;
export const GRID_PRESETS = [
  { rows: 4, cols: 4, label: '4 × 4' },
  { rows: 5, cols: 5, label: '5 × 5' },
  { rows: 6, cols: 6, label: '6 × 6' },
  { rows: 7, cols: 7, label: '7 × 7' },
] as const;

let tileIdSeq = 0;
export function nextPowerTileId(): string {
  tileIdSeq += 1;
  return `pgt_${Date.now().toString(36)}_${tileIdSeq}`;
}

export function buildConfigKey(config: Pick<PowerConfig, 'base' | 'rows' | 'cols' | 'mergeCount' | 'difficulty'>): string {
  return `b${config.base}_r${config.rows}_c${config.cols}_k${config.mergeCount}_${config.difficulty}`;
}

export function getRecommendedInitialCount(rows: number, cols: number, difficulty: PowerDifficulty): number {
  const total = rows * cols;
  const profile = POWER_DIFFICULTY_PROFILES[difficulty];
  const raw = Math.round(total * profile.initialFillRatio);
  return Math.max(2, Math.min(total - 2, raw));
}

export function createDefaultQuickConfig(): PowerConfig {
  return {
    base: 2,
    rows: 4,
    cols: 4,
    mergeCount: 2,
    startingExponent: 1,
    initialTileCount: 3,
    difficulty: 'strategist',
    targetExponent: getDefaultTargetExponent(2, 1), // 2^11 = 2048
    modeLabel: 'quick',
  };
}

export interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
  sanitized: PowerConfig;
}

export function validatePowerConfig(input: Partial<PowerConfig>): ConfigValidationResult {
  const errors: string[] = [];

  const rawBase = Number(input.base);
  const baseValid = Number.isInteger(rawBase) && rawBase >= 2 && rawBase <= 9999;
  if (!baseValid) {
    errors.push('Base must be a whole integer between 2 and 9,999.');
  }
  const base = baseValid ? rawBase : Math.max(2, Math.min(9999, Math.trunc(Number.isFinite(rawBase) ? rawBase : 2)));

  const rawRows = Number(input.rows);
  const rowsValid = Number.isInteger(rawRows) && rawRows >= 2 && rawRows <= 10;
  if (!rowsValid) {
    errors.push('Rows must be a whole integer between 2 and 10.');
  }
  const rows = rowsValid ? rawRows : Math.max(2, Math.min(10, Math.trunc(Number.isFinite(rawRows) ? rawRows : 4)));

  const rawCols = Number(input.cols);
  const colsValid = Number.isInteger(rawCols) && rawCols >= 2 && rawCols <= 10;
  if (!colsValid) {
    errors.push('Columns must be a whole integer between 2 and 10.');
  }
  const cols = colsValid ? rawCols : Math.max(2, Math.min(10, Math.trunc(Number.isFinite(rawCols) ? rawCols : 4)));

  const maxAllowedMerge = Math.max(2, Math.min(6, Math.max(rows, cols)));
  const rawMerge = Number(input.mergeCount);
  const mergeValid = Number.isInteger(rawMerge) && rawMerge >= 2 && rawMerge <= maxAllowedMerge;
  if (!mergeValid) {
    errors.push(`Merge count must be between 2 and ${maxAllowedMerge} for a ${rows}×${cols} board.`);
  }
  const mergeCount = mergeValid
    ? rawMerge
    : Math.max(2, Math.min(maxAllowedMerge, Math.trunc(Number.isFinite(rawMerge) ? rawMerge : 2)));

  const rawStartExp = Number(input.startingExponent ?? 1);
  const startExpValid = Number.isInteger(rawStartExp) && rawStartExp >= 1 && rawStartExp <= 12;
  if (!startExpValid) {
    errors.push('Starting tile step must be between 1 and 12.');
  }
  const startingExponent = startExpValid ? rawStartExp : 1;

  const difficulty: PowerDifficulty =
    input.difficulty && input.difficulty in POWER_DIFFICULTY_PROFILES
      ? input.difficulty
      : 'strategist';

  const totalCells = rows * cols;
  const maxInitial = Math.max(2, totalCells - 1);
  const rawInitial = Number(input.initialTileCount ?? getRecommendedInitialCount(rows, cols, difficulty));
  const initialValid = Number.isInteger(rawInitial) && rawInitial >= 2 && rawInitial <= maxInitial;
  if (!initialValid) {
    errors.push(`Initial tile count must be between 2 and ${maxInitial} on a ${rows}×${cols} grid.`);
  }
  const initialTileCount = initialValid
    ? rawInitial
    : Math.max(2, Math.min(maxInitial, getRecommendedInitialCount(rows, cols, difficulty)));

  const targetExponent =
    input.targetExponent === null
      ? null
      : typeof input.targetExponent === 'number' && Number.isInteger(input.targetExponent)
        ? Math.max(startingExponent + 2, input.targetExponent)
        : getDefaultTargetExponent(base, startingExponent);

  const modeLabel = input.modeLabel ?? (targetExponent === null ? 'endless' : 'custom');

  return {
    valid: errors.length === 0,
    errors,
    sanitized: {
      base,
      rows,
      cols,
      mergeCount,
      startingExponent,
      initialTileCount,
      difficulty,
      targetExponent,
      modeLabel,
    },
  };
}

export function getEmptyCells(rows: number, cols: number, tiles: PowerTile[]): Array<{ row: number; col: number }> {
  const occupied = new Set<string>();
  for (const t of tiles) {
    occupied.add(`${t.row}:${t.col}`);
  }
  const empty: Array<{ row: number; col: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!occupied.has(`${r}:${c}`)) {
        empty.push({ row: r, col: c });
      }
    }
  }
  return empty;
}

export function pickSpawnExponent(
  config: Pick<PowerConfig, 'difficulty' | 'startingExponent'>,
  rng: () => number = Math.random
): number {
  const profile = POWER_DIFFICULTY_PROFILES[config.difficulty];
  const roll = rng();
  let acc = 0;
  for (const entry of profile.spawnWeights) {
    acc += entry.probability;
    if (roll <= acc) {
      return config.startingExponent + entry.offset;
    }
  }
  return config.startingExponent;
}

export function createTile(base: number, exponent: number, row: number, col: number, flags?: { isNew?: boolean; justMerged?: boolean }): PowerTile {
  return {
    id: nextPowerTileId(),
    exponent,
    valueStr: powBigInt(base, exponent).toString(),
    row,
    col,
    isNew: flags?.isNew ?? false,
    justMerged: flags?.justMerged ?? false,
  };
}

export function hasValidMoves(rows: number, cols: number, tiles: PowerTile[], mergeCount: number): boolean {
  if (tiles.length === 0) return true;
  if (tiles.length < rows * cols) return true;

  const grid: (PowerTile | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );
  for (const t of tiles) {
    if (t.row >= 0 && t.row < rows && t.col >= 0 && t.col < cols) {
      grid[t.row][t.col] = t;
    }
  }

  // Horizontal runs of >= mergeCount identical exponents
  if (cols >= mergeCount) {
    for (let r = 0; r < rows; r++) {
      let run = 1;
      for (let c = 1; c < cols; c++) {
        const cur = grid[r][c];
        const prev = grid[r][c - 1];
        if (cur && prev && cur.exponent === prev.exponent) {
          run += 1;
          if (run >= mergeCount) return true;
        } else {
          run = 1;
        }
      }
    }
  }

  // Vertical runs of >= mergeCount identical exponents
  if (rows >= mergeCount) {
    for (let c = 0; c < cols; c++) {
      let run = 1;
      for (let r = 1; r < rows; r++) {
        const cur = grid[r][c];
        const prev = grid[r - 1][c];
        if (cur && prev && cur.exponent === prev.exponent) {
          run += 1;
          if (run >= mergeCount) return true;
        } else {
          run = 1;
        }
      }
    }
  }

  return false;
}

export function createPowerSession(
  rawConfig: Partial<PowerConfig>,
  rng: () => number = Math.random
): PowerSession {
  const { sanitized: config } = validatePowerConfig(rawConfig);
  const empty = getEmptyCells(config.rows, config.cols, []);

  // Fisher-Yates shuffle
  for (let i = empty.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [empty[i], empty[j]] = [empty[j], empty[i]];
  }

  const chosen = empty.slice(0, config.initialTileCount);
  const tiles: PowerTile[] = chosen.map((cell, idx) => {
    // Guarantee at least `min(mergeCount, initialTileCount)` tiles start at startingExponent for immediate clarity
    const exp = idx < Math.min(config.mergeCount, config.initialTileCount)
      ? config.startingExponent
      : pickSpawnExponent(config, rng);
    return createTile(config.base, exp, cell.row, cell.col, { isNew: true });
  });

  // Ensure initial board is always playable
  if (!hasValidMoves(config.rows, config.cols, tiles, config.mergeCount) && tiles.length > 0) {
    tiles.pop();
  }

  let maxExponent = config.startingExponent;
  let maxTileValueStr = powBigInt(config.base, config.startingExponent).toString();
  for (const t of tiles) {
    if (t.exponent > maxExponent) {
      maxExponent = t.exponent;
      maxTileValueStr = t.valueStr;
    }
  }

  const now = Date.now();
  return {
    id: `pgs_${now.toString(36)}_${Math.floor(rng() * 1e6).toString(36)}`,
    configKey: buildConfigKey(config),
    config,
    tiles,
    scoreStr: '0',
    moves: 0,
    merges: 0,
    maxExponent,
    maxTileValueStr,
    maxSingleMoveMerges: 0,
    chainComboMoves: 0,
    startedAt: now,
    updatedAt: now,
    durationSeconds: 0,
    isGameOver: false,
    reachedTarget: false,
    continuedPastTarget: false,
    validSessionCounted: false,
    hasUsedUndo: false,
    undoStack: [],
  };
}

export interface PowerMoveOutcome {
  moved: boolean;
  tiles: PowerTile[];
  scoreGainedStr: BigIntString;
  mergesInMove: number;
  mergedExponents: number[];
  highestMergedExponent: number;
  maxExponent: number;
  maxTileValueStr: BigIntString;
  spawnedTiles: PowerTile[];
  isGameOver: boolean;
  reachedTarget: boolean;
}

/**
 * Pure deterministic board transition (supports injectable RNG for unit tests).
 */
export function executeBoardMove(
  tiles: PowerTile[],
  direction: PowerDirection,
  config: PowerConfig,
  previousMaxExponent: number,
  rng: () => number = Math.random
): PowerMoveOutcome {
  const { rows, cols, base, mergeCount, difficulty, targetExponent } = config;
  const profile = POWER_DIFFICULTY_PROFILES[difficulty];

  const grid: (PowerTile | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );
  for (const t of tiles) {
    if (t.row >= 0 && t.row < rows && t.col >= 0 && t.col < cols) {
      grid[t.row][t.col] = t;
    }
  }

  const nextTiles: PowerTile[] = [];
  let moved = false;
  let mergesInMove = 0;
  let scoreGainedBig = 0n;
  const mergedExponents: number[] = [];

  const processLine = (line: PowerTile[]): PowerTile[] => {
    const out: PowerTile[] = [];
    let i = 0;
    while (i < line.length) {
      let canMerge = i + mergeCount <= line.length;
      if (canMerge) {
        const exp0 = line[i].exponent;
        for (let k = 1; k < mergeCount; k++) {
          if (line[i + k].exponent !== exp0) {
            canMerge = false;
            break;
          }
        }
      }

      if (canMerge) {
        const nextExp = line[i].exponent + 1;
        const nextVal = powBigInt(base, nextExp);
        // Exact BigInt scoring: upgraded tile value * difficulty scale * mergeCount factor
        const scaled =
          (nextVal * BigInt(profile.scoreScaleNum) * BigInt(mergeCount)) /
          BigInt(profile.scoreScaleDen * 2);
        scoreGainedBig += scaled > 0n ? scaled : 1n;
        mergesInMove += 1;
        mergedExponents.push(nextExp);

        out.push({
          id: nextPowerTileId(),
          exponent: nextExp,
          valueStr: nextVal.toString(),
          row: line[i].row,
          col: line[i].col,
          isNew: false,
          justMerged: true,
        });
        i += mergeCount;
        moved = true;
      } else {
        out.push({
          ...line[i],
          isNew: false,
          justMerged: false,
        });
        i += 1;
      }
    }
    return out;
  };

  if (direction === 'left' || direction === 'right') {
    for (let r = 0; r < rows; r++) {
      const line: PowerTile[] = [];
      if (direction === 'left') {
        for (let c = 0; c < cols; c++) if (grid[r][c]) line.push(grid[r][c]!);
      } else {
        for (let c = cols - 1; c >= 0; c--) if (grid[r][c]) line.push(grid[r][c]!);
      }
      const processed = processLine(line);
      processed.forEach((tile, idx) => {
        const targetCol = direction === 'left' ? idx : cols - 1 - idx;
        if (tile.row !== r || tile.col !== targetCol) {
          moved = true;
        }
        nextTiles.push({
          ...tile,
          row: r,
          col: targetCol,
        });
      });
    }
  } else {
    for (let c = 0; c < cols; c++) {
      const line: PowerTile[] = [];
      if (direction === 'up') {
        for (let r = 0; r < rows; r++) if (grid[r][c]) line.push(grid[r][c]!);
      } else {
        for (let r = rows - 1; r >= 0; r--) if (grid[r][c]) line.push(grid[r][c]!);
      }
      const processed = processLine(line);
      processed.forEach((tile, idx) => {
        const targetRow = direction === 'up' ? idx : rows - 1 - idx;
        if (tile.row !== targetRow || tile.col !== c) {
          moved = true;
        }
        nextTiles.push({
          ...tile,
          row: targetRow,
          col: c,
        });
      });
    }
  }

  if (!moved) {
    const prevVal = powBigInt(base, previousMaxExponent).toString();
    return {
      moved: false,
      tiles,
      scoreGainedStr: '0',
      mergesInMove: 0,
      mergedExponents: [],
      highestMergedExponent: 0,
      maxExponent: previousMaxExponent,
      maxTileValueStr: prevVal,
      spawnedTiles: [],
      isGameOver: !hasValidMoves(rows, cols, tiles, mergeCount),
      reachedTarget: targetExponent !== null && previousMaxExponent >= targetExponent,
    };
  }

  // Multi-merge combo bonus (+25% per additional merge in same move, pure BigInt)
  if (mergesInMove > 1) {
    const bonusMultiplierNum = BigInt(4 + (mergesInMove - 1));
    scoreGainedBig = (scoreGainedBig * bonusMultiplierNum) / 4n;
  }

  // Spawn new tile(s) ONLY because move was valid
  const spawnedTiles: PowerTile[] = [];
  const empty = getEmptyCells(rows, cols, nextTiles);
  if (empty.length > 0) {
    const wantTwo =
      empty.length >= 2 &&
      profile.doubleSpawnChance > 0 &&
      rng() < profile.doubleSpawnChance;
    const spawnCount = wantTwo ? 2 : 1;

    for (let s = 0; s < spawnCount; s++) {
      const pickIdx = Math.floor(rng() * empty.length);
      const cell = empty.splice(pickIdx, 1)[0];
      const spawnExp = pickSpawnExponent(config, rng);
      const spawned = createTile(base, spawnExp, cell.row, cell.col, { isNew: true });
      nextTiles.push(spawned);
      spawnedTiles.push(spawned);
    }
  }

  let maxExponent = previousMaxExponent;
  let maxTileValueStr = powBigInt(base, previousMaxExponent).toString();
  for (const t of nextTiles) {
    if (t.exponent > maxExponent) {
      maxExponent = t.exponent;
      maxTileValueStr = t.valueStr;
    }
  }

  const highestMergedExponent = mergedExponents.reduce((m, e) => Math.max(m, e), 0);
  const isGameOver = !hasValidMoves(rows, cols, nextTiles, mergeCount);
  const reachedTarget = targetExponent !== null && maxExponent >= targetExponent;

  return {
    moved: true,
    tiles: nextTiles,
    scoreGainedStr: scoreGainedBig.toString(),
    mergesInMove,
    mergedExponents,
    highestMergedExponent,
    maxExponent,
    maxTileValueStr,
    spawnedTiles,
    isGameOver,
    reachedTarget,
  };
}

/**
 * Applies a validated move to a full PowerSession, preserving an exact undo snapshot.
 */
export function applyMoveToSession(
  session: PowerSession,
  direction: PowerDirection,
  rng: () => number = Math.random
): { session: PowerSession; outcome: PowerMoveOutcome } | null {
  if (session.isGameOver) return null;

  const outcome = executeBoardMove(
    session.tiles,
    direction,
    session.config,
    session.maxExponent,
    rng
  );

  if (!outcome.moved) return null;

  const snapshot = {
    tiles: session.tiles.map((t) => ({ ...t, isNew: false, justMerged: false })),
    scoreStr: session.scoreStr,
    moves: session.moves,
    merges: session.merges,
    maxExponent: session.maxExponent,
    maxTileValueStr: session.maxTileValueStr,
    maxSingleMoveMerges: session.maxSingleMoveMerges,
    chainComboMoves: session.chainComboMoves,
    undoneOnce: session.hasUsedUndo,
  };

  const nextScoreStr = addBigIntStr(session.scoreStr, outcome.scoreGainedStr);
  const nextMaxVal = maxBigIntStr(session.maxTileValueStr, outcome.maxTileValueStr);

  const nextSession: PowerSession = {
    ...session,
    tiles: outcome.tiles,
    scoreStr: nextScoreStr,
    moves: session.moves + 1,
    merges: session.merges + outcome.mergesInMove,
    maxExponent: Math.max(session.maxExponent, outcome.maxExponent),
    maxTileValueStr: nextMaxVal,
    maxSingleMoveMerges: Math.max(session.maxSingleMoveMerges, outcome.mergesInMove),
    chainComboMoves: session.chainComboMoves + (outcome.mergesInMove >= 2 ? 1 : 0),
    updatedAt: Date.now(),
    isGameOver: outcome.isGameOver,
    reachedTarget: session.reachedTarget || outcome.reachedTarget,
    undoStack: [...session.undoStack.slice(-14), snapshot],
  };

  return { session: nextSession, outcome };
}

/**
 * Restores the exact previous board, score, moves, merges, and max tile without inflating stats.
 */
export function undoSessionMove(session: PowerSession): PowerSession | null {
  if (session.undoStack.length === 0) return null;
  const last = session.undoStack[session.undoStack.length - 1];
  return {
    ...session,
    tiles: last.tiles,
    scoreStr: last.scoreStr,
    moves: last.moves,
    merges: last.merges,
    maxExponent: last.maxExponent,
    maxTileValueStr: last.maxTileValueStr,
    maxSingleMoveMerges: last.maxSingleMoveMerges,
    chainComboMoves: last.chainComboMoves,
    isGameOver: false,
    hasUsedUndo: true,
    updatedAt: Date.now(),
    undoStack: session.undoStack.slice(0, -1),
  };
}

/**
 * Checks whether a session qualifies as a valid completed session for stats/streaks.
 * Requires at least 3 valid moves and at least 1 merge (prevents instant start/quit farming).
 */
export function isValidCompletedSession(session: PowerSession): boolean {
  return session.moves >= 3 && session.merges >= 1 && parseSafeBigInt(session.scoreStr) > 0n;
}
