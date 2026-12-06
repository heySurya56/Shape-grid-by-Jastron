/**
 * POWER GRID — 50-Badge Achievement Engine with 6 Rarities & Progressive Batch Discovery
 *
 * - Exactly 50 badges organized into 5 categories (10 each) with exact specified titles.
 * - 6 Rarities: Bronze, Silver, Gold, Platinum, Diamond, Legendary.
 * - Progressive Discovery:
 *   Starts with 12 revealed badges. Every 10 earned badges unlocks the next batch of 10 hidden
 *   badges (12 -> 22 -> 32 -> 42 -> 50) using local gameplay preferences (preferred base,
 *   difficulty, grid dimensions, rectangular usage, session length, streak activity) to surface
 *   the most relevant challenges first while guaranteeing all 50 remain achievable.
 */

import type {
  PowerBadgeCategory,
  PowerBadgeDefinition,
  PowerBadgeEvalContext,
  PowerBadgeRarity,
  PowerBadgeState,
  PowerStats,
  PowerStreakData,
} from '../types';
import { parseSafeBigInt } from './bigIntMath';

export const BADGE_RARITY_META: Record<
  PowerBadgeRarity,
  {
    label: string;
    rewardXp: number;
    accent: string;
    ringFrom: string;
    ringTo: string;
    bgTint: string;
    isMajorDefault: boolean;
  }
> = {
  bronze: {
    label: 'Bronze',
    rewardXp: 40,
    accent: '#CD7F32',
    ringFrom: '#D98A3C',
    ringTo: '#8C4A18',
    bgTint: 'rgba(205, 127, 50, 0.14)',
    isMajorDefault: false,
  },
  silver: {
    label: 'Silver',
    rewardXp: 80,
    accent: '#94A3B8',
    ringFrom: '#CBD5E1',
    ringTo: '#64748B',
    bgTint: 'rgba(148, 163, 184, 0.15)',
    isMajorDefault: false,
  },
  gold: {
    label: 'Gold',
    rewardXp: 150,
    accent: '#F59E0B',
    ringFrom: '#FDE047',
    ringTo: '#D97706',
    bgTint: 'rgba(245, 158, 11, 0.16)',
    isMajorDefault: true,
  },
  platinum: {
    label: 'Platinum',
    rewardXp: 250,
    accent: '#38BDF8',
    ringFrom: '#7DD3FC',
    ringTo: '#0284C7',
    bgTint: 'rgba(56, 189, 248, 0.16)',
    isMajorDefault: true,
  },
  diamond: {
    label: 'Diamond',
    rewardXp: 400,
    accent: '#A855F7',
    ringFrom: '#E879F9',
    ringTo: '#7C3AED',
    bgTint: 'rgba(168, 85, 247, 0.16)',
    isMajorDefault: true,
  },
  legendary: {
    label: 'Legendary',
    rewardXp: 650,
    accent: '#F43F5E',
    ringFrom: '#FBBF24',
    ringTo: '#E11D48',
    bgTint: 'rgba(244, 63, 94, 0.18)',
    isMajorDefault: true,
  },
};

export const BADGE_CATEGORY_META: Record<
  PowerBadgeCategory,
  { label: string; subtitle: string }
> = {
  first_steps: { label: 'First Steps', subtitle: 'Foundation moves and early mastery' },
  tile_master: { label: 'Tile Master', subtitle: 'High exponents and chain merges' },
  scoring_champion: { label: 'Scoring Champion', subtitle: 'BigInt scores, efficiency, and records' },
  daily_streak: { label: 'Daily Streak', subtitle: 'Consistent daily completed sessions' },
  legendary_player: { label: 'Legendary Player', subtitle: 'Difficulty, grid, and base mastery' },
};

export const BADGE_CATEGORY_ORDER: PowerBadgeCategory[] = [
  'first_steps',
  'tile_master',
  'scoring_champion',
  'daily_streak',
  'legendary_player',
];

function scoreAtLeast(ctx: PowerBadgeEvalContext, threshold: bigint): boolean {
  const best = parseSafeBigInt(ctx.stats.highestScoreStr);
  const cur = ctx.session ? parseSafeBigInt(ctx.session.scoreStr) : 0n;
  return best >= threshold || cur >= threshold;
}

function scoreProgress(ctx: PowerBadgeEvalContext, thresholdNum: number): { current: number; target: number } {
  const best = parseSafeBigInt(ctx.stats.highestScoreStr);
  const cur = ctx.session ? parseSafeBigInt(ctx.session.scoreStr) : 0n;
  const maxBig = best >= cur ? best : cur;
  const capped = maxBig > BigInt(thresholdNum) ? thresholdNum : Number(maxBig);
  return { current: capped, target: thresholdNum };
}

function bestExponent(ctx: PowerBadgeEvalContext): number {
  return Math.max(ctx.stats.highestExponent, ctx.session?.maxExponent ?? 0);
}

