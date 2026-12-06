import type { DifficultyLevel, GameConfig, PlayerProgress } from '../types';
import { DIFFICULTY_PROFILES } from './boardEngine';

/**
 * GAME SCORE (Independent Measurement #1)
 * Earned strictly through successful shape merges.
 * Formula scales smoothly with resulting shape tier, merge count, difficulty, and combo streak.
 */
export function calculateMoveScore(
  merges: Array<{ level: number; mergedCount: number }>,
  mergeCount: number,
  difficulty: DifficultyLevel,
  comboStreak: number
): number {
  if (merges.length === 0) return 0;
  const diffMult = DIFFICULTY_PROFILES[difficulty].scoreMultiplier;
  const mergeCountMult = 1 + (Math.max(2, mergeCount) - 2) * 0.65;
  const multiMergeBonus = merges.length > 1 ? 1 + (merges.length - 1) * 0.25 : 1;
  const streakBonus = comboStreak > 1 ? 1 + Math.min(0.6, (comboStreak - 1) * 0.08) : 1;

  let raw = 0;
  for (const m of merges) {
    // Exponentially rewarding higher shape tiers without relying on 2^n numbers on tiles
    const tierValue = Math.round(14 * Math.pow(1.62, m.level - 1));
    raw += tierValue;
  }

  return Math.max(10, Math.round(raw * mergeCountMult * diffMult * multiMergeBonus * streakBonus));
}

/**
 * PLAYER LEVEL (Independent Measurement #2)
 * Determined by normalized shape progression, difficulty, and merge efficiency —
 * completely independent from raw game score!
 */
const LEVEL_TITLES: Array<{ minLevel: number; title: string }> = [
  { minLevel: 1, title: 'Geometry Initiate' },
  { minLevel: 3, title: 'Form Seeker' },
  { minLevel: 6, title: 'Facet Crafter' },
  { minLevel: 10, title: 'Symmetry Weaver' },
  { minLevel: 15, title: 'Prism Architect' },
  { minLevel: 21, title: 'Astral Sculptor' },
  { minLevel: 28, title: 'Harmonic Savant' },
  { minLevel: 36, title: 'Mythic Geometer' },
  { minLevel: 45, title: 'Eternal Luminary' },
  { minLevel: 60, title: 'Sovereign of Forms' },
];

export function getPlayerTitle(level: number): string {
  let title = LEVEL_TITLES[0].title;
  for (const entry of LEVEL_TITLES) {
    if (level >= entry.minLevel) title = entry.title;
  }
  return title;
}

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  // Smooth quadratic-ish progression curve
  return Math.round(120 * Math.pow(level - 1, 1.48));
}

export function computePlayerProgressFromXp(totalXp: number): PlayerProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp && level < 500) {
    level += 1;
  }
  return {
    level,
    xp: safeXp,
    xpForCurrentLevel: xpRequiredForLevel(level),
    xpForNextLevel: xpRequiredForLevel(level + 1),
    title: getPlayerTitle(level),
  };
}

/**
 * Calculates Player Level XP earned from a completed or progressing run.
 * Normalizes shape progression by grid area and merge count so tight boards & harder difficulties
 * reward true mastery rather than inflated raw scores.
 */
export function calculateSessionXp(params: {
  config: GameConfig;
  highestShape: number;
  merges: number;
  moves: number;
  reachedTarget: boolean;
}): number {
  const { config, highestShape, merges, moves, reachedTarget } = params;
  if (merges === 0 && moves < 3) return 0;

  const diffMult = DIFFICULTY_PROFILES[config.difficulty].xpMultiplier;
  const cells = config.rows * config.cols;
  // Smaller / tighter grids earn slightly higher normalization factor
  const densityNorm = Math.max(0.75, Math.min(1.45, 20 / Math.max(12, cells)));
  const mergeRuleMult = 1 + (config.mergeCount - 2) * 0.45;
  const efficiency = moves > 0 ? Math.min(1, merges / moves) : 0;

  const shapeProgressionXp = Math.pow(Math.max(1, highestShape), 1.55) * 9.5;
  const efficiencyXp = efficiency * 65;
  const activityXp = Math.min(120, merges * 1.4);
  const milestoneBonus = reachedTarget ? 55 : 0;

  return Math.max(
    8,
    Math.round((shapeProgressionXp * densityNorm * mergeRuleMult + efficiencyXp + activityXp + milestoneBonus) * diffMult)
  );
}
