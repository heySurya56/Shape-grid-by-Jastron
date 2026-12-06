import type {
  BoardThemeId,
  DifficultyLevel,
  Direction,
  GameConfig,
  MoveResult,
  ProgressionStyle,
  Tile,
} from '../types';
import { calculateMoveScore } from './scoring';

let tileCounter = 0;
export function nextTileId(): string {
  tileCounter += 1;
  return `sg_t_${Date.now().toString(36)}_${tileCounter}`;
}

export interface DifficultyProfile {
  id: DifficultyLevel;
  label: string;
  tagline: string;
  description: string;
  initialFillRatio: number; // fraction of cells filled initially
  spawnWeights: Array<{ offset: number; weight: number }>; // offset above min starting shape
  doubleSpawnChance: number; // chance of spawning 2 tiles on a non-merge move
  clusterBias: number; // probability of placing matching shapes adjacent at start
  scoreMultiplier: number;
  xpMultiplier: number;
  defaultUndoAllowed: boolean;
}

export const DIFFICULTY_PROFILES: Record<DifficultyLevel, DifficultyProfile> = {
  explorer: {
    id: 'explorer',
    label: 'Explorer',
    tagline: 'Open & Forgiving',
    description: 'Generous open space, clustered opening shapes, and gentle spawns.',
    initialFillRatio: 0.14,
    spawnWeights: [
      { offset: 0, weight: 0.92 },
      { offset: 1, weight: 0.08 },
    ],
    doubleSpawnChance: 0,
    clusterBias: 0.72,
    scoreMultiplier: 0.9,
    xpMultiplier: 0.9,
    defaultUndoAllowed: true,
  },
  strategist: {
    id: 'strategist',
    label: 'Strategist',
    tagline: 'Balanced Classic',
    description: 'Standard board density with steady progression and tactical rhythm.',
    initialFillRatio: 0.2,
    spawnWeights: [
      { offset: 0, weight: 0.8 },
      { offset: 1, weight: 0.2 },
    ],
    doubleSpawnChance: 0,
    clusterBias: 0.35,
    scoreMultiplier: 1.0,
    xpMultiplier: 1.15,
    defaultUndoAllowed: true,
  },
  mastermind: {
    id: 'mastermind',
    label: 'Mastermind',
    tagline: 'Tight & Tactical',
    description: 'Denser opening layout, mixed shape tiers, and tighter maneuvering space.',
    initialFillRatio: 0.34,
    spawnWeights: [
      { offset: 0, weight: 0.6 },
      { offset: 1, weight: 0.28 },
      { offset: 2, weight: 0.12 },
    ],
    doubleSpawnChance: 0.18,
    clusterBias: 0.12,
    scoreMultiplier: 1.35,
    xpMultiplier: 1.5,
    defaultUndoAllowed: false,
  },
  legend: {
    id: 'legend',
    label: 'Legend',
    tagline: 'Extreme Precision',
    description: 'Crowded starting grid with multi-tier shapes and relentless spawn pressure.',
    initialFillRatio: 0.48,
    spawnWeights: [
      { offset: 0, weight: 0.45 },
      { offset: 1, weight: 0.32 },
      { offset: 2, weight: 0.16 },
      { offset: 3, weight: 0.07 },
    ],
    doubleSpawnChance: 0.34,
    clusterBias: 0.05,
    scoreMultiplier: 1.85,
    xpMultiplier: 2.0,
    defaultUndoAllowed: false,
  },
};

export const DIFFICULTY_LIST: DifficultyProfile[] = [
  DIFFICULTY_PROFILES.explorer,
  DIFFICULTY_PROFILES.strategist,
  DIFFICULTY_PROFILES.mastermind,
  DIFFICULTY_PROFILES.legend,
];

export function createQuickPlayConfig(
  boardTheme: BoardThemeId = 'atelier',
  progressionStyle: ProgressionStyle = 'classic'
): GameConfig {
  return {
    mode: 'quick',
    rows: 4,
    cols: 4,
    difficulty: 'strategist',
    mergeCount: 2,
    startingShapes: [1, 2],
    initialTileCount: 3,
    boardTheme,
    progressionStyle,
    targetShapeLevel: 10, // Crystal milestone (can continue endless after reaching!)
    allowUndo: true,
    showEvolutionStrip: true,
    challengeLabel: 'Forge Crystal',
  };
}

