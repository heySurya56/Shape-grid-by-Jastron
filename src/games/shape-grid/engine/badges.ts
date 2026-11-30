import type {
  BadgeCategory,
  BadgeDefinition,
  BadgeProgressState,
  BadgeRarity,
  PlayerProgress,
  ShapeGridStats,
  StreakData,
} from '../types';

export const BADGE_CATEGORY_LABELS: Record<BadgeCategory, string> = {
  'first-steps': 'First Steps',
  'shape-master': 'Shape Master',
  'scoring-champion': 'Scoring Champion',
  'daily-streak': 'Daily Streak',
  'legendary-player': 'Legendary Player',
};

export const BADGE_RARITY_META: Record<
  BadgeRarity,
  { label: string; textClass: string; borderClass: string }
> = {
  common: {
    label: 'Common',
    textClass: 'text-slate-500 dark:text-slate-400',
    borderClass: 'border-slate-300 dark:border-slate-700',
  },
  rare: {
    label: 'Rare',
    textClass: 'text-sky-600 dark:text-sky-400',
    borderClass: 'border-sky-400/50 dark:border-sky-500/40',
  },
  epic: {
    label: 'Epic',
    textClass: 'text-violet-600 dark:text-violet-400',
    borderClass: 'border-violet-400/50 dark:border-violet-500/40',
  },
  legendary: {
    label: 'Legendary',
    textClass: 'text-amber-600 dark:text-amber-400',
    borderClass: 'border-amber-400/60 dark:border-amber-500/50',
  },
};

export interface BadgeEvaluationContext {
  stats: ShapeGridStats;
  progress: PlayerProgress;
  streaks: StreakData;
  currentUnlockedCount: number;
}

/**
 * 50 Independent SHAPE GRID Badges across 5 categories (10 per category).
 * Exactly 14 badges are initially visible; remaining 36 unlock progressively as players earn achievements.
 */
