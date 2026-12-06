/**
 * SHAPE GRID — Independent Type Definitions (Schema v2)
 * Completely isolated from POWER GRID or any other game module.
 */

import type { SupportedLocale } from './i18n/translations';

export type ActiveGameId = 'shape-grid' | 'power-grid';

export type ShapeGridScreen =
  | 'home'
  | 'quick-play'
  | 'unlimited'
  | 'your-wish'
  | 'random'
  | 'gameplay'
  | 'badges'
  | 'streaks'
  | 'statistics'
  | 'settings';

export type GameMode = 'quick' | 'unlimited' | 'wish' | 'random';

export type DifficultyLevel = 'explorer' | 'strategist' | 'mastermind' | 'legend';

export type BoardThemeId = 'atelier' | 'botanical' | 'solstice' | 'cobalt' | 'obsidian';

export type ProgressionStyle = 'classic' | 'crystalline' | 'botanical' | 'celestial';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type ShapeTier = 'origin' | 'facet' | 'radiant' | 'astral' | 'mythic' | 'eternal';

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type AnimationSpeed = 'normal' | 'fast' | 'off';

export interface GameConfig {
  mode: GameMode;
  rows: number;
  cols: number;
  difficulty: DifficultyLevel;
  mergeCount: number; // 2, 3, 4, 5
  startingShapes: number[]; // Shape levels that can appear at start (1-based)
  initialTileCount: number;
  boardTheme: BoardThemeId;
  progressionStyle: ProgressionStyle;
  targetShapeLevel: number | null; // null = endless (Unlimited)
  allowUndo: boolean;
  showEvolutionStrip: boolean;
  challengeLabel?: string;
}

export interface RandomBounds {
  minRows: number; // >= 4
  maxRows: number; // <= 10
  minCols: number; // >= 3
  maxCols: number; // <= 9 (always enforced rows > cols during generation)
}

export interface Tile {
  id: string;
  level: number; // 1..Infinity — NEVER rendered as a number on the SHAPE GRID board
  row: number;
  col: number;
  prevRow?: number;
  prevCol?: number;
  isNew?: boolean;
  justMerged?: boolean;
  mergedFromIds?: string[];
  isNewDiscovery?: boolean;
}

export interface MoveResult {
  moved: boolean;
  tiles: Tile[];
  merges: Array<{
    level: number;
    row: number;
    col: number;
    mergedCount: number;
  }>;
  scoreGained: number;
  highestLevelInBoard: number;
  newDiscoveryLevel: number | null;
  spawnedTiles: Tile[];
  isGameOver: boolean;
  reachedTarget: boolean;
}

export interface UndoSnapshot {
  tiles: Tile[];
  score: number;
  moves: number;
  merges: number;
  highestShape: number;
  comboStreak: number;
}

export interface SavedSession {
  id: string;
  mode: GameMode;
  config: GameConfig;
  tiles: Tile[];
  score: number;
  moves: number;
  merges: number;
  highestShape: number;
  comboStreak: number;
  targetReached: boolean;
  continuedPastTarget: boolean;
  isGameOver: boolean;
  undoStack: UndoSnapshot[];
  startedAt: string;
  updatedAt: string;
  validSessionCountedForStreak: boolean;
}

export interface CompletedGameRecord {
  id: string;
  mode: GameMode;
  rows: number;
  cols: number;
  difficulty: DifficultyLevel;
  mergeCount: number;
  score: number;
  highestShape: number;
  moves: number;
  merges: number;
  efficiency: number; // 0..100
  xpEarned: number;
  reachedTarget: boolean;
  completedAt: string;
}

export interface ModeRecord {
  bestScore: number;
  highestShape: number;
  gamesPlayed: number;
  totalMerges: number;
}

export interface GridConfigRecord {
  key: string; // e.g. "5x4"
  rows: number;
  cols: number;
  bestScore: number;
  highestShape: number;
  gamesPlayed: number;
}

export interface ShapeGridStats {
  bestScoreOverall: number;
  highestShapeEver: number;
  totalMerges: number;
  totalMoves: number;
  totalScoreCumulative: number;
  gamesPlayed: number;
  maxMergesInSingleMove: number;
  bestEfficiencyEver: number; // highest efficiency % in any 10+ move game
  bestEfficiencyInLongGame: number; // 50+ moves
  legendMaxMoves: number;
  tripleMergeHighestShape: number;
  tallRandomBestScore: number; // 8+ row random board
  discoveredShapes: number[]; // All shape levels ever created
  modesPlayed: Record<GameMode, ModeRecord>;
  difficultyPlays: Record<DifficultyLevel, number>;
  preferredMergeCounts: Record<number, number>;
  gridConfigRecords: Record<string, GridConfigRecord>;
}

export interface PlayerProgress {
  level: number;
  xp: number;
  xpForCurrentLevel: number;
  xpForNextLevel: number;
  title: string;
}

export type BadgeCategory =
  | 'first-steps'
  | 'shape-master'
  | 'scoring-champion'
  | 'daily-streak'
  | 'legendary-player';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  shapeLevelEmblem: number;
  initiallyVisible: boolean;
  prerequisiteIds?: string[];
  targetValue: number;
  preferenceTags?: Array<GameMode | DifficultyLevel | 'merge3' | 'streak' | 'efficiency'>;
}

export interface BadgeProgressState {
  unlockedIds: string[];
  unlockedAt: Record<string, string>;
  revealedIds: string[];
}

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  activeDates: string[]; // Local YYYY-MM-DD strings
  lastActiveDate: string | null;
  claimedMilestones: number[]; // e.g., [3, 7, 14, 30, 60, 100]
}

export type AppearanceMode = 'light' | 'dark' | 'system';

export interface ShapeGridSettings {
  schemaVersion: number;
  locale: SupportedLocale;
  appearance: AppearanceMode;
  defaultBoardTheme: BoardThemeId;
  defaultProgressionStyle: ProgressionStyle;
  // Granular Sound & Music Settings
  soundEnabled: boolean;
  masterVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  musicEnabled: boolean;
  moveSound: boolean;
  mergeSound: boolean;
  transformSound: boolean;
  badgeSound: boolean;
  achievementSound: boolean;
  victorySound: boolean;
  vibrationEnabled: boolean;
  // Legacy compat alias
  soundVolume: number;
  gameplaySounds: boolean;
  celebrationSounds: boolean;
  // Motion, Controls & Random Bounds
  animationSpeed: AnimationSpeed;
  reducedMotion: boolean;
  showControlsPad: boolean;
  showEvolutionStrip: boolean;
  swipeSensitivity: 'low' | 'medium' | 'high';
  randomBounds: RandomBounds;
}

export interface ExportPayload {
  app: 'SHAPE_GRID';
  schemaVersion: 2;
  exportedAt: string;
  settings: ShapeGridSettings;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  badges: BadgeProgressState;
  streaks: StreakData;
  activeSessions: SavedSession[];
  gameHistory: CompletedGameRecord[];
}
