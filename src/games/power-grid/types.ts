/**
 * POWER GRID — Independent Type Definitions (Schema v2)
 * Completely isolated from SHAPE GRID. All large numeric tile values and scores
 * are stored as decimal BigInt strings to guarantee zero precision loss for any base.
 */

export type BigIntString = string;

export type PowerDirection = 'up' | 'down' | 'left' | 'right';

export type PowerDifficulty = 'explorer' | 'strategist' | 'mastermind' | 'legend';

export type PowerGridScreen =
  | 'home'
  | 'setup'
  | 'gameplay'
  | 'badges'
  | 'streaks'
  | 'statistics'
  | 'how-to-play'
  | 'settings';

export type PowerThemeMode = 'light' | 'dark' | 'system';

export type PowerBadgeRarity =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'legendary';

export type PowerBadgeCategory =
  | 'first_steps'
  | 'tile_master'
  | 'scoring_champion'
  | 'daily_streak'
  | 'legendary_player';

export type PowerBadgeMotif =
  | 'hexagon'
  | 'medal'
  | 'star'
  | 'crown'
  | 'lightning'
  | 'gem'
  | 'math'
  | 'geometric';

export interface PowerConfig {
  base: number; // Positive integer > 1 (presets 2, 3, 5, 10 or custom)
  rows: number; // 2..10
  cols: number; // 2..10
  mergeCount: number; // >= 2, <= max(rows, cols)
  startingExponent: number; // >= 1 (starting value = base^startingExponent)
  initialTileCount: number; // >= 2, <= rows * cols - 1
  difficulty: PowerDifficulty;
  targetExponent: number | null; // Optional win milestone exponent (null = endless)
  modeLabel: 'quick' | 'custom' | 'endless';
}

export interface PowerTile {
  id: string;
  exponent: number; // 1-based step: value = base^exponent
  valueStr: BigIntString;
  row: number;
  col: number;
  isNew?: boolean;
  justMerged?: boolean;
}

export interface PowerUndoSnapshot {
  tiles: PowerTile[];
  scoreStr: BigIntString;
  moves: number;
  merges: number;
  maxExponent: number;
  maxTileValueStr: BigIntString;
  maxSingleMoveMerges: number;
  chainComboMoves: number;
  undoneOnce: boolean;
}

export interface PowerSession {
  id: string;
  configKey: string;
  config: PowerConfig;
  tiles: PowerTile[];
  scoreStr: BigIntString;
  moves: number;
  merges: number;
  maxExponent: number;
  maxTileValueStr: BigIntString;
  maxSingleMoveMerges: number;
  chainComboMoves: number;
  startedAt: number;
  updatedAt: number;
  durationSeconds: number;
  isGameOver: boolean;
  reachedTarget: boolean;
  continuedPastTarget: boolean;
  validSessionCounted: boolean;
  hasUsedUndo: boolean;
  undoStack: PowerUndoSnapshot[];
}

export interface ConfigHighScoreRecord {
  configKey: string;
  base: number;
  rows: number;
  cols: number;
  mergeCount: number;
  difficulty: PowerDifficulty;
  bestScoreStr: BigIntString;
  highestExponent: number;
  highestTileValueStr: BigIntString;
  bestMoves: number;
  gamesPlayed: number;
  updatedAt: number;
}

export interface CompletedPowerRun {
  id: string;
  configKey: string;
  config: PowerConfig;
  scoreStr: BigIntString;
  highestExponent: number;
  highestTileValueStr: BigIntString;
  moves: number;
  merges: number;
  durationSeconds: number;
  reachedTarget: boolean;
  usedUndo: boolean;
  completedAt: number;
}

export interface PowerDifficultyStat {
  gamesPlayed: number;
  completedGames: number;
  bestScoreStr: BigIntString;
  highestExponent: number;
  highestTileValueStr: BigIntString;
}

export interface PowerGridSizeStat {
  gridKey: string; // e.g. "4x4" or "4x6"
  rows: number;
  cols: number;
  gamesPlayed: number;
  bestScoreStr: BigIntString;
  highestExponent: number;
}

