/**
 * POWER GRID — Normalized Player Level Progression System
 *
 * Completely independent from game score and normalized across ALL mathematical bases!
 * Because progression XP uses tile exponent step `e` (rather than raw `B^e` numeric magnitude),
 * reaching step 5 in Base 2 (32) yields the exact same base XP as step 5 in Base 10 (100,000),
 * scaled fairly by difficulty, merge count K, and board density challenge.
 */

import type { PowerConfig, PowerPlayerProgress } from '../types';
import { POWER_DIFFICULTY_PROFILES } from './powerEngine';

const LEVEL_TITLES: ReadonlyArray<{ minLevel: number; title: string }> = [
  { minLevel: 1, title: 'Grid Initiate' },
  { minLevel: 3, title: 'Power Apprentice' },
  { minLevel: 6, title: 'Sequence Tactician' },
  { minLevel: 10, title: 'Exponent Strategist' },
  { minLevel: 15, title: 'Matrix Architect' },
  { minLevel: 21, title: 'Harmonic Master' },
  { minLevel: 28, title: 'Algebraic Virtuoso' },
  { minLevel: 36, title: 'Grandmaster of Powers' },
  { minLevel: 45, title: 'Exponent Sovereign' },
];

export function getPlayerTitle(level: number): string {
  let title = LEVEL_TITLES[0].title;
  for (const entry of LEVEL_TITLES) {
    if (level >= entry.minLevel) title = entry.title;
  }
  return title;
}

/**
 * Total cumulative XP needed to reach a given level (level 1 starts at 0 XP).
 */
export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) {
    total += Math.round(120 * Math.pow(l, 1.48));
  }
  return total;
}

export function computeLevelFromTotalXp(totalXp: number): PowerPlayerProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp && level < 999) {
    level += 1;
  }
  const currentLevelFloor = xpRequiredForLevel(level);
  return {
    xp: safeXp - currentLevelFloor,
    level,
    title: getPlayerTitle(level),
    totalXpEarned: safeXp,
  };
}

export function getLevelProgressBar(progress: PowerPlayerProgress): {
  currentInLevel: number;
  neededForNext: number;
  percent: number;
} {
  const floor = xpRequiredForLevel(progress.level);
  const next = xpRequiredForLevel(progress.level + 1);
  const neededForNext = Math.max(1, next - floor);
  const currentInLevel = Math.max(0, Math.min(neededForNext, progress.totalXpEarned - floor));
  return {
    currentInLevel,
    neededForNext,
    percent: Math.min(100, Math.round((currentInLevel / neededForNext) * 100)),
  };
}

export function createInitialPlayerProgress(): PowerPlayerProgress {
  return computeLevelFromTotalXp(0);
}

/**
 * Calculates fair, base-normalized XP gained from merges in a single move.
 */
export function calculateMoveXp(
  mergedExponents: number[],
  config: PowerConfig
): number {
  if (mergedExponents.length === 0) return 0;

  const diffMult = POWER_DIFFICULTY_PROFILES[config.difficulty].xpMultiplier;
  // Higher merge counts K are significantly harder
  const mergeMult = 1 + (config.mergeCount - 2) * 0.35;
  // Tighter grids (fewer cells) demand higher tactical skill; huge grids give a slight dampening
  const cells = config.rows * config.cols;
  const gridMult = cells <= 12 ? 1.3 : cells <= 16 ? 1.1 : cells <= 25 ? 1.0 : 0.88;

  let raw = 0;
  for (const exp of mergedExponents) {
    const relativeStep = Math.max(1, exp - config.startingExponent + 1);
    raw += Math.pow(relativeStep, 1.42) * 3.5;
  }

  // Chain merge bonus
  if (mergedExponents.length >= 2) {
    raw *= 1 + (mergedExponents.length - 1) * 0.2;
  }

  return Math.max(1, Math.round(raw * diffMult * mergeMult * gridMult));
}

export function awardPlayerXp(
  current: PowerPlayerProgress,
  xpDelta: number
): { next: PowerPlayerProgress; leveledUp: boolean } {
  const delta = Math.max(0, Math.round(xpDelta));
  if (delta === 0) return { next: current, leveledUp: false };
  const next = computeLevelFromTotalXp(current.totalXpEarned + delta);
  return {
    next,
    leveledUp: next.level > current.level,
  };
}
