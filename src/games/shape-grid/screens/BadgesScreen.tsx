import React, { useMemo, useState } from 'react';
import type {
  BadgeCategory,
  BadgeProgressState,
  PlayerProgress,
  ShapeGridSettings,
  ShapeGridStats,
  StreakData,
} from '../types';
import {
  BADGE_CATEGORY_LABELS,
  BADGE_DEFINITIONS,
  BADGE_RARITY_META,
  getBadgeProgressValue,
  getPersonalizedBadgeSuggestions,
  getRecentlyEarnedBadges,
} from '../engine/badges';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { ArrowLeft, Award, Check, Clock, Lock, Sparkles } from 'lucide-react';

interface BadgesScreenProps {
  settings: ShapeGridSettings;
  badges: BadgeProgressState;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  streaks: StreakData;
  onBack: () => void;
}

const CATEGORIES: Array<{ id: BadgeCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'first-steps', label: 'First Steps' },
  { id: 'shape-master', label: 'Shape Master' },
  { id: 'scoring-champion', label: 'Scoring' },
  { id: 'daily-streak', label: 'Daily Streak' },
  { id: 'legendary-player', label: 'Legendary' },
];

function formatEarnedDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const BadgesScreen: React.FC<BadgesScreenProps> = ({
  settings,
  badges,
  stats,
  progress,
  streaks,
  onBack,
}) => {
  const [filter, setFilter] = useState<BadgeCategory | 'all'>('all');
  const unlockedSet = useMemo(() => new Set(badges.unlockedIds), [badges.unlockedIds]);
  const revealedSet = useMemo(() => new Set(badges.revealedIds), [badges.revealedIds]);

  const evalCtx = useMemo(
    () => ({
      stats,
      progress,
      streaks,
      currentUnlockedCount: badges.unlockedIds.length,
    }),
    [stats, progress, streaks, badges.unlockedIds.length]
  );

  const recentlyEarned = useMemo(() => getRecentlyEarnedBadges(badges, 4), [badges]);

  const suggestions = useMemo(
    () => getPersonalizedBadgeSuggestions(badges, stats, progress, streaks, 3),
    [badges, stats, progress, streaks]
  );

  const filteredBadges = useMemo(() => {
    const list =
      filter === 'all'
        ? BADGE_DEFINITIONS
        : BADGE_DEFINITIONS.filter((b) => b.category === filter);

    return [...list].sort((a, b) => {
      const aUn = unlockedSet.has(a.id) ? 2 : revealedSet.has(a.id) ? 1 : 0;
      const bUn = unlockedSet.has(b.id) ? 2 : revealedSet.has(b.id) ? 1 : 0;
      return bUn - aUn;
    });
  }, [filter, unlockedSet, revealedSet]);

  const revealedCount = badges.revealedIds.length;
  const unlockedCount = badges.unlockedIds.length;

  return (
    <div className="min-h-[100dvh] max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
          {unlockedCount} / 50 Unlocked · {revealedCount} / 50 Revealed
        </div>
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400">
            <Award className="w-4 h-4" />
            <span>SHAPE GRID Achievements</span>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
            Badge Collection
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Earn achievements across five disciplines to progressively unveil all 50 emblems.
          </p>
        </div>

        <div className="w-full sm:w-56">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-500 dark:text-slate-400">Collection Completion</span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
              {Math.round((unlockedCount / 50) * 100)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-300"
              style={{ width: `${(unlockedCount / 50) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Recently Earned Badges */}
      {recentlyEarned.length > 0 && (
        <section className="mt-7">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>Recently Earned</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentlyEarned.map(({ badge, earnedAt }) => {
              const rarity = BADGE_RARITY_META[badge.rarity];
              return (
                <div
                  key={badge.id}
                  className={`p-3.5 rounded-2xl bg-white dark:bg-slate-900 border ${rarity.borderClass} flex items-center gap-3`}
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center p-1.5 shrink-0">
                    <ShapeGlyph
                      level={badge.shapeLevelEmblem}
                      style={settings.defaultProgressionStyle}
                      scaleInsideCell={false}
                      animated={false}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-950 dark:text-white truncate">
                      {badge.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className={rarity.textClass}>{rarity.label}</span> · {formatEarnedDate(earnedAt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Personalized Next Suggestions */}
      {suggestions.length > 0 && (
        <section className="mt-7">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Suggested Next for Your Playstyle</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {suggestions.map(({ badge, progressPct, reason }) => {
              const rarity = BADGE_RARITY_META[badge.rarity];
              return (
                <div
                  key={badge.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-2 shrink-0">
                    <ShapeGlyph
                      level={badge.shapeLevelEmblem}
                      style={settings.defaultProgressionStyle}
                      scaleInsideCell={false}
                      animated={false}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 truncate">
                      {reason} · <span className={rarity.textClass}>{rarity.label}</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-950 dark:text-white truncate">
                      {badge.name}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        {progressPct}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Category Filter Bar */}
      <div className="mt-7 flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                  : 'bg-slate-900/[0.04] dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* 50-Badge Grid */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pb-8">
        {filteredBadges.map((badge) => {
          const isUnlocked = unlockedSet.has(badge.id);
          const isRevealed = revealedSet.has(badge.id) || isUnlocked;
          const rarity = BADGE_RARITY_META[badge.rarity];

          if (!isRevealed) {
            return (
              <div
                key={badge.id}
                className="p-4 rounded-2xl bg-slate-900/[0.025] dark:bg-white/[0.025] border border-dashed border-slate-300 dark:border-slate-800 flex items-center gap-3.5 opacity-70"
              >
                <div className="w-12 h-12 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-600">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-400 dark:text-slate-500">
                    {BADGE_CATEGORY_LABELS[badge.category]} · {rarity.label}
                  </div>
                  <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    Hidden Emblem
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">
                    Unlock earlier achievements to reveal.
                  </div>
                </div>
              </div>
            );
          }

          const currentVal = getBadgeProgressValue(badge.id, evalCtx);
          const clampedVal = Math.min(badge.targetValue, currentVal);
          const pct = isUnlocked
            ? 100
            : Math.min(99, Math.round((clampedVal / Math.max(1, badge.targetValue)) * 100));
          const earnedDate = formatEarnedDate(badges.unlockedAt[badge.id]);

          return (
            <div
              key={badge.id}
              className={`p-4 rounded-2xl border flex items-start gap-3.5 transition-colors ${
                isUnlocked
                  ? `bg-white dark:bg-slate-900 ${rarity.borderClass}`
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center p-2 shrink-0 ${
                  isUnlocked
                    ? 'bg-amber-500/10'
                    : 'bg-slate-100 dark:bg-slate-800 opacity-65 grayscale'
                }`}
              >
                <ShapeGlyph
                  level={badge.shapeLevelEmblem}
                  style={settings.defaultProgressionStyle}
                  scaleInsideCell={false}
                  animated={isUnlocked && !settings.reducedMotion}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${rarity.textClass}`}>{rarity.label}</span> ·{' '}
                    {BADGE_CATEGORY_LABELS[badge.category]}
                  </span>
                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Check className="w-3 h-3" />
                      Earned
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono-num text-slate-400 shrink-0">
                      {clampedVal.toLocaleString()}/{badge.targetValue.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-slate-950 dark:text-white mt-0.5">
                  {badge.name}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {badge.description}
                </p>
                {isUnlocked && earnedDate ? (
                  <div className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                    Earned {earnedDate}
                  </div>
                ) : (
                  <div className="mt-2.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
