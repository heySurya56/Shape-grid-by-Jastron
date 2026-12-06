import React, { useMemo, useState } from 'react';
import type { BadgeProgressState, ShapeGridSettings, StreakData } from '../types';
import {
  buildMonthCalendar,
  getLocalDateKey,
  getNextStreakMilestone,
  STREAK_MILESTONES,
} from '../engine/streaks';
import { BADGE_DEFINITIONS } from '../engine/badges';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { StudioSubHeader } from '../../../shared/ui/StudioComponents';
import { studioTokens } from '../../../shared/ui/tokens';
import { Calendar, Check, ChevronLeft, ChevronRight, Flame, Trophy } from 'lucide-react';

interface StreaksScreenProps {
  settings: ShapeGridSettings;
  streaks: StreakData;
  badges: BadgeProgressState;
  onBack: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const StreaksScreen: React.FC<StreaksScreenProps> = ({
  settings,
  streaks,
  badges,
  onBack,
}) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const todayKey = getLocalDateKey(now);
  const completedToday = streaks.activeDates.includes(todayKey);
  const nextMilestone = getNextStreakMilestone(streaks.currentStreak);

  const calendarCells = useMemo(
    () => buildMonthCalendar(viewYear, viewMonth, streaks.activeDates, now),
    [viewYear, viewMonth, streaks.activeDates]
  );

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  const streakBadges = BADGE_DEFINITIONS.filter((b) => b.category === 'daily-streak');
  const unlockedSet = new Set(badges.unlockedIds);

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-6 studio-safe-y studio-screen-enter space-y-6 pb-14">
      <StudioSubHeader
        backLabel="SHAPE GRID Home"
        onBack={onBack}
        rightContent="Local Calendar · Daily Chain"
      />

      <div>
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
          <Flame className="w-4 h-4" />
          <span>SHAPE GRID Daily Ritual</span>
        </div>
        <h1 className={`mt-1 ${studioTokens.pageTitle}`}>Daily Streaks</h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {completedToday
            ? 'Today is locked in. Come back tomorrow to extend your consecutive chain.'
            : 'Complete at least 3 moves or a merge in any mode today to count your daily session.'}
        </p>
      </div>

      {/* Top 3 Streak Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className={`p-5 ${studioTokens.cardCompact}`}>
          <div className={studioTokens.metricLabel}>Current Streak</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono-num text-slate-950 dark:text-white">
              {streaks.currentStreak}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {streaks.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div
            className={`mt-2 text-xs font-semibold ${
              completedToday
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {completedToday ? 'Today completed' : 'Pending today'}
          </div>
        </div>

        <div className={`p-5 ${studioTokens.cardCompact}`}>
          <div className={studioTokens.metricLabel}>Best-Ever Streak</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono-num text-slate-950 dark:text-white">
              {streaks.bestStreak}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">days</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {streaks.activeDates.length} total active days
          </div>
        </div>

        <div className={`p-5 ${studioTokens.cardCompact}`}>
          <div className={studioTokens.metricLabel}>Next Milestone</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
              {nextMilestone.target} Days
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
              {nextMilestone.remaining} to go
            </span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-orange-500 transition-all"
              style={{ width: `${nextMilestone.progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Calendar & Milestones Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Local Daily Calendar */}
        <section className={`lg:col-span-7 p-6 ${studioTokens.card}`}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-orange-500" />
              <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                {monthTitle}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className={studioTokens.hudIconBtn}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className={studioTokens.hudIconBtn}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-[11px] font-semibold text-slate-400 dark:text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => (
              <div
                key={cell.dateKey}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-mono-num relative ${
                  !cell.inCurrentMonth
                    ? 'opacity-30 text-slate-400'
                    : cell.isActive
                      ? 'bg-orange-500 text-white font-bold shadow-sm'
                      : cell.isToday
                        ? 'bg-slate-900/5 dark:bg-white/10 ring-1 ring-indigo-500 text-slate-950 dark:text-white font-bold'
                        : 'bg-slate-100/80 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400'
                }`}
              >
                <span>{cell.dayNumber}</span>
                {cell.isActive && <Check className="w-2.5 h-2.5 mt-0.5" />}
              </div>
            ))}
          </div>
        </section>

        {/* Milestones & Streak Badges */}
        <section className="lg:col-span-5 space-y-5">
          <div className={`p-5 ${studioTokens.card}`}>
            <div className="flex items-center gap-2 mb-3.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className={studioTokens.sectionTitle}>Streak Milestones</h2>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {STREAK_MILESTONES.map((days) => {
                const reached =
                  streaks.bestStreak >= days || streaks.claimedMilestones.includes(days);
                return (
                  <div
                    key={days}
                    className={`p-3 rounded-xl text-center border ${
                      reached
                        ? 'bg-orange-500/12 border-orange-500/40 text-orange-700 dark:text-orange-300'
                        : 'bg-slate-100/70 dark:bg-white/[0.04] border-transparent text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <div className="text-base font-extrabold font-mono-num">{days}d</div>
                    <div className="text-[11px] mt-0.5">{reached ? 'Claimed' : 'Locked'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={`p-5 ${studioTokens.card}`}>
            <h2 className={`${studioTokens.sectionTitle} mb-3`}>Streak Badges</h2>
            <div className="space-y-2">
              {streakBadges.slice(0, 6).map((b) => {
                const earned = unlockedSet.has(b.id);
                return (
                  <div
                    key={b.id}
                    className={`flex items-center gap-3 p-2.5 rounded-xl ${
                      earned ? 'bg-slate-100 dark:bg-white/[0.06]' : 'opacity-55'
                    }`}
                  >
                    <div className="w-9 h-9 shrink-0">
                      <ShapeGlyph
                        level={b.shapeLevelEmblem}
                        style={settings.defaultProgressionStyle}
                        scaleInsideCell={false}
                        animated={false}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                        {b.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {b.description}
                      </div>
                    </div>
                    {earned && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