export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // === 1. FIRST STEPS (10) ===
  {
    id: 'fs_first_shape',
    name: 'First Shape',
    description: 'Make your very first move on any SHAPE GRID board.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 1,
    initiallyVisible: true,
    targetValue: 1,
  },
  {
    id: 'fs_first_merge',
    name: 'First Merge',
    description: 'Merge matching geometric shapes for the first time.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 2,
    initiallyVisible: true,
    targetValue: 1,
  },
  {
    id: 'fs_quick_starter',
    name: 'Quick Starter',
    description: 'Play a game in Quick Play mode.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 3,
    initiallyVisible: true,
    targetValue: 1,
    preferenceTags: ['quick'],
  },
  {
    id: 'fs_endless_awakening',
    name: 'Endless Awakening',
    description: 'Begin your first run in Unlimited mode.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 6,
    initiallyVisible: true,
    targetValue: 1,
    preferenceTags: ['unlimited'],
  },
  {
    id: 'fs_custom_architect',
    name: 'Custom Architect',
    description: 'Play a custom board crafted in Your Wish mode.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 5,
    initiallyVisible: false,
    prerequisiteIds: ['fs_first_merge'],
    targetValue: 1,
    preferenceTags: ['wish'],
  },
  {
    id: 'fs_roll_of_fate',
    name: 'Roll of Fate',
    description: 'Play a generated tall board in Random mode.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 4,
    initiallyVisible: false,
    prerequisiteIds: ['fs_first_merge'],
    targetValue: 1,
    preferenceTags: ['random'],
  },
  {
    id: 'fs_triple_harmony',
    name: 'Triple Harmony',
    description: 'Play a board configured with a Merge Count of 3 or higher.',
    category: 'first-steps',
    rarity: 'rare',
    shapeLevelEmblem: 8,
    initiallyVisible: false,
    prerequisiteIds: ['fs_custom_architect', 'fs_roll_of_fate'],
    targetValue: 1,
    preferenceTags: ['merge3'],
  },
  {
    id: 'fs_warming_up',
    name: 'Steady Hands',
    description: 'Perform 50 total shape merges across all modes.',
    category: 'first-steps',
    rarity: 'common',
    shapeLevelEmblem: 5,
    initiallyVisible: false,
    prerequisiteIds: ['fs_first_merge'],
    targetValue: 50,
  },
  {
    id: 'fs_versatile_mind',
    name: 'Versatile Mind',
    description: 'Play at least one game in all four modes: Quick, Unlimited, Your Wish, and Random.',
    category: 'first-steps',
    rarity: 'rare',
    shapeLevelEmblem: 9,
    initiallyVisible: false,
    prerequisiteIds: ['fs_quick_starter', 'fs_endless_awakening'],
    targetValue: 4,
  },
  {
    id: 'fs_ten_sessions',
    name: 'Dedicated Puzzler',
    description: 'Play 10 total SHAPE GRID games.',
    category: 'first-steps',
    rarity: 'rare',
    shapeLevelEmblem: 7,
    initiallyVisible: false,
    prerequisiteIds: ['fs_warming_up'],
    targetValue: 10,
  },

  // === 2. SHAPE MASTER (10) ===
  {
    id: 'sm_shape_collector',
    name: 'Shape Collector',
    description: 'Forge the Pentagon (5th geometric form).',
    category: 'shape-master',
    rarity: 'common',
    shapeLevelEmblem: 5,
    initiallyVisible: true,
    targetValue: 5,
  },
  {
    id: 'sm_geometry_explorer',
    name: 'Geometry Explorer',
    description: 'Forge the Star (7th geometric form).',
    category: 'shape-master',
    rarity: 'common',
    shapeLevelEmblem: 7,
    initiallyVisible: true,
    targetValue: 7,
  },
  {
    id: 'sm_crystal_hunter',
    name: 'Crystal Hunter',
    description: 'Forge the luminous Crystal (10th geometric form).',
    category: 'shape-master',
    rarity: 'rare',
    shapeLevelEmblem: 10,
    initiallyVisible: true,
    targetValue: 10,
  },
  {
    id: 'sm_lotus_weaver',
    name: 'Lotus Weaver',
    description: 'Forge the Lotus (13th geometric form).',
    category: 'shape-master',
    rarity: 'rare',
    shapeLevelEmblem: 13,
    initiallyVisible: false,
    prerequisiteIds: ['sm_crystal_hunter'],
    targetValue: 13,
  },
  {
    id: 'sm_compass_artisan',
    name: 'Compass Artisan',
    description: 'Forge the Compass (17th geometric form).',
    category: 'shape-master',
    rarity: 'epic',
    shapeLevelEmblem: 17,
    initiallyVisible: false,
    prerequisiteIds: ['sm_lotus_weaver'],
    targetValue: 17,
  },
  {
    id: 'sm_crown_seeker',
    name: 'Crown Seeker',
    description: 'Forge the gilded Crown (19th geometric form).',
    category: 'shape-master',
    rarity: 'epic',
    shapeLevelEmblem: 19,
    initiallyVisible: false,
    prerequisiteIds: ['sm_compass_artisan'],
    targetValue: 19,
  },
  {
    id: 'sm_vortex_sculptor',
    name: 'Vortex Sculptor',
    description: 'Forge the Vortex (21st geometric form).',
    category: 'shape-master',
    rarity: 'epic',
    shapeLevelEmblem: 21,
    initiallyVisible: false,
    prerequisiteIds: ['sm_crown_seeker'],
    targetValue: 21,
  },
  {
    id: 'sm_relic_keeper',
    name: 'Relic Keeper',
    description: 'Discover 15 distinct shapes in your geometric collection.',
    category: 'shape-master',
    rarity: 'rare',
    shapeLevelEmblem: 26,
    initiallyVisible: false,
    prerequisiteIds: ['sm_crystal_hunter'],
    targetValue: 15,
  },
  {
    id: 'sm_master_of_shapes',
    name: 'Master of Shapes',
    description: 'Ascend to the 30th geometric form (Radiance).',
    category: 'shape-master',
    rarity: 'legendary',
    shapeLevelEmblem: 30,
    initiallyVisible: false,
    prerequisiteIds: ['sm_vortex_sculptor'],
    targetValue: 30,
  },
  {
    id: 'sm_beyond_horizon',
    name: 'Beyond the Horizon',
    description: 'Forge a procedurally generated Eternal shape beyond the 54th form.',
    category: 'shape-master',
    rarity: 'legendary',
    shapeLevelEmblem: 55,
    initiallyVisible: false,
    prerequisiteIds: ['sm_master_of_shapes'],
    targetValue: 55,
    preferenceTags: ['unlimited'],
  },

  // === 3. SCORING CHAMPION (10) ===
  {
    id: 'sc_rising_spark',
    name: 'Rising Spark',
    description: 'Reach a single-game score of 1,000 points.',
    category: 'scoring-champion',
    rarity: 'common',
    shapeLevelEmblem: 4,
    initiallyVisible: true,
    targetValue: 1000,
  },
  {
    id: 'sc_diamond_champion',
    name: 'Diamond Champion',
    description: 'Reach a single-game score of 5,000 points.',
    category: 'scoring-champion',
    rarity: 'rare',
    shapeLevelEmblem: 4,
    initiallyVisible: true,
    targetValue: 5000,
  },
  {
    id: 'sc_chain_architect',
    name: 'Chain Architect',
    description: 'Trigger 3 or more shape merges in a single move.',
    category: 'scoring-champion',
    rarity: 'rare',
    shapeLevelEmblem: 12,
    initiallyVisible: true,
    targetValue: 3,
    preferenceTags: ['efficiency'],
  },
  {
    id: 'sc_prism_scorer',
    name: 'Prism Scorer',
    description: 'Reach a single-game score of 15,000 points.',
    category: 'scoring-champion',
    rarity: 'rare',
    shapeLevelEmblem: 12,
    initiallyVisible: false,
    prerequisiteIds: ['sc_diamond_champion'],
    targetValue: 15000,
  },
  {
    id: 'sc_radiant_surge',
    name: 'Radiant Surge',
    description: 'Reach a single-game score of 50,000 points.',
    category: 'scoring-champion',
    rarity: 'epic',
    shapeLevelEmblem: 14,
    initiallyVisible: false,
    prerequisiteIds: ['sc_prism_scorer'],
    targetValue: 50000,
  },
  {
    id: 'sc_grand_tally',
    name: 'Grand Tally',
    description: 'Reach a single-game score of 100,000 points.',
    category: 'scoring-champion',
    rarity: 'epic',
    shapeLevelEmblem: 19,
    initiallyVisible: false,
    prerequisiteIds: ['sc_radiant_surge'],
    targetValue: 100000,
  },
  {
    id: 'sc_cascade_virtuoso',
    name: 'Cascade Virtuoso',
    description: 'Trigger 5 or more merges in a single move.',
    category: 'scoring-champion',
    rarity: 'epic',
    shapeLevelEmblem: 24,
    initiallyVisible: false,
    prerequisiteIds: ['sc_chain_architect'],
    targetValue: 5,
    preferenceTags: ['efficiency'],
  },
  {
    id: 'sc_precision_maestro',
    name: 'Precision Maestro',
    description: 'Finish a 50+ move game with at least 45% merge efficiency.',
    category: 'scoring-champion',
    rarity: 'epic',
    shapeLevelEmblem: 16,
    initiallyVisible: false,
    prerequisiteIds: ['sc_chain_architect'],
    targetValue: 45,
    preferenceTags: ['efficiency'],
  },
  {
    id: 'sc_score_titan',
    name: 'Score Titan',
    description: 'Reach a single-game score of 250,000 points.',
    category: 'scoring-champion',
    rarity: 'legendary',
    shapeLevelEmblem: 40,
    initiallyVisible: false,
    prerequisiteIds: ['sc_grand_tally'],
    targetValue: 250000,
  },
  {
    id: 'sc_cumulative_legend',
    name: 'Cumulative Legend',
    description: 'Earn 1,000,000 cumulative lifetime points in SHAPE GRID.',
    category: 'scoring-champion',
    rarity: 'legendary',
    shapeLevelEmblem: 47,
    initiallyVisible: false,
    prerequisiteIds: ['sc_radiant_surge'],
    targetValue: 1000000,
  },

  // === 4. DAILY STREAK (10) ===
  {
    id: 'ds_day_one',
    name: 'First Flame',
    description: 'Complete a valid game session today to start your Daily Streak.',
    category: 'daily-streak',
    rarity: 'common',
    shapeLevelEmblem: 3,
    initiallyVisible: true,
    targetValue: 1,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_three_day',
    name: 'Three-Day Rhythm',
    description: 'Maintain an active streak for 3 consecutive calendar days.',
    category: 'daily-streak',
    rarity: 'common',
    shapeLevelEmblem: 7,
    initiallyVisible: true,
    targetValue: 3,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_weekly_devotion',
    name: 'Weekly Devotion',
    description: 'Reach a 7-day consecutive Daily Streak.',
    category: 'daily-streak',
    rarity: 'rare',
    shapeLevelEmblem: 14,
    initiallyVisible: false,
    prerequisiteIds: ['ds_three_day'],
    targetValue: 7,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_fortnight_flow',
    name: 'Fortnight Flow',
    description: 'Reach a 14-day consecutive Daily Streak.',
    category: 'daily-streak',
    rarity: 'rare',
    shapeLevelEmblem: 18,
    initiallyVisible: false,
    prerequisiteIds: ['ds_weekly_devotion'],
    targetValue: 14,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_lunar_cycle',
    name: 'Lunar Cycle',
    description: 'Reach a 30-day consecutive Daily Streak.',
    category: 'daily-streak',
    rarity: 'epic',
    shapeLevelEmblem: 28,
    initiallyVisible: false,
    prerequisiteIds: ['ds_fortnight_flow'],
    targetValue: 30,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_unbroken_resolve',
    name: 'Unbroken Resolve',
    description: 'Reach a 60-day consecutive Daily Streak.',
    category: 'daily-streak',
    rarity: 'epic',
    shapeLevelEmblem: 36,
    initiallyVisible: false,
    prerequisiteIds: ['ds_lunar_cycle'],
    targetValue: 60,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_centurion',
    name: 'Centurion Streak',
    description: 'Reach a 100-day consecutive Daily Streak.',
    category: 'daily-streak',
    rarity: 'legendary',
    shapeLevelEmblem: 48,
    initiallyVisible: false,
    prerequisiteIds: ['ds_unbroken_resolve'],
    targetValue: 100,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_five_active_days',
    name: 'Returning Craft',
    description: 'Log 5 total active calendar days in SHAPE GRID.',
    category: 'daily-streak',
    rarity: 'common',
    shapeLevelEmblem: 9,
    initiallyVisible: false,
    prerequisiteIds: ['ds_day_one'],
    targetValue: 5,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_twenty_active_days',
    name: 'Seasoned Habit',
    description: 'Log 20 total active calendar days in SHAPE GRID.',
    category: 'daily-streak',
    rarity: 'rare',
    shapeLevelEmblem: 22,
    initiallyVisible: false,
    prerequisiteIds: ['ds_five_active_days'],
    targetValue: 20,
    preferenceTags: ['streak'],
  },
  {
    id: 'ds_streak_champion',
    name: 'Daily Streak Champion',
    description: 'Log 50 total active calendar days or a 30-day best streak.',
    category: 'daily-streak',
    rarity: 'legendary',
    shapeLevelEmblem: 49,
    initiallyVisible: false,
    prerequisiteIds: ['ds_twenty_active_days'],
    targetValue: 50,
    preferenceTags: ['streak'],
  },

  // === 5. LEGENDARY PLAYER (10) ===
  {
    id: 'lp_endless_explorer',
    name: 'Endless Explorer',
    description: 'Reach the 12th geometric form (Prism) or higher in Unlimited mode.',
    category: 'legendary-player',
    rarity: 'rare',
    shapeLevelEmblem: 12,
    initiallyVisible: true,
    targetValue: 12,
    preferenceTags: ['unlimited'],
  },
  {
    id: 'lp_legend_challenger',
    name: 'Legend Challenger',
    description: 'Play a game on Legend difficulty.',
    category: 'legendary-player',
    rarity: 'rare',
    shapeLevelEmblem: 19,
    initiallyVisible: true,
    targetValue: 1,
    preferenceTags: ['legend'],
  },
  {
    id: 'lp_legend_survivor',
    name: 'Legend Survivor',
    description: 'Survive at least 50 moves in a single Legend difficulty game.',
    category: 'legendary-player',
    rarity: 'epic',
    shapeLevelEmblem: 27,
    initiallyVisible: false,
    prerequisiteIds: ['lp_legend_challenger'],
    targetValue: 50,
    preferenceTags: ['legend'],
  },
  {
    id: 'lp_tall_tactician',
    name: 'Tall Grid Tactician',
    description: 'Score 4,000+ points on a tall Random board with 8 or more rows.',
    category: 'legendary-player',
    rarity: 'epic',
    shapeLevelEmblem: 25,
    initiallyVisible: false,
    prerequisiteIds: ['fs_roll_of_fate'],
    targetValue: 4000,
    preferenceTags: ['random'],
  },
  {
    id: 'lp_triple_tactician',
    name: 'Triple-Merge Tactician',
    description: 'Forge the 7th geometric form (Star) on a Merge Count 3+ board.',
    category: 'legendary-player',
    rarity: 'epic',
    shapeLevelEmblem: 15,
    initiallyVisible: false,
    prerequisiteIds: ['fs_triple_harmony'],
    targetValue: 7,
    preferenceTags: ['merge3'],
  },
  {
    id: 'lp_marathon_mind',
    name: 'Marathon Mind',
    description: 'Complete 500 total shape merges across your career.',
    category: 'legendary-player',
    rarity: 'rare',
    shapeLevelEmblem: 23,
    initiallyVisible: false,
    prerequisiteIds: ['fs_warming_up'],
    targetValue: 500,
  },
  {
    id: 'lp_grand_weaver',
    name: 'Grand Weaver',
    description: 'Complete 2,500 total shape merges across your career.',
    category: 'legendary-player',
    rarity: 'epic',
    shapeLevelEmblem: 37,
    initiallyVisible: false,
    prerequisiteIds: ['lp_marathon_mind'],
    targetValue: 2500,
  },
  {
    id: 'lp_ascended_architect',
    name: 'Ascended Architect',
    description: 'Reach Player Level 10.',
    category: 'legendary-player',
    rarity: 'epic',
    shapeLevelEmblem: 31,
    initiallyVisible: false,
    prerequisiteIds: ['sm_shape_collector'],
    targetValue: 10,
  },
  {
    id: 'lp_mythic_paragon',
    name: 'Mythic Paragon',
    description: 'Reach Player Level 25.',
    category: 'legendary-player',
    rarity: 'legendary',
    shapeLevelEmblem: 44,
    initiallyVisible: false,
    prerequisiteIds: ['lp_ascended_architect'],
    targetValue: 25,
  },
  {
    id: 'lp_legendary_shape_master',
    name: 'Legendary Shape Master',
    description: 'Unlock 35 SHAPE GRID badges across all five categories.',
    category: 'legendary-player',
    rarity: 'legendary',
    shapeLevelEmblem: 54,
    initiallyVisible: false,
    prerequisiteIds: ['lp_ascended_architect', 'sm_crystal_hunter'],
    targetValue: 35,
  },
];