function bestStreak(ctx: PowerBadgeEvalContext): number {
  return Math.max(ctx.streak.bestStreak, ctx.streak.currentStreak);
}

function baseBestExponent(ctx: PowerBadgeEvalContext, base: number): number {
  const saved = ctx.stats.bestByBase[String(base)]?.highestExponent ?? 0;
  const live = ctx.session && ctx.session.config.base === base ? ctx.session.maxExponent : 0;
  return Math.max(saved, live);
}

function diffBestExponent(
  ctx: PowerBadgeEvalContext,
  diff: 'explorer' | 'strategist' | 'mastermind' | 'legend'
): number {
  const saved = ctx.stats.bestByDifficulty[diff]?.highestExponent ?? 0;
  const live = ctx.session && ctx.session.config.difficulty === diff ? ctx.session.maxExponent : 0;
  return Math.max(saved, live);
}

export const POWER_BADGES: PowerBadgeDefinition[] = [
  // =========================================================================
  // CATEGORY A — FIRST STEPS (1..10)
  // =========================================================================
  {
    id: 'pg_01_first_move',
    number: 1,
    name: 'First Move',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'hexagon',
    description: 'Make your very first valid move on a POWER GRID board.',
    rewardXp: 40,
    isMajor: false,
    tags: ['starter'],
    checkUnlocked: (c) => c.stats.totalMoves >= 1,
    getProgress: (c) => ({ current: Math.min(1, c.stats.totalMoves), target: 1, unit: 'move' }),
  },
  {
    id: 'pg_02_first_merge',
    number: 2,
    name: 'First Merge',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'math',
    description: 'Combine identical power tiles for the first time.',
    rewardXp: 40,
    isMajor: false,
    tags: ['starter'],
    checkUnlocked: (c) => c.stats.totalMerges >= 1,
    getProgress: (c) => ({ current: Math.min(1, c.stats.totalMerges), target: 1, unit: 'merge' }),
  },
  {
    id: 'pg_03_first_game',
    number: 3,
    name: 'First Game',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'medal',
    description: 'Complete your first valid POWER GRID session.',
    rewardXp: 40,
    isMajor: false,
    tags: ['starter'],
    checkUnlocked: (c) => c.stats.totalCompletedValidGames >= 1,
    getProgress: (c) => ({ current: Math.min(1, c.stats.totalCompletedValidGames), target: 1, unit: 'game' }),
  },
  {
    id: 'pg_04_first_score',
    number: 4,
    name: 'First Score',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'star',
    description: 'Reach a score of 100 points in any game.',
    rewardXp: 40,
    isMajor: false,
    tags: ['starter', 'score'],
    checkUnlocked: (c) => scoreAtLeast(c, 100n),
    getProgress: (c) => scoreProgress(c, 100),
  },
  {
    id: 'pg_05_rising_star',
    number: 5,
    name: 'Rising Star',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'star',
    description: 'Reach Player Level 3 through exponent mastery.',
    rewardXp: 50,
    isMajor: false,
    tags: ['starter', 'level'],
    checkUnlocked: (c) => c.progress.level >= 3,
    getProgress: (c) => ({ current: Math.min(3, c.progress.level), target: 3, unit: 'lvl' }),
  },
  {
    id: 'pg_06_tile_beginner',
    number: 6,
    name: 'Tile Beginner',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'geometric',
    description: 'Upgrade a tile to power step 4 (e.g. 16 in Base 2 or 81 in Base 3).',
    rewardXp: 45,
    isMajor: false,
    tags: ['starter', 'tile'],
    checkUnlocked: (c) => bestExponent(c) >= 4,
    getProgress: (c) => ({ current: Math.min(4, bestExponent(c)), target: 4, unit: 'step' }),
  },
  {
    id: 'pg_07_first_upgrade',
    number: 7,
    name: 'First Upgrade',
    category: 'first_steps',
    rarity: 'bronze',
    motif: 'lightning',
    description: 'Perform 15 total merges across your games.',
    rewardXp: 45,
    isMajor: false,
    tags: ['starter', 'merge'],
    checkUnlocked: (c) => c.stats.totalMerges >= 15,
    getProgress: (c) => ({ current: Math.min(15, c.stats.totalMerges), target: 15, unit: 'merges' }),
  },
  {
    id: 'pg_08_quick_starter',
    number: 8,
    name: 'Quick Starter',
    category: 'first_steps',
    rarity: 'silver',
    motif: 'lightning',
    description: 'Make 50 total valid moves across POWER GRID.',
    rewardXp: 80,
    isMajor: false,
    tags: ['starter', 'session'],
    checkUnlocked: (c) => c.stats.totalMoves >= 50,
    getProgress: (c) => ({ current: Math.min(50, c.stats.totalMoves), target: 50, unit: 'moves' }),
  },
  {
    id: 'pg_09_puzzle_explorer',
    number: 9,
    name: 'Puzzle Explorer',
    category: 'first_steps',
    rarity: 'silver',
    motif: 'hexagon',
    description: 'Play games using at least 2 different number bases.',
    rewardXp: 80,
    isMajor: false,
    tags: ['base', 'starter'],
    checkUnlocked: (c) => Object.keys(c.stats.bestByBase).length >= 2,
    getProgress: (c) => ({ current: Math.min(2, Object.keys(c.stats.bestByBase).length), target: 2, unit: 'bases' }),
  },
  {
    id: 'pg_10_getting_stronger',
    number: 10,
    name: 'Getting Stronger',
    category: 'first_steps',
    rarity: 'silver',
    motif: 'medal',
    description: 'Complete 5 valid POWER GRID games.',
    rewardXp: 90,
    isMajor: false,
    tags: ['session'],
    checkUnlocked: (c) => c.stats.totalCompletedValidGames >= 5,
    getProgress: (c) => ({ current: Math.min(5, c.stats.totalCompletedValidGames), target: 5, unit: 'games' }),
  },

  // =========================================================================
  // CATEGORY B — TILE MASTER (11..20)
  // =========================================================================
  {
    id: 'pg_11_tile_collector',
    number: 11,
    name: 'Tile Collector',
    category: 'tile_master',
    rarity: 'bronze',
    motif: 'geometric',
    description: 'Reach power step 6 on any board (e.g. 64 in Base 2).',
    rewardXp: 50,
    isMajor: false,
    tags: ['tile', 'starter'],
    checkUnlocked: (c) => bestExponent(c) >= 6,
    getProgress: (c) => ({ current: Math.min(6, bestExponent(c)), target: 6, unit: 'step' }),
  },
  {
    id: 'pg_12_merge_expert',
    number: 12,
    name: 'Merge Expert',
    category: 'tile_master',
    rarity: 'silver',
    motif: 'math',
    description: 'Complete 150 lifetime tile merges.',
    rewardXp: 85,
    isMajor: false,
    tags: ['merge', 'session'],
    checkUnlocked: (c) => c.stats.totalMerges >= 150,
    getProgress: (c) => ({ current: Math.min(150, c.stats.totalMerges), target: 150, unit: 'merges' }),
  },
  {
    id: 'pg_13_power_builder',
    number: 13,
    name: 'Power Builder',
    category: 'tile_master',
    rarity: 'silver',
    motif: 'hexagon',
    description: 'Reach power step 8 on any board (e.g. 256 in Base 2).',
    rewardXp: 95,
    isMajor: false,
    tags: ['tile'],
    checkUnlocked: (c) => bestExponent(c) >= 8,
    getProgress: (c) => ({ current: Math.min(8, bestExponent(c)), target: 8, unit: 'step' }),
  },
  {
    id: 'pg_14_tile_master',
    number: 14,
    name: 'Tile Master',
    category: 'tile_master',
    rarity: 'gold',
    motif: 'crown',
    description: 'Reach power step 10 on any board (e.g. 1,024 in Base 2).',
    rewardXp: 160,
    isMajor: true,
    tags: ['tile'],
    checkUnlocked: (c) => bestExponent(c) >= 10,
    getProgress: (c) => ({ current: Math.min(10, bestExponent(c)), target: 10, unit: 'step' }),
  },
  {
    id: 'pg_15_high_tile_hunter',
    number: 15,
    name: 'High Tile Hunter',
    category: 'tile_master',
    rarity: 'platinum',
    motif: 'gem',
    description: 'Reach power step 11 on any board (e.g. 2,048 in Base 2).',
    rewardXp: 250,
    isMajor: true,
    tags: ['tile'],
    checkUnlocked: (c) => bestExponent(c) >= 11,
    getProgress: (c) => ({ current: Math.min(11, bestExponent(c)), target: 11, unit: 'step' }),
  },
  {
    id: 'pg_16_chain_merger',
    number: 16,
    name: 'Chain Merger',
    category: 'tile_master',
    rarity: 'silver',
    motif: 'lightning',
    description: 'Trigger 2 or more merges in a single move.',
    rewardXp: 80,
    isMajor: false,
    tags: ['merge', 'starter'],
    checkUnlocked: (c) =>
      c.stats.highestSingleMoveMerges >= 2 || (c.lastMoveMerges ?? 0) >= 2,
    getProgress: (c) => ({
      current: Math.min(2, Math.max(c.stats.highestSingleMoveMerges, c.lastMoveMerges ?? 0)),
      target: 2,
      unit: 'merges',
    }),
  },
  {
    id: 'pg_17_mega_merger',
    number: 17,
    name: 'Mega Merger',
    category: 'tile_master',
    rarity: 'gold',
    motif: 'lightning',
    description: 'Trigger 3 or more merges in a single move.',
    rewardXp: 150,
    isMajor: true,
    tags: ['merge'],
    checkUnlocked: (c) =>
      c.stats.highestSingleMoveMerges >= 3 || (c.lastMoveMerges ?? 0) >= 3,
    getProgress: (c) => ({
      current: Math.min(3, Math.max(c.stats.highestSingleMoveMerges, c.lastMoveMerges ?? 0)),
      target: 3,
      unit: 'merges',
    }),
  },
  {
    id: 'pg_18_super_merger',
    number: 18,
    name: 'Super Merger',
    category: 'tile_master',
    rarity: 'platinum',
    motif: 'star',
    description: 'Complete 1,000 lifetime tile merges across POWER GRID.',
    rewardXp: 260,
    isMajor: true,
    tags: ['merge', 'session'],
    checkUnlocked: (c) => c.stats.totalMerges >= 1000,
    getProgress: (c) => ({ current: Math.min(1000, c.stats.totalMerges), target: 1000, unit: 'merges' }),
  },
  {
    id: 'pg_19_number_architect',
    number: 19,
    name: 'Number Architect',
    category: 'tile_master',
    rarity: 'diamond',
    motif: 'math',
    description: 'Reach power step 12 on any board (e.g. 4,096 in Base 2).',
    rewardXp: 400,
    isMajor: true,
    tags: ['tile'],
    checkUnlocked: (c) => bestExponent(c) >= 12,
    getProgress: (c) => ({ current: Math.min(12, bestExponent(c)), target: 12, unit: 'step' }),
  },
  {
    id: 'pg_20_ultimate_tile',
    number: 20,
    name: 'Ultimate Tile',
    category: 'tile_master',
    rarity: 'legendary',
    motif: 'gem',
    description: 'Reach power step 14 on any board (e.g. 16,384 in Base 2).',
    rewardXp: 650,
    isMajor: true,
    tags: ['tile'],
    checkUnlocked: (c) => bestExponent(c) >= 14,
    getProgress: (c) => ({ current: Math.min(14, bestExponent(c)), target: 14, unit: 'step' }),
  },

  // =========================================================================
  // CATEGORY C — SCORING CHAMPION (21..30)
  // =========================================================================
  {
    id: 'pg_21_score_starter',
    number: 21,
    name: 'Score Starter',
    category: 'scoring_champion',
    rarity: 'bronze',
    motif: 'medal',
    description: 'Score 1,000 points in a single POWER GRID game.',
    rewardXp: 45,
    isMajor: false,
    tags: ['score', 'starter'],
    checkUnlocked: (c) => scoreAtLeast(c, 1000n),
    getProgress: (c) => scoreProgress(c, 1000),
  },
  {
    id: 'pg_22_score_hunter',
    number: 22,
    name: 'Score Hunter',
    category: 'scoring_champion',
    rarity: 'silver',
    motif: 'medal',
    description: 'Score 10,000 points in a single POWER GRID game.',
    rewardXp: 90,
    isMajor: false,
    tags: ['score'],
    checkUnlocked: (c) => scoreAtLeast(c, 10000n),
    getProgress: (c) => scoreProgress(c, 10000),
  },
  {
    id: 'pg_23_score_champion',
    number: 23,
    name: 'Score Champion',
    category: 'scoring_champion',
    rarity: 'gold',
    motif: 'crown',
    description: 'Score 50,000 points in a single POWER GRID game.',
    rewardXp: 160,
    isMajor: true,
    tags: ['score'],
    checkUnlocked: (c) => scoreAtLeast(c, 50000n),
    getProgress: (c) => scoreProgress(c, 50000),
  },
  {
    id: 'pg_24_score_master',
    number: 24,
    name: 'Score Master',
    category: 'scoring_champion',
    rarity: 'platinum',
    motif: 'crown',
    description: 'Score 250,000 points in a single POWER GRID game.',
    rewardXp: 260,
    isMajor: true,
    tags: ['score'],
    checkUnlocked: (c) => scoreAtLeast(c, 250000n),
    getProgress: (c) => scoreProgress(c, 250000),
  },
  {
    id: 'pg_25_score_millionaire',
    number: 25,
    name: 'Score Millionaire',
    category: 'scoring_champion',
    rarity: 'diamond',
    motif: 'gem',
    description: 'Score 1,000,000 points in a single POWER GRID game.',
    rewardXp: 420,
    isMajor: true,
    tags: ['score'],
    checkUnlocked: (c) => scoreAtLeast(c, 1000000n),
    getProgress: (c) => scoreProgress(c, 1000000),
  },
  {
    id: 'pg_26_efficiency_expert',
    number: 26,
    name: 'Efficiency Expert',
    category: 'scoring_champion',
    rarity: 'gold',
    motif: 'math',
    description: 'Achieve at least 25 chain-combo moves (2+ merges in one move) across games.',
    rewardXp: 150,
    isMajor: true,
    tags: ['merge', 'score'],
    checkUnlocked: (c) => c.stats.totalChainMoves >= 25,
    getProgress: (c) => ({ current: Math.min(25, c.stats.totalChainMoves), target: 25, unit: 'combos' }),
  },
  {
    id: 'pg_27_move_strategist',
    number: 27,
    name: 'Move Strategist',
    category: 'scoring_champion',
    rarity: 'silver',
    motif: 'geometric',
    description: 'Execute 500 total tactical moves across all runs.',
    rewardXp: 95,
    isMajor: false,
    tags: ['session'],
    checkUnlocked: (c) => c.stats.totalMoves >= 500,
    getProgress: (c) => ({ current: Math.min(500, c.stats.totalMoves), target: 500, unit: 'moves' }),
  },
  {
    id: 'pg_28_perfect_planner',
    number: 28,
    name: 'Perfect Planner',
    category: 'scoring_champion',
    rarity: 'platinum',
    motif: 'hexagon',
    description: 'Reach power step 9 in a run without using Undo.',
    rewardXp: 250,
    isMajor: true,
    tags: ['tile', 'strategy'],
    checkUnlocked: (c) => {
      const liveNoUndo = c.session && !c.session.hasUsedUndo ? c.session.maxExponent : 0;
      return Math.max(c.stats.noUndoHighExponent, liveNoUndo) >= 9;
    },
    getProgress: (c) => {
      const liveNoUndo = c.session && !c.session.hasUsedUndo ? c.session.maxExponent : 0;
      return { current: Math.min(9, Math.max(c.stats.noUndoHighExponent, liveNoUndo)), target: 9, unit: 'step' };
    },
  },
  {
    id: 'pg_29_record_breaker',
    number: 29,
    name: 'Record Breaker',
    category: 'scoring_champion',
    rarity: 'gold',
    motif: 'star',
    description: 'Beat a previous configuration high score 3 times.',
    rewardXp: 160,
    isMajor: true,
    tags: ['score'],
    checkUnlocked: (c) => c.stats.recordsBrokenCount >= 3,
    getProgress: (c) => ({ current: Math.min(3, c.stats.recordsBrokenCount), target: 3, unit: 'records' }),
  },
  {
    id: 'pg_30_score_legend',
    number: 30,
    name: 'Score Legend',
    category: 'scoring_champion',
    rarity: 'legendary',
    motif: 'crown',
    description: 'Score 10,000,000 points in a single POWER GRID game.',
    rewardXp: 650,
    isMajor: true,
    tags: ['score'],
    checkUnlocked: (c) => scoreAtLeast(c, 10000000n),
    getProgress: (c) => scoreProgress(c, 10000000),
  },

  // =========================================================================
  // CATEGORY D — DAILY STREAK (31..40)
  // =========================================================================
  {
    id: 'pg_31_first_flame',
    number: 31,
    name: 'First Flame',
    category: 'daily_streak',
    rarity: 'bronze',
    motif: 'lightning',
    description: 'Build a 1-day daily streak by completing a valid game.',
    rewardXp: 40,
    isMajor: false,
    tags: ['streak', 'starter'],
    checkUnlocked: (c) => bestStreak(c) >= 1,
    getProgress: (c) => ({ current: Math.min(1, bestStreak(c)), target: 1, unit: 'day' }),
  },
  {
    id: 'pg_32_three_day_spark',
    number: 32,
    name: 'Three Day Spark',
    category: 'daily_streak',
    rarity: 'bronze',
    motif: 'lightning',
    description: 'Maintain a 3-day consecutive play streak.',
    rewardXp: 60,
    isMajor: false,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 3,
    getProgress: (c) => ({ current: Math.min(3, bestStreak(c)), target: 3, unit: 'days' }),
  },
  {
    id: 'pg_33_seven_day_streak',
    number: 33,
    name: 'Seven Day Streak',
    category: 'daily_streak',
    rarity: 'silver',
    motif: 'star',
    description: 'Maintain a 7-day consecutive play streak.',
    rewardXp: 110,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 7,
    getProgress: (c) => ({ current: Math.min(7, bestStreak(c)), target: 7, unit: 'days' }),
  },
  {
    id: 'pg_34_two_week_warrior',
    number: 34,
    name: 'Two Week Warrior',
    category: 'daily_streak',
    rarity: 'gold',
    motif: 'medal',
    description: 'Maintain a 14-day consecutive play streak.',
    rewardXp: 180,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 14,
    getProgress: (c) => ({ current: Math.min(14, bestStreak(c)), target: 14, unit: 'days' }),
  },
  {
    id: 'pg_35_three_week_champion',
    number: 35,
    name: 'Three Week Champion',
    category: 'daily_streak',
    rarity: 'gold',
    motif: 'medal',
    description: 'Maintain a 21-day consecutive play streak.',
    rewardXp: 210,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 21,
    getProgress: (c) => ({ current: Math.min(21, bestStreak(c)), target: 21, unit: 'days' }),
  },
  {
    id: 'pg_36_monthly_master',
    number: 36,
    name: 'Monthly Master',
    category: 'daily_streak',
    rarity: 'platinum',
    motif: 'crown',
    description: 'Maintain a 30-day consecutive play streak.',
    rewardXp: 280,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 30,
    getProgress: (c) => ({ current: Math.min(30, bestStreak(c)), target: 30, unit: 'days' }),
  },
  {
    id: 'pg_37_forty_day_fighter',
    number: 37,
    name: 'Forty Day Fighter',
    category: 'daily_streak',
    rarity: 'platinum',
    motif: 'hexagon',
    description: 'Maintain a 40-day consecutive play streak.',
    rewardXp: 320,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 40,
    getProgress: (c) => ({ current: Math.min(40, bestStreak(c)), target: 40, unit: 'days' }),
  },
  {
    id: 'pg_38_fifty_day_legend',
    number: 38,
    name: 'Fifty Day Legend',
    category: 'daily_streak',
    rarity: 'diamond',
    motif: 'gem',
    description: 'Maintain a 50-day consecutive play streak.',
    rewardXp: 420,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 50,
    getProgress: (c) => ({ current: Math.min(50, bestStreak(c)), target: 50, unit: 'days' }),
  },
  {
    id: 'pg_39_consistency_king',
    number: 39,
    name: 'Consistency King',
    category: 'daily_streak',
    rarity: 'diamond',
    motif: 'crown',
    description: 'Reach a 75-day streak or accumulate 75 active play days.',
    rewardXp: 480,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 75 || c.streak.activeDates.length >= 75,
    getProgress: (c) => ({
      current: Math.min(75, Math.max(bestStreak(c), c.streak.activeDates.length)),
      target: 75,
      unit: 'days',
    }),
  },
  {
    id: 'pg_40_eternal_player',
    number: 40,
    name: 'Eternal Player',
    category: 'daily_streak',
    rarity: 'legendary',
    motif: 'gem',
    description: 'Reach a 100-day consecutive streak or 100 active play days.',
    rewardXp: 700,
    isMajor: true,
    tags: ['streak'],
    checkUnlocked: (c) => bestStreak(c) >= 100 || c.streak.activeDates.length >= 100,
    getProgress: (c) => ({
      current: Math.min(100, Math.max(bestStreak(c), c.streak.activeDates.length)),
      target: 100,
      unit: 'days',
    }),
  },

  // =========================================================================
  // CATEGORY E — LEGENDARY PLAYER (41..50)
  // =========================================================================
  {
    id: 'pg_41_grid_explorer',
    number: 41,
    name: 'Grid Explorer',
    category: 'legendary_player',
    rarity: 'silver',
    motif: 'geometric',
    description: 'Play on at least 4 distinct board sizes (including rectangular boards).',
    rewardXp: 100,
    isMajor: false,
    tags: ['grid', 'rectangular'],
    checkUnlocked: (c) => c.stats.distinctGridSizesPlayed.length >= 4,
    getProgress: (c) => ({
      current: Math.min(4, c.stats.distinctGridSizesPlayed.length),
      target: 4,
      unit: 'grids',
    }),
  },
  {
    id: 'pg_42_explorer_champion',
    number: 42,
    name: 'Explorer Champion',
    category: 'legendary_player',
    rarity: 'silver',
    motif: 'medal',
    description: 'Reach power step 8 on Explorer difficulty.',
    rewardXp: 90,
    isMajor: false,
    tags: ['diff_explorer'],
    checkUnlocked: (c) => diffBestExponent(c, 'explorer') >= 8,
    getProgress: (c) => ({ current: Math.min(8, diffBestExponent(c, 'explorer')), target: 8, unit: 'step' }),
  },
  {
    id: 'pg_43_strategist_champion',
    number: 43,
    name: 'Strategist Champion',
    category: 'legendary_player',
    rarity: 'gold',
    motif: 'hexagon',
    description: 'Reach power step 9 on Strategist difficulty.',
    rewardXp: 160,
    isMajor: true,
    tags: ['diff_strategist'],
    checkUnlocked: (c) => diffBestExponent(c, 'strategist') >= 9,
    getProgress: (c) => ({ current: Math.min(9, diffBestExponent(c, 'strategist')), target: 9, unit: 'step' }),
  },
  {
    id: 'pg_44_mastermind_champion',
    number: 44,
    name: 'Mastermind Champion',
    category: 'legendary_player',
    rarity: 'platinum',
    motif: 'crown',
    description: 'Reach power step 9 on Mastermind difficulty.',
    rewardXp: 260,
    isMajor: true,
    tags: ['diff_mastermind'],
    checkUnlocked: (c) => diffBestExponent(c, 'mastermind') >= 9,
    getProgress: (c) => ({ current: Math.min(9, diffBestExponent(c, 'mastermind')), target: 9, unit: 'step' }),
  },
  {
    id: 'pg_45_legend_champion',
    number: 45,
    name: 'Legend Champion',
    category: 'legendary_player',
    rarity: 'diamond',
    motif: 'crown',
    description: 'Reach power step 9 on Legend difficulty.',
    rewardXp: 420,
    isMajor: true,
    tags: ['diff_legend'],
    checkUnlocked: (c) => diffBestExponent(c, 'legend') >= 9,
    getProgress: (c) => ({ current: Math.min(9, diffBestExponent(c, 'legend')), target: 9, unit: 'step' }),
  },
  {
    id: 'pg_46_power_2_specialist',
    number: 46,
    name: 'Power 2 Specialist',
    category: 'legendary_player',
    rarity: 'gold',
    motif: 'math',
    description: 'Reach power step 10 (1,024) in a Base 2 game.',
    rewardXp: 150,
    isMajor: true,
    tags: ['base_2'],
    checkUnlocked: (c) => baseBestExponent(c, 2) >= 10,
    getProgress: (c) => ({ current: Math.min(10, baseBestExponent(c, 2)), target: 10, unit: 'step' }),
  },
  {
    id: 'pg_47_power_3_specialist',
    number: 47,
    name: 'Power 3 Specialist',
    category: 'legendary_player',
    rarity: 'gold',
    motif: 'math',
    description: 'Reach power step 8 (6,561) in a Base 3 game.',
    rewardXp: 160,
    isMajor: true,
    tags: ['base_3'],
    checkUnlocked: (c) => baseBestExponent(c, 3) >= 8,
    getProgress: (c) => ({ current: Math.min(8, baseBestExponent(c, 3)), target: 8, unit: 'step' }),
  },
  {
    id: 'pg_48_power_5_specialist',
    number: 48,
    name: 'Power 5 Specialist',
    category: 'legendary_player',
    rarity: 'platinum',
    motif: 'math',
    description: 'Reach power step 7 (78,125) in a Base 5 game.',
    rewardXp: 240,
    isMajor: true,
    tags: ['base_5'],
    checkUnlocked: (c) => baseBestExponent(c, 5) >= 7,
    getProgress: (c) => ({ current: Math.min(7, baseBestExponent(c, 5)), target: 7, unit: 'step' }),
  },
  {
    id: 'pg_49_power_10_specialist',
    number: 49,
    name: 'Power 10 Specialist',
    category: 'legendary_player',
    rarity: 'platinum',
    motif: 'math',
    description: 'Reach power step 6 (1,000,000) in a Base 10 game.',
    rewardXp: 240,
    isMajor: true,
    tags: ['base_10'],
    checkUnlocked: (c) => baseBestExponent(c, 10) >= 6,
    getProgress: (c) => ({ current: Math.min(6, baseBestExponent(c, 10)), target: 6, unit: 'step' }),
  },
  {
    id: 'pg_50_ultimate_champion',
    number: 50,
    name: 'Ultimate Power Grid Champion',
    category: 'legendary_player',
    rarity: 'legendary',
    motif: 'crown',
    description: 'Earn 40 POWER GRID badges and reach Player Level 15.',
    rewardXp: 1000,
    isMajor: true,
    tags: ['ultimate'],
    checkUnlocked: (c) => {
      const others = Array.from(c.unlockedIds).filter((id) => id !== 'pg_50_ultimate_champion').length;
      return others >= 40 && c.progress.level >= 15;
    },
    getProgress: (c) => {
      const others = Array.from(c.unlockedIds).filter((id) => id !== 'pg_50_ultimate_champion').length;
      return { current: Math.min(40, others), target: 40, unit: 'badges' };
    },
  },
];

