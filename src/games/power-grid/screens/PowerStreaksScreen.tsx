import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import type { PowerStreakData } from '../types';
import {
  buildStreakMonthGrid,
  getEffectiveCurrentStreak,
  STREAK_MILESTONE_XP,
  STREAK_MILESTONES,
  toLocalDateKey,
} from '../engine/streaks';

interface PowerStreaksScreenProps {
  streaks: PowerStreakData;
  onBack: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const PowerStreaksScreen: React.FC<PowerStreaksScreenProps> = ({ streaks, onBack }) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const todayKey = toLocalDateKey();
  const liveStreak = getEffectiveCurrentStreak(streaks, todayKey);
  const playedToday = streaks.activeDates.includes(todayKey);

  const monthCells = useMemo(
    () => buildStreakMonthGrid(viewYear, viewMonth, streaks.activeDates, todayKey),
    [viewYear, viewMonth, streaks.activeDates, todayKey]
  );

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div className="min-h-[100dvh] max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-14">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>POWER GRID Home</span>
        </button>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {playedToday ? 'Active today' : 'Complete a valid game today to extend streak'}
        </div>
      </div>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
          Daily Streak
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Days count strictly after completing a valid POWER GRID session (at least 3 valid moves and 1 merge). Missing a day resets your current streak while preserving your all-time record.
        </p>
      </div>

      {/* Key Streak Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-4 sm:p-5">
          <div className="inline-flex items-center gap-1.5 text-xs text-orange-600 dark:text-orange-400 font-semibold">
            <Flame className="w-4 h-4" />
            <span>Current Streak</span>
          </div>
          <div className="font-mono-num text-3xl font-extrabold text-slate-950 dark:text-white mt-2">
            {liveStreak}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {liveStreak === 1 ? 'day' : 'days'} in a row
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-4 sm:p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Best Streak</div>
          <div className="font-mono-num text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {streaks.bestStreak}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">all-time record</div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-4 sm:p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Active Days</div>
          <div className="font-mono-num text-3xl font-extrabold text-slate-950 dark:text-white mt-2">
            {streaks.activeDates.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">calendar days</div>
        </div>
      </div>

      {/* Calendar & Milestones Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
              <Calendar className="w-4 h-4 text-orange-500" />
              <span>{monthLabel}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="p-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell, idx) => {
              if (!cell.dayNumber) {
                return <div key={`empty_${idx}`} className="aspect-square" />;
              }
              return (
                <div
                  key={cell.dateKey}
                  className={`aspect-square rounded-xl flex items-center justify-center font-mono-num text-xs font-bold transition-colors ${
                    cell.isActive
                      ? 'bg-orange-500 text-slate-950 shadow-sm'
                      : cell.isToday
                        ? 'bg-slate-200 dark:bg-white/10 text-slate-950 dark:text-white ring-2 ring-amber-500'
                        : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {cell.dayNumber}
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
            Streak Milestones
          </h2>
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {STREAK_MILESTONES.map((days) => {
              const reached = streaks.bestStreak >= days || streaks.claimedMilestones.includes(days);
              const xp = STREAK_MILESTONE_XP[days] ?? 100;
              return (
                <div
                  key={days}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
                    reached
                      ? 'bg-orange-500/10 border-orange-500/35'
                      : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {reached ? (
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0" />
                    ) : (
                      <Flame className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                      {days} {days === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-amber-600 dark:text-amber-400">
                    +{xp} XP
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