export function getBadgeProgressValue(badgeId: string, ctx: BadgeEvaluationContext): number {
  const { stats, progress, streaks, currentUnlockedCount } = ctx;
  const distinctModesPlayed = (['quick', 'unlimited', 'wish', 'random'] as const).filter(
    (m) => stats.modesPlayed[m].gamesPlayed > 0
  ).length;
  const merge3Count = Object.entries(stats.preferredMergeCounts)
    .filter(([k]) => Number(k) >= 3)
    .reduce((sum, [, v]) => sum + v, 0);

  switch (badgeId) {
    case 'fs_first_shape': return stats.totalMoves;
    case 'fs_first_merge': return stats.totalMerges;
    case 'fs_quick_starter': return stats.modesPlayed.quick.gamesPlayed;
    case 'fs_endless_awakening': return stats.modesPlayed.unlimited.gamesPlayed;
    case 'fs_custom_architect': return stats.modesPlayed.wish.gamesPlayed;
    case 'fs_roll_of_fate': return stats.modesPlayed.random.gamesPlayed;
    case 'fs_triple_harmony': return merge3Count;
    case 'fs_warming_up': return stats.totalMerges;
    case 'fs_versatile_mind': return distinctModesPlayed;
    case 'fs_ten_sessions': return stats.gamesPlayed;

    case 'sm_shape_collector': return stats.highestShapeEver;
    case 'sm_geometry_explorer': return stats.highestShapeEver;
    case 'sm_crystal_hunter': return stats.highestShapeEver;
    case 'sm_lotus_weaver': return stats.highestShapeEver;
    case 'sm_compass_artisan': return stats.highestShapeEver;
    case 'sm_crown_seeker': return stats.highestShapeEver;
    case 'sm_vortex_sculptor': return stats.highestShapeEver;
    case 'sm_relic_keeper': return stats.discoveredShapes.length;
    case 'sm_master_of_shapes': return stats.highestShapeEver;
    case 'sm_beyond_horizon': return stats.highestShapeEver;

    case 'sc_rising_spark': return stats.bestScoreOverall;
    case 'sc_diamond_champion': return stats.bestScoreOverall;
    case 'sc_chain_architect': return stats.maxMergesInSingleMove;
    case 'sc_prism_scorer': return stats.bestScoreOverall;
    case 'sc_radiant_surge': return stats.bestScoreOverall;
    case 'sc_grand_tally': return stats.bestScoreOverall;
    case 'sc_cascade_virtuoso': return stats.maxMergesInSingleMove;
    case 'sc_precision_maestro': return stats.bestEfficiencyInLongGame;
    case 'sc_score_titan': return stats.bestScoreOverall;
    case 'sc_cumulative_legend': return stats.totalScoreCumulative;

    case 'ds_day_one': return streaks.activeDates.length;
    case 'ds_three_day': return streaks.bestStreak;
    case 'ds_weekly_devotion': return streaks.bestStreak;
    case 'ds_fortnight_flow': return streaks.bestStreak;
    case 'ds_lunar_cycle': return streaks.bestStreak;
    case 'ds_unbroken_resolve': return streaks.bestStreak;
    case 'ds_centurion': return streaks.bestStreak;
    case 'ds_five_active_days': return streaks.activeDates.length;
    case 'ds_twenty_active_days': return streaks.activeDates.length;
    case 'ds_streak_champion': return streaks.bestStreak >= 30 ? 50 : streaks.activeDates.length;

    case 'lp_endless_explorer': return stats.modesPlayed.unlimited.highestShape;
    case 'lp_legend_challenger': return stats.difficultyPlays.legend;
    case 'lp_legend_survivor': return stats.legendMaxMoves;
    case 'lp_tall_tactician': return stats.tallRandomBestScore;
    case 'lp_triple_tactician': return stats.tripleMergeHighestShape;
    case 'lp_marathon_mind': return stats.totalMerges;
    case 'lp_grand_weaver': return stats.totalMerges;
    case 'lp_ascended_architect': return progress.level;
    case 'lp_mythic_paragon': return progress.level;
    case 'lp_legendary_shape_master': return currentUnlockedCount;

    default: return 0;
  }
}