export const INITIAL_REVEALED_BADGE_IDS: string[] = [
  'pg_01_first_move',
  'pg_02_first_merge',
  'pg_03_first_game',
  'pg_04_first_score',
  'pg_05_rising_star',
  'pg_06_tile_beginner',
  'pg_07_first_upgrade',
  'pg_08_quick_starter',
  'pg_11_tile_collector',
  'pg_16_chain_merger',
  'pg_21_score_starter',
  'pg_31_first_flame',
];

export function createInitialBadgeState(): PowerBadgeState {
  return {
    unlockedIds: [],
    unlockedAt: {},
    revealedIds: [...INITIAL_REVEALED_BADGE_IDS],
    batchesUnlocked: 1,
  };
}

/**
 * Computes local preference weights from the player's actual local gameplay data
 * so each newly unlocked 10-badge batch surfaces challenges matched to how they play,
 * while guaranteeing all 50 badges remain reachable.
 */
function scoreBadgeRelevance(
  badge: PowerBadgeDefinition,
  stats: PowerStats,
  streak: PowerStreakData
): number {
  let weight = 100 - badge.number; // natural progression baseline

  // Preferred base affinity
  let favoriteBase = 2;
  let maxBaseGames = 0;
  for (const [bKey, bStat] of Object.entries(stats.bestByBase)) {
    if (bStat.gamesPlayed > maxBaseGames) {
      maxBaseGames = bStat.gamesPlayed;
      favoriteBase = Number(bKey);
    }
  }
  if (badge.tags.includes(`base_${favoriteBase}`)) weight += 65;

  // Preferred difficulty affinity
  let favoriteDiff: string = 'strategist';
  let maxDiffGames = 0;
  for (const [dKey, dStat] of Object.entries(stats.bestByDifficulty)) {
    if (dStat.gamesPlayed > maxDiffGames) {
      maxDiffGames = dStat.gamesPlayed;
      favoriteDiff = dKey;
    }
  }
  if (badge.tags.includes(`diff_${favoriteDiff}`)) weight += 55;

  // Rectangular / custom grid explorer affinity
  if (stats.rectangularGamesPlayed > 0 && badge.tags.includes('rectangular')) {
    weight += 50;
  }

  // Daily streak player affinity
  if (streak.activeDates.length >= 2 && badge.tags.includes('streak')) {
    weight += 45;
  }

  // Long-session / high-move affinity
  if (stats.totalMoves >= 120 && badge.tags.includes('session')) {
    weight += 35;
  }

  // Keep #50 ultimate champion for the final batch
  if (badge.id === 'pg_50_ultimate_champion') {
    weight = -1000;
  }

  return weight;
}