export interface PowerBaseStat {
  base: number;
  gamesPlayed: number;
  completedGames: number;
  bestScoreStr: BigIntString;
  highestExponent: number;
  highestTileValueStr: BigIntString;
  totalMerges: number;
}

export interface PowerStats {
  totalGamesPlayed: number;
  totalCompletedValidGames: number;
  totalMoves: number;
  totalMerges: number;
  totalPlaySeconds: number;
  highestScoreStr: BigIntString;
  highestExponent: number;
  highestTileValueStr: BigIntString;
  highestSingleMoveMerges: number;
  totalChainMoves: number;
  recordsBrokenCount: number;
  distinctGridSizesPlayed: string[];
  rectangularGamesPlayed: number;
  noUndoHighExponent: number;
  bestByDifficulty: Record<PowerDifficulty, PowerDifficultyStat>;
  bestByGridSize: Record<string, PowerGridSizeStat>;
  bestByBase: Record<string, PowerBaseStat>;
}

export interface PowerPlayerProgress {
  xp: number;
  level: number;
  title: string;
  totalXpEarned: number;
}

export interface PowerBadgeProgress {
  current: number;
  target: number;
  unit?: string;
}

export interface PowerBadgeDefinition {
  id: string;
  number: number; // 1..50
  name: string;
  category: PowerBadgeCategory;
  rarity: PowerBadgeRarity;
  motif: PowerBadgeMotif;
  description: string;
  rewardXp: number;
  isMajor: boolean;
  tags: string[]; // Used for personalized progressive batch ordering
  checkUnlocked: (ctx: PowerBadgeEvalContext) => boolean;
  getProgress: (ctx: PowerBadgeEvalContext) => PowerBadgeProgress;
}

export interface PowerBadgeState {
  unlockedIds: string[];
  unlockedAt: Record<string, number>;
  revealedIds: string[];
  batchesUnlocked: number; // 1 = initial 12, 2 = 22, 3 = 32, 4 = 42, 5 = all 50
}

export interface PowerStreakData {
  currentStreak: number;
  bestStreak: number;
  activeDates: string[]; // Local calendar YYYY-MM-DD strings (completed valid sessions only)
  lastActiveDate: string | null;
  claimedMilestones: number[]; // [1, 3, 7, 14, 21, 30, 40, 50, 75, 100]
}

export interface PowerSettings {
  theme: PowerThemeMode;
  soundEnabled: boolean;
  sfxVolume: number; // 0..1
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  vibrationEnabled: boolean;
  reducedMotion: boolean;
  showTouchControls: boolean;
  lastCustomConfig: PowerConfig;
}

export interface PowerBadgeEvalContext {
  stats: PowerStats;
  streak: PowerStreakData;
  progress: PowerPlayerProgress;
  unlockedIds: Set<string>;
  session?: PowerSession | null;
  lastMoveMerges?: number;
  justBrokeRecord?: boolean;
  justCompletedValidGame?: boolean;
}

export type PowerCelebrationItem =
  | {
      id: string;
      kind: 'badge';
      badge: PowerBadgeDefinition;
      totalEarned: number;
    }
  | {
      id: string;
      kind: 'batch';
      batchNumber: number;
      newlyRevealedCount: number;
      totalRevealed: number;
      totalBadges: number;
    }
  | {
      id: string;
      kind: 'level';
      newLevel: number;
      title: string;
    }
  | {
      id: string;
      kind: 'streak';
      days: number;
      bonusXp: number;
    };

export interface PowerBackupPayload {
  schemaVersion: number;
  game: 'power-grid';
  exportedAt: number;
  settings: PowerSettings;
  stats: PowerStats;
  progress: PowerPlayerProgress;
  badges: PowerBadgeState;
  streaks: PowerStreakData;
  configRecords: Record<string, ConfigHighScoreRecord>;
  history: CompletedPowerRun[];
  activeSession: PowerSession | null;
}