export function createInitialBadgeState(): BadgeProgressState {
  return {
    unlockedIds: [],
    unlockedAt: {},
    revealedIds: BADGE_DEFINITIONS.filter((b) => b.initiallyVisible).map((b) => b.id),
  };
}

export function evaluateBadges(
  current: BadgeProgressState,
  stats: ShapeGridStats,
  progress: PlayerProgress,
  streaks: StreakData
): {
  updated: BadgeProgressState;
  newlyUnlocked: BadgeDefinition[];
} {
  const unlockedSet = new Set(current.unlockedIds);
  const unlockedAt = { ...current.unlockedAt };
  const revealedSet = new Set(current.revealedIds);
  const newlyUnlocked: BadgeDefinition[] = [];
  const nowIso = new Date().toISOString();

  for (const badge of BADGE_DEFINITIONS) {
    if (badge.id === 'lp_legendary_shape_master') continue;
    if (unlockedSet.has(badge.id)) continue;

    const val = getBadgeProgressValue(badge.id, {
      stats,
      progress,
      streaks,
      currentUnlockedCount: unlockedSet.size,
    });

    if (val >= badge.targetValue) {
      unlockedSet.add(badge.id);
      revealedSet.add(badge.id);
      unlockedAt[badge.id] = nowIso;
      newlyUnlocked.push(badge);
    }
  }

  const metaBadge = BADGE_DEFINITIONS.find((b) => b.id === 'lp_legendary_shape_master');
  if (metaBadge && !unlockedSet.has(metaBadge.id) && unlockedSet.size >= metaBadge.targetValue) {
    unlockedSet.add(metaBadge.id);
    revealedSet.add(metaBadge.id);
    unlockedAt[metaBadge.id] = nowIso;
    newlyUnlocked.push(metaBadge);
  }

  for (const badge of BADGE_DEFINITIONS) {
    if (revealedSet.has(badge.id)) continue;
    if (badge.initiallyVisible) {
      revealedSet.add(badge.id);
      continue;
    }
    if (badge.prerequisiteIds && badge.prerequisiteIds.some((id) => unlockedSet.has(id))) {
      revealedSet.add(badge.id);
      continue;
    }
    const val = getBadgeProgressValue(badge.id, {
      stats,
      progress,
      streaks,
      currentUnlockedCount: unlockedSet.size,
    });
    if (val > 0 && val / badge.targetValue >= 0.4) {
      revealedSet.add(badge.id);
    }
  }

  return {
    updated: {
      unlockedIds: Array.from(unlockedSet),
      unlockedAt,
      revealedIds: Array.from(revealedSet),
    },
    newlyUnlocked,
  };
}