export function getTargetRevealedCount(earnedCount: number): { targetRevealed: number; targetBatches: number } {
  const extraBatches = Math.floor(earnedCount / 10);
  const targetBatches = Math.min(5, 1 + extraBatches);
  const targetRevealed = Math.min(POWER_BADGES.length, INITIAL_REVEALED_BADGE_IDS.length + extraBatches * 10);
  return { targetRevealed, targetBatches };
}

export interface BadgeEvaluationResult {
  nextState: PowerBadgeState;
  newlyUnlocked: PowerBadgeDefinition[];
  totalRewardXp: number;
  batchUnlockedEvent: {
    batchNumber: number;
    newlyRevealedCount: number;
    totalRevealed: number;
  } | null;
}

/**
 * Evaluates all 50 badges against current game/stats/streak state, awards any newly earned
 * badges immediately (even if hidden—automatically revealing them), and unlocks the next
 * progressive batch whenever earned count crosses a multiple of 10!
 */
export function evaluatePowerBadges(
  state: PowerBadgeState,
  ctxInput: Omit<PowerBadgeEvalContext, 'unlockedIds'>
): BadgeEvaluationResult {
  const unlockedSet = new Set(state.unlockedIds);
  const revealedSet = new Set(state.revealedIds);
  const unlockedAt = { ...state.unlockedAt };
  const newlyUnlocked: PowerBadgeDefinition[] = [];
  let totalRewardXp = 0;

  // Evaluate badges 1..49 first, then #50 so #50 sees updated earned count in the same pass
  const ordered = [
    ...POWER_BADGES.filter((b) => b.id !== 'pg_50_ultimate_champion'),
    ...POWER_BADGES.filter((b) => b.id === 'pg_50_ultimate_champion'),
  ];

  const now = Date.now();
  for (const badge of ordered) {
    if (unlockedSet.has(badge.id)) continue;
    const ctx: PowerBadgeEvalContext = { ...ctxInput, unlockedIds: unlockedSet };
    if (badge.checkUnlocked(ctx)) {
      unlockedSet.add(badge.id);
      revealedSet.add(badge.id);
      unlockedAt[badge.id] = now;
      newlyUnlocked.push(badge);
      totalRewardXp += badge.rewardXp;
    }
  }

  // Progressive batch discovery check (every 10 earned badges reveals next batch of 10)
  const { targetRevealed, targetBatches } = getTargetRevealedCount(unlockedSet.size);
  let batchUnlockedEvent: BadgeEvaluationResult['batchUnlockedEvent'] = null;

  if (revealedSet.size < targetRevealed) {
    const hiddenCandidates = POWER_BADGES.filter((b) => !revealedSet.has(b.id));
    hiddenCandidates.sort(
      (a, b) =>
        scoreBadgeRelevance(b, ctxInput.stats, ctxInput.streak) -
        scoreBadgeRelevance(a, ctxInput.stats, ctxInput.streak)
    );
    const needed = targetRevealed - revealedSet.size;
    const toReveal = hiddenCandidates.slice(0, needed);
    for (const b of toReveal) {
      revealedSet.add(b.id);
    }
    if (toReveal.length > 0 && targetBatches > state.batchesUnlocked) {
      batchUnlockedEvent = {
        batchNumber: targetBatches,
        newlyRevealedCount: toReveal.length,
        totalRevealed: revealedSet.size,
      };
    }
  }

  return {
    nextState: {
      unlockedIds: Array.from(unlockedSet),
      unlockedAt,
      revealedIds: Array.from(revealedSet),
      batchesUnlocked: Math.max(state.batchesUnlocked, targetBatches),
    },
    newlyUnlocked,
    totalRewardXp,
    batchUnlockedEvent,
  };
}

export function getBadgeById(id: string): PowerBadgeDefinition | undefined {
  return POWER_BADGES.find((b) => b.id === id);
}
