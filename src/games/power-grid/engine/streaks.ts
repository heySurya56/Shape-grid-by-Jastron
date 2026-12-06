/**
 * POWER GRID — Daily Streak System
 *
 * Rules:
 * - Uses local calendar date (YYYY-MM-DD) based on device local time.
 * - Counts ONLY after a completed valid game session (never merely on app launch).
 * - Only 1 active day per local calendar date; duplicate rewards on the same day are prevented.
 * - Missing 1+ calendar days resets current consecutive streak to 1 on the next valid play day,
 *   while permanently preserving best-ever streak and active date history.
 * - Milestones: 1, 3, 7, 14, 21, 30, 40, 50, 75, 100 days.
 */

import type { PowerStreakData } from '../types';

export const STREAK_MILESTONES = [1, 3, 7, 14, 21, 30, 40, 50, 75, 100] as const;

export const STREAK_MILESTONE_XP: Record<number, number> = {
  1: 30,
  3: 60,
  7: 120,
  14: 200,
  21: 280,
  30: 400,
  40: 500,
  50: 650,
  75: 900,
  100: 1400,
};

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function daysBetweenLocalKeys(fromKey: string, toKey: string): number {
  const a = parseLocalDateKey(fromKey);
  const b = parseLocalDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function createInitialStreakData(): PowerStreakData {
  return {
    currentStreak: 0,
    bestStreak: 0,
    activeDates: [],
    lastActiveDate: null,
    claimedMilestones: [],
  };
}

/**
 * Computes current live consecutive streak relative to today (returns 0 if user missed yesterday).
 */
export function getEffectiveCurrentStreak(
  streak: PowerStreakData,
  todayKey: string = toLocalDateKey()
): number {
  if (!streak.lastActiveDate || streak.currentStreak <= 0) return 0;
  const gap = daysBetweenLocalKeys(streak.lastActiveDate, todayKey);
  if (gap === 0 || gap === 1) return streak.currentStreak;
  return 0;
}

export interface StreakRecordOutcome {
  next: PowerStreakData;
  countedToday: boolean;
  newlyReachedMilestones: Array<{ days: number; bonusXp: number }>;
}

/**
 * Records a completed valid game session on the given local calendar date.
 * Idempotent within the same calendar date (never double-counts or duplicates milestone rewards).
 */
export function recordCompletedValidGameDay(
  current: PowerStreakData,
  dateKey: string = toLocalDateKey()
): StreakRecordOutcome {
  const activeSet = new Set(current.activeDates);
  if (activeSet.has(dateKey)) {
    return {
      next: current,
      countedToday: false,
      newlyReachedMilestones: [],
    };
  }

  activeSet.add(dateKey);
  const sortedDates = Array.from(activeSet).sort();

  let nextCurrentStreak = 1;
  if (current.lastActiveDate) {
    const gap = daysBetweenLocalKeys(current.lastActiveDate, dateKey);
    if (gap === 1) {
      nextCurrentStreak = current.currentStreak + 1;
    } else if (gap === 0) {
      nextCurrentStreak = Math.max(1, current.currentStreak);
    } else {
      // Missed one or more calendar days: reset consecutive streak while preserving bestStreak
      nextCurrentStreak = 1;
    }
  }

  const nextBestStreak = Math.max(current.bestStreak, nextCurrentStreak);
  const claimedSet = new Set(current.claimedMilestones);
  const newlyReachedMilestones: Array<{ days: number; bonusXp: number }> = [];

  for (const milestone of STREAK_MILESTONES) {
    if (nextCurrentStreak >= milestone && !claimedSet.has(milestone)) {
      claimedSet.add(milestone);
      newlyReachedMilestones.push({
        days: milestone,
        bonusXp: STREAK_MILESTONE_XP[milestone] ?? 100,
      });
    }
  }

  return {
    next: {
      currentStreak: nextCurrentStreak,
      bestStreak: nextBestStreak,
      activeDates: sortedDates,
      lastActiveDate: dateKey,
      claimedMilestones: Array.from(claimedSet).sort((a, b) => a - b),
    },
    countedToday: true,
    newlyReachedMilestones,
  };
}

export interface CalendarDayCell {
  dateKey: string | null;
  dayNumber: number | null;
  isActive: boolean;
  isToday: boolean;
}

export function buildStreakMonthGrid(
  year: number,
  monthIndex: number,
  activeDates: string[],
  todayKey: string = toLocalDateKey()
): CalendarDayCell[] {
  const activeSet = new Set(activeDates);
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push({ dateKey: null, dayNumber: null, isActive: false, isToday: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({
      dateKey: key,
      dayNumber: d,
      isActive: activeSet.has(key),
      isToday: key === todayKey,
    });
  }
  return cells;
}