export function createUnlimitedConfig(
  rows = 5,
  cols = 5,
  difficulty: DifficultyLevel = 'strategist',
  boardTheme: BoardThemeId = 'atelier',
  progressionStyle: ProgressionStyle = 'classic'
): GameConfig {
  const profile = DIFFICULTY_PROFILES[difficulty];
  const totalCells = rows * cols;
  const initialTileCount = Math.max(2, Math.min(totalCells - 4, Math.round(totalCells * profile.initialFillRatio)));
  return {
    mode: 'unlimited',
    rows,
    cols,
    difficulty,
    mergeCount: 2,
    startingShapes: difficulty === 'legend' ? [1, 2, 3] : [1, 2],
    initialTileCount,
    boardTheme,
    progressionStyle,
    targetShapeLevel: null, // No fixed final progression target!
    allowUndo: profile.defaultUndoAllowed,
    showEvolutionStrip: true,
    challengeLabel: 'Endless Ascension',
  };
}

function buildGrid(rows: number, cols: number, tiles: Tile[]): (Tile | null)[][] {
  const grid: (Tile | null)[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  );
  for (const t of tiles) {
    if (t.row >= 0 && t.row < rows && t.col >= 0 && t.col < cols) {
      grid[t.row][t.col] = t;
    }
  }
  return grid;
}

