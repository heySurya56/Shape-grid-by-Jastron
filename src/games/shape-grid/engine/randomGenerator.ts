import type {
  BoardThemeId,
  DifficultyLevel,
  GameConfig,
  ProgressionStyle,
  RandomBounds,
  Tile,
} from '../types';
import { DIFFICULTY_PROFILES, generateInitialBoard } from './boardEngine';
import { getShapeDefinition } from '../shapes/shapeEngine';

export interface GeneratedRandomSetup {
  config: GameConfig;
  initialTiles: Tile[];
  seedId: string;
}

export const DEFAULT_RANDOM_BOUNDS: RandomBounds = {
  minRows: 5,
  maxRows: 10,
  minCols: 3,
  maxCols: 7,
};

const ALL_DIFFICULTIES: DifficultyLevel[] = ['explorer', 'strategist', 'mastermind', 'legend'];
const ALL_THEMES: BoardThemeId[] = ['atelier', 'botanical', 'solstice', 'cobalt', 'obsidian'];
const ALL_STYLES: ProgressionStyle[] = ['classic', 'crystalline', 'botanical', 'celestial'];

function randInt(min: number, max: number): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Sanitizes configurable random bounds so that at least one valid pair with ROWS > COLUMNS exists.
 */
export function normalizeRandomBounds(bounds: RandomBounds): RandomBounds {
  const minCols = Math.max(3, Math.min(8, Math.floor(bounds.minCols)));
  const maxCols = Math.max(minCols, Math.min(9, Math.floor(bounds.maxCols)));
  const minRows = Math.max(minCols + 1, Math.min(10, Math.floor(bounds.minRows)));
  const maxRows = Math.max(minRows, Math.min(10, Math.floor(bounds.maxRows)));
  return { minRows, maxRows, minCols, maxCols };
}

/**
 * RANDOM GAME GENERATOR
 * CRITICAL RULE: For rectangular random boards, ALWAYS enforce ROWS > COLUMNS.
 * Never generate a rectangular random grid where columns >= rows.
 */
export function generateRandomGame(rawBounds: RandomBounds = DEFAULT_RANDOM_BOUNDS): GeneratedRandomSetup {
  const bounds = normalizeRandomBounds(rawBounds);

  // Build every valid (rows, cols) pair within bounds strictly satisfying rows > cols
  const validPairs: Array<{ rows: number; cols: number }> = [];
  for (let r = bounds.minRows; r <= bounds.maxRows; r++) {
    for (let c = bounds.minCols; c <= bounds.maxCols; c++) {
      if (r > c) {
        validPairs.push({ rows: r, cols: c });
      }
    }
  }

  // Guaranteed fallback if extreme bounds were somehow passed
  const chosenDim = validPairs.length > 0 ? pickOne(validPairs) : { rows: 6, cols: 4 };
  const rows = chosenDim.rows;
  const cols = chosenDim.cols;

  // Hard invariant guard: ROWS > COLUMNS
  if (cols >= rows) {
    throw new Error(`Invalid random board dimensions: ${rows}x${cols} violates ROWS > COLUMNS`);
  }

  const difficulty = pickOne(ALL_DIFFICULTIES);
  const boardTheme = pickOne(ALL_THEMES);
  const progressionStyle = pickOne(ALL_STYLES);

  // Merge count: 2 (65% chance) or 3 (35% chance when board has at least 4 cols or 6 rows)
  const canDoTriple = cols >= 4 || rows >= 6;
  const mergeCount = canDoTriple && Math.random() < 0.36 ? 3 : 2;

  // Starting shapes pool based on difficulty + surprise variety
  const startingPools: number[][] =
    difficulty === 'explorer'
      ? [[1], [1, 2]]
      : difficulty === 'strategist'
        ? [[1, 2], [1, 2], [2, 3]]
        : difficulty === 'mastermind'
          ? [[1, 2, 3], [2, 3]]
          : [[1, 2, 3], [1, 2, 3, 4], [2, 3, 4]];
  const startingShapes = pickOne(startingPools);

  const profile = DIFFICULTY_PROFILES[difficulty];
  const totalCells = rows * cols;
  const minInitial = Math.max(mergeCount, Math.round(totalCells * Math.max(0.12, profile.initialFillRatio - 0.05)));
  const maxInitial = Math.min(
    totalCells - Math.max(4, mergeCount + 1),
    Math.max(minInitial + 1, Math.round(totalCells * (profile.initialFillRatio + 0.08)))
  );
  const initialTileCount = randInt(minInitial, maxInitial);

  // Shape progression challenge target (realistic & exciting for the board size & merge count)
  const baseTarget =
    mergeCount === 3
      ? randInt(6, 9)
      : totalCells >= 40
        ? randInt(10, 14)
        : randInt(8, 12);
  const targetShapeLevel = Math.max(startingShapes[startingShapes.length - 1] + 4, baseTarget);
  const targetDef = getShapeDefinition(targetShapeLevel, progressionStyle);

  const config: GameConfig = {
    mode: 'random',
    rows,
    cols,
    difficulty,
    mergeCount,
    startingShapes,
    initialTileCount,
    boardTheme,
    progressionStyle,
    targetShapeLevel,
    allowUndo: profile.defaultUndoAllowed,
    showEvolutionStrip: true,
    challengeLabel: `Forge ${targetDef.name}`,
  };

  // Generate guaranteed playable initial board preview
  const initialTiles = generateInitialBoard(config);

  return {
    config,
    initialTiles,
    seedId: `rnd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  };
}
