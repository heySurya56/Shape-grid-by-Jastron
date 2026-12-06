import type { StreakData } from '../types';

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getPreviousDateKey(key: string): string {
  const dt = parseLocalDateKey(key);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function createInitialStreakData(): StreakData {
  return {
    currentStreak: 0,
    bestStreak: 0,
    activeDates: [],
    lastActiveDate: null,
    claimedMilestones: [],
  };
}

/**
 * Recomputes effective current streak relative to today's local date
 * (keeps current streak alive if played today or yesterday; resets to 0 if missed a full day).
 */
export function evaluateCurrentStreak(data: StreakData, now: Date = new Date()): StreakData {
  const today = getLocalDateKey(now);
  const yesterday = getPreviousDateKey(today);
  const dateSet = new Set(data.activeDates);

  let effectiveCurrent = 0;
  let cursor = dateSet.has(today) ? today : dateSet.has(yesterday) ? yesterday : null;

  while (cursor && dateSet.has(cursor)) {
    effectiveCurrent += 1;
    cursor = getPreviousDateKey(cursor);
  }

  return {
    ...data,
    currentStreak: effectiveCurrent,
    bestStreak: Math.max(data.bestStreak, effectiveCurrent),
  };
}

/**
 * Records a valid daily gameplay session for today's local calendar date.
 * Strictly counts only ONE active day per calendar day and prevents duplicate daily rewards.
 */
export function recordDailyActivity(
  current: StreakData,
  now: Date = new Date()
): {
  updated: StreakData;
  countedNewDay: boolean;
  newlyReachedMilestones: number[];
} {
  const today = getLocalDateKey(now);
  const evaluated = evaluateCurrentStreak(current, now);

  if (evaluated.activeDates.includes(today)) {
    return {
      updated: evaluated,
      countedNewDay: false,
      newlyReachedMilestones: [],
    };
  }

  const nextDates = [...evaluated.activeDates, today].sort();
  const recomputed = evaluateCurrentStreak(
    {
      ...evaluated,
      activeDates: nextDates,
      lastActiveDate: today,
    },
    now
  );

  const newlyReachedMilestones: number[] = [];
  const claimed = new Set(recomputed.claimedMilestones);
  for (const milestone of STREAK_MILESTONES) {
    if (recomputed.currentStreak >= milestone && !claimed.has(milestone)) {
      claimed.add(milestone);
      newlyReachedMilestones.push(milestone);
    }
  }

  return {
    updated: {
      ...recomputed,
      claimedMilestones: Array.from(claimed).sort((a, b) => a - b),
    },
    countedNewDay: true,
    newlyReachedMilestones,
  };
}

export function getNextStreakMilestone(currentStreak: number): {
  target: number;
  remaining: number;
  progressPct: number;
} {
  const next = STREAK_MILESTONES.find((m) => m > currentStreak) ?? currentStreak + 30;
  const prev = [...STREAK_MILESTONES].reverse().find((m) => m <= currentStreak) ?? 0;
  const span = Math.max(1, next - prev);
  const pct = Math.min(100, Math.round(((currentStreak - prev) / span) * 100));
  return {
    target: next,
    remaining: Math.max(0, next - currentStreak),
    progressPct: pct,
  };
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isActive: boolean;
  isFuture: boolean;
}

export function buildMonthCalendar(
  year: number,
  monthIndex: number,
  activeDates: string[],
  now: Date = new Date()
): CalendarCell[] {
  const activeSet = new Set(activeDates);
  const todayKey = getLocalDateKey(now);
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0=Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: CalendarCell[] = [];
  // Leading padding from previous month
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  for (let i = startWeekday - 1; i >= 0; i--) {
    const dt = new Date(year, monthIndex - 1, prevMonthDays - i);
    const key = getLocalDateKey(dt);
    cells.push({
      dateKey: key,
      dayNumber: dt.getDate(),
      inCurrentMonth: false,
      isToday: key === todayKey,
      isActive: activeSet.has(key),
      isFuture: key > todayKey,
    });
  }

  // Current month
  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(year, monthIndex, day);
    const key = getLocalDateKey(dt);
    cells.push({
      dateKey: key,
      dayNumber: day,
      inCurrentMonth: true,
      isToday: key === todayKey,
      isActive: activeSet.has(key),
      isFuture: key > todayKey,
    });
  }

  // Trailing cells to fill 6-row or 5-row week grid
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let day = 1; day <= needed; day++) {
      const dt = new Date(year, monthIndex + 1, day);
      const key = getLocalDateKey(dt);
      cells.push({
        dateKey: key,
        dayNumber: day,
        inCurrentMonth: false,
        isToday: key === todayKey,
        isActive: activeSet.has(key),
        isFuture: key > todayKey,
      });
    }
  }

  return cells;
}