export function getEmptyCells(rows: number, cols: number, tiles: Tile[]): Array<{ row: number; col: number }> {
  const occupied = new Set(tiles.map((t) => `${t.row}:${t.col}`));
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

function pickSpawnLevel(config: GameConfig): number {
  const baseLevels = config.startingShapes.length > 0 ? [...config.startingShapes].sort((a, b) => a - b) : [1];
  const minLevel = baseLevels[0];
  const profile = DIFFICULTY_PROFILES[config.difficulty];
  const r = Math.random();
  let acc = 0;
  for (const entry of profile.spawnWeights) {
    acc += entry.weight;
    if (r <= acc) {
      // Favor configured starting shapes when available
      if (entry.offset < baseLevels.length) {
        return baseLevels[entry.offset];
      }
      return minLevel + entry.offset;
    }
  }
  return minLevel;
}

/**
 * Checks whether ANY valid move exists in any of the 4 directions for the given board and mergeCount.
 */
export function hasValidMoves(rows: number, cols: number, tiles: Tile[], mergeCount: number): boolean {
  if (tiles.length < rows * cols) return true;
  const grid = buildGrid(rows, cols, tiles);
  const needed = Math.max(2, mergeCount);

  // Check every row for a consecutive run of `needed` matching shapes
  for (let r = 0; r < rows; r++) {
    let run = 1;
    for (let c = 1; c < cols; c++) {
      const prev = grid[r][c - 1];
      const curr = grid[r][c];
      if (prev && curr && prev.level === curr.level) {
        run += 1;
        if (run >= needed) return true;
      } else {
        run = 1;
      }
    }
  }

  // Check every column for a consecutive run of `needed` matching shapes
  for (let c = 0; c < cols; c++) {
    let run = 1;
    for (let r = 1; r < rows; r++) {
      const prev = grid[r - 1][c];
      const curr = grid[r][c];
      if (prev && curr && prev.level === curr.level) {
        run += 1;
        if (run >= needed) return true;
      } else {
        run = 1;
      }
    }
  }

  return false;
}

/**
 * Generates an initial playable board obeying difficulty profile, startingShapes, and initialTileCount.
 */
export function generateInitialBoard(config: GameConfig): Tile[] {
  const totalCells = config.rows * config.cols;
  const maxAllowed = Math.max(1, totalCells - 2);
  const count = Math.max(1, Math.min(maxAllowed, config.initialTileCount));
  const profile = DIFFICULTY_PROFILES[config.difficulty];

  const baseShapes =
    config.startingShapes.length > 0 ? [...config.startingShapes].sort((a, b) => a - b) : [1];

  for (let attempt = 0; attempt < 25; attempt++) {
    const tiles: Tile[] = [];
    const occupied = new Set<string>();

    const placeTile = (row: number, col: number, level: number) => {
      const key = `${row}:${col}`;
      if (occupied.has(key)) return false;
      occupied.add(key);
      tiles.push({
        id: nextTileId(),
        level,
        row,
        col,
        isNew: true,
      });
      return true;
    };

    // For Explorer (and gently for Strategist), seed an early mergeable pair/group near each other
    if (Math.random() < profile.clusterBias && count >= config.mergeCount) {
      const seedLevel = baseShapes[0];
      const horizontal = Math.random() < 0.5 && config.cols >= config.mergeCount;
      if (horizontal) {
        const r = Math.floor(Math.random() * config.rows);
        const startC = Math.floor(Math.random() * Math.max(1, config.cols - config.mergeCount + 1));
        for (let k = 0; k < config.mergeCount && tiles.length < count; k++) {
          placeTile(r, startC + k, seedLevel);
        }
      } else if (config.rows >= config.mergeCount) {
        const c = Math.floor(Math.random() * config.cols);
        const startR = Math.floor(Math.random() * Math.max(1, config.rows - config.mergeCount + 1));
        for (let k = 0; k < config.mergeCount && tiles.length < count; k++) {
          placeTile(startR + k, c, seedLevel);
        }
      }
    }

    // Fill remaining initial tiles
    const empty = getEmptyCells(config.rows, config.cols, tiles);
    // Fisher-Yates shuffle
    for (let i = empty.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [empty[i], empty[j]] = [empty[j], empty[i]];
    }

    let idx = 0;
    while (tiles.length < count && idx < empty.length) {
      const spot = empty[idx++];
      const level =
        tiles.length < config.mergeCount
          ? baseShapes[0]
          : pickSpawnLevel(config);
      placeTile(spot.row, spot.col, level);
    }

    if (hasValidMoves(config.rows, config.cols, tiles, config.mergeCount)) {
      return tiles;
    }
  }

  // Fallback guaranteed playable 2-tile starter
  return [
    { id: nextTileId(), level: baseShapes[0], row: 0, col: 0, isNew: true },
    { id: nextTileId(), level: baseShapes[0], row: 0, col: Math.min(1, config.cols - 1), isNew: true },
  ];
}

/**
 * Slides and merges a single ordered line (from destination edge toward trailing edge).
 * Guarantees:
 * - Supports any mergeCount >= 2 (e.g., 2, 3, 4, 5).
 * - A tile NEVER merges twice in the same move.
 */
function processLine(
  line: Tile[],
  mergeCount: number
): {
  result: Array<{
    tile: Tile;
    merged: boolean;
    mergedFromIds?: string[];
    mergedCount?: number;
  }>;
} {
  const needed = Math.max(2, mergeCount);
  const output: Array<{
    tile: Tile;
    merged: boolean;
    mergedFromIds?: string[];
    mergedCount?: number;
  }> = [];

  let i = 0;
  while (i < line.length) {
    // Check if next `needed` tiles share the exact same shape level
    let canMerge = i + needed <= line.length;
    if (canMerge) {
      const lvl = line[i].level;
      for (let k = 1; k < needed; k++) {
        if (line[i + k].level !== lvl) {
          canMerge = false;
          break;
        }
      }
    }

    if (canMerge) {
      const group = line.slice(i, i + needed);
      const anchor = group[0];
      const mergedTile: Tile = {
        id: nextTileId(),
        level: anchor.level + 1,
        row: anchor.row,
        col: anchor.col,
        prevRow: anchor.row,
        prevCol: anchor.col,
        justMerged: true,
        mergedFromIds: group.map((g) => g.id),
      };
      output.push({
        tile: mergedTile,
        merged: true,
        mergedFromIds: group.map((g) => g.id),
        mergedCount: needed,
      });
      // Skip all `needed` consumed tiles so the newly created tile NEVER merges again this move
      i += needed;
    } else {
      const keep = line[i];
      output.push({
        tile: {
          ...keep,
          prevRow: keep.row,
          prevCol: keep.col,
          isNew: false,
          justMerged: false,
          isNewDiscovery: false,
          mergedFromIds: undefined,
        },
        merged: false,
      });
      i += 1;
    }
  }

  return { result: output };
}

/**
 * Executes a directional move on the board with reliable N-way merging and difficulty-aware spawning.
 */
export function executeMove(
  tiles: Tile[],
  direction: Direction,
  config: GameConfig,
  previousHighestInRun: number,
  comboStreak: number
): MoveResult {
  const { rows, cols, mergeCount } = config;
  const grid = buildGrid(rows, cols, tiles);
  const nextTiles: Tile[] = [];
  const merges: MoveResult['merges'] = [];
  let moved = false;

  if (direction === 'left' || direction === 'right') {
    for (let r = 0; r < rows; r++) {
      const line: Tile[] = [];
      if (direction === 'left') {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c]) line.push(grid[r][c]!);
        }
      } else {
        for (let c = cols - 1; c >= 0; c--) {
          if (grid[r][c]) line.push(grid[r][c]!);
        }
      }

      const { result } = processLine(line, mergeCount);
      result.forEach((entry, idx) => {
        const targetCol = direction === 'left' ? idx : cols - 1 - idx;
        if (entry.merged || entry.tile.row !== r || entry.tile.col !== targetCol) {
          moved = true;
        }
        const placed: Tile = {
          ...entry.tile,
          row: r,
          col: targetCol,
        };
        if (entry.merged) {
          merges.push({
            level: placed.level,
            row: r,
            col: targetCol,
            mergedCount: entry.mergedCount ?? mergeCount,
          });
        }
        nextTiles.push(placed);
      });
    }
  } else {
    // 'up' or 'down'
    for (let c = 0; c < cols; c++) {
      const line: Tile[] = [];
      if (direction === 'up') {
        for (let r = 0; r < rows; r++) {
          if (grid[r][c]) line.push(grid[r][c]!);
        }
      } else {
        for (let r = rows - 1; r >= 0; r--) {
          if (grid[r][c]) line.push(grid[r][c]!);
        }
      }

      const { result } = processLine(line, mergeCount);
      result.forEach((entry, idx) => {
        const targetRow = direction === 'up' ? idx : rows - 1 - idx;
        if (entry.merged || entry.tile.row !== targetRow || entry.tile.col !== c) {
          moved = true;
        }
        const placed: Tile = {
          ...entry.tile,
          row: targetRow,
          col: c,
        };
        if (entry.merged) {
          merges.push({
            level: placed.level,
            row: targetRow,
            col: c,
            mergedCount: entry.mergedCount ?? mergeCount,
          });
        }
        nextTiles.push(placed);
      });
    }
  }

  if (!moved) {
    const highest = tiles.reduce((acc, t) => Math.max(acc, t.level), 1);
    return {
      moved: false,
      tiles,
      merges: [],
      scoreGained: 0,
      highestLevelInBoard: highest,
      newDiscoveryLevel: null,
      spawnedTiles: [],
      isGameOver: !hasValidMoves(rows, cols, tiles, mergeCount),
      reachedTarget: config.targetShapeLevel !== null && highest >= config.targetShapeLevel,
    };
  }

  // Spawn new tile(s) according to difficulty profile
  const profile = DIFFICULTY_PROFILES[config.difficulty];
  const empty = getEmptyCells(rows, cols, nextTiles);
  const spawnedTiles: Tile[] = [];

  const spawnCount =
    merges.length === 0 &&
    empty.length >= 3 &&
    Math.random() < profile.doubleSpawnChance
      ? 2
      : 1;

  for (let s = 0; s < spawnCount && empty.length > 0; s++) {
    const pickIdx = Math.floor(Math.random() * empty.length);
    const cell = empty.splice(pickIdx, 1)[0];
    const spawned: Tile = {
      id: nextTileId(),
      level: pickSpawnLevel(config),
      row: cell.row,
      col: cell.col,
      isNew: true,
    };
    spawnedTiles.push(spawned);
    nextTiles.push(spawned);
  }

  let highestLevelInBoard = 1;
  for (const t of nextTiles) {
    if (t.level > highestLevelInBoard) highestLevelInBoard = t.level;
  }

  let newDiscoveryLevel: number | null = null;
  if (highestLevelInBoard > previousHighestInRun) {
    newDiscoveryLevel = highestLevelInBoard;
    for (const t of nextTiles) {
      if (t.justMerged && t.level === newDiscoveryLevel) {
        t.isNewDiscovery = true;
      }
    }
  }

  const scoreGained = calculateMoveScore(
    merges,
    config.mergeCount,
    config.difficulty,
    merges.length > 0 ? comboStreak + 1 : 0
  );

  const isGameOver = !hasValidMoves(rows, cols, nextTiles, mergeCount);
  const reachedTarget =
    config.targetShapeLevel !== null && highestLevelInBoard >= config.targetShapeLevel;

  return {
    moved: true,
    tiles: nextTiles,
    merges,
    scoreGained,
    highestLevelInBoard,
    newDiscoveryLevel,
    spawnedTiles,
    isGameOver,
    reachedTarget,
  };
}