export function getRecentlyEarnedBadges(
  badgeState: BadgeProgressState,
  limit = 4
): Array<{ badge: BadgeDefinition; earnedAt: string }> {
  const byId = new Map(BADGE_DEFINITIONS.map((b) => [b.id, b]));
  return Object.entries(badgeState.unlockedAt)
    .map(([id, earnedAt]) => ({ badge: byId.get(id), earnedAt }))
    .filter((entry): entry is { badge: BadgeDefinition; earnedAt: string } => Boolean(entry.badge))
    .sort((a, b) => b.earnedAt.localeCompare(a.earnedAt))
    .slice(0, limit);
}

export function getPersonalizedBadgeSuggestions(
  badgeState: BadgeProgressState,
  stats: ShapeGridStats,
  progress: PlayerProgress,
  streaks: StreakData,
  limit = 3
): Array<{ badge: BadgeDefinition; progressPct: number; reason: string }> {
  const unlockedSet = new Set(badgeState.unlockedIds);
  const revealedSet = new Set(badgeState.revealedIds);

  const modeEntries = (['quick', 'unlimited', 'wish', 'random'] as const).map((m) => ({
    mode: m,
    plays: stats.modesPlayed[m].gamesPlayed,
  }));
  modeEntries.sort((a, b) => b.plays - a.plays);
  const favMode = modeEntries[0].plays > 0 ? modeEntries[0].mode : null;

  const diffEntries = (['explorer', 'strategist', 'mastermind', 'legend'] as const).map((d) => ({
    diff: d,
    plays: stats.difficultyPlays[d],
  }));
  diffEntries.sort((a, b) => b.plays - a.plays);
  const favDiff = diffEntries[0].plays > 0 ? diffEntries[0].diff : null;

  const usesMerge3 = (stats.preferredMergeCounts[3] ?? 0) + (stats.preferredMergeCounts[4] ?? 0) > 0;

  const candidates = BADGE_DEFINITIONS.filter(
    (b) => revealedSet.has(b.id) && !unlockedSet.has(b.id)
  ).map((badge) => {
    const val = getBadgeProgressValue(badge.id, {
      stats,
      progress,
      streaks,
      currentUnlockedCount: unlockedSet.size,
    });
    const ratio = Math.min(0.99, val / Math.max(1, badge.targetValue));
    let weight = ratio * 100;
    let reason = ratio > 0.35 ? 'Almost unlocked' : 'Next milestone';

    if (favMode && badge.preferenceTags?.includes(favMode)) {
      weight += 32;
      reason = `Matches your ${favMode === 'wish' ? 'Your Wish' : favMode} play`;
    }
    if (favDiff && badge.preferenceTags?.includes(favDiff)) {
      weight += 28;
      reason = `Tailored for ${favDiff} players`;
    }
    if (usesMerge3 && badge.preferenceTags?.includes('merge3')) {
      weight += 26;
      reason = 'Fits your triple-merge style';
    }
    if (streaks.currentStreak > 0 && badge.preferenceTags?.includes('streak')) {
      weight += 18;
      reason = 'Keep your daily streak going';
    }

    return {
      badge,
      progressPct: Math.round(ratio * 100),
      reason,
      weight,
    };
  });

  candidates.sort((a, b) => b.weight - a.weight);
  return candidates.slice(0, limit).map(({ badge, progressPct, reason }) => ({
    badge,
    progressPct,
    reason,
  }));
}
