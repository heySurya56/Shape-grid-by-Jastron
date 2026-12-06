import React, { useMemo, useState } from 'react';
import type {
  BadgeCategory,
  BadgeDefinition,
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
import { StudioModal, StudioSubHeader } from '../../../shared/ui/StudioComponents';
import { getPrimaryBtnClass, studioTokens } from '../../../shared/ui/tokens';
import { CheckCircle2, Clock, Layers, Lock, Sparkles } from 'lucide-react';

interface BadgesScreenProps {
  settings: ShapeGridSettings;
  badges: BadgeProgressState;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  streaks: StreakData;
  onBack: () => void;
}

const CATEGORIES: Array<{ id: BadgeCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All (50)' },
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
  const [statusFilter, setStatusFilter] = useState<'all' | 'revealed' | 'earned'>('all');
  const [selectedBadge, setSelectedBadge] = useState<BadgeDefinition | null>(null);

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
    const list = BADGE_DEFINITIONS.filter((b) => {
      if (filter !== 'all' && b.category !== filter) return false;
      const isEarned = unlockedSet.has(b.id);
      const isRevealed = revealedSet.has(b.id) || isEarned;
      if (statusFilter === 'earned') return isEarned;
      if (statusFilter === 'revealed') return isRevealed;
      return true;
    });

    return [...list].sort((a, b) => {
      const aUn = unlockedSet.has(a.id) ? 2 : revealedSet.has(a.id) ? 1 : 0;
      const bUn = unlockedSet.has(b.id) ? 2 : revealedSet.has(b.id) ? 1 : 0;
      return bUn - aUn;
    });
  }, [filter, statusFilter, unlockedSet, revealedSet]);

  const revealedCount = badges.revealedIds.length;
  const unlockedCount = badges.unlockedIds.length;
  const hiddenCount = Math.max(0, BADGE_DEFINITIONS.length - revealedCount);

  const selectedBadgeDetails = useMemo(() => {
    if (!selectedBadge) return null;
    const isUnlocked = unlockedSet.has(selectedBadge.id);
    const currentVal = getBadgeProgressValue(selectedBadge.id, evalCtx);
    const clampedVal = Math.min(selectedBadge.targetValue, currentVal);
    const pct = isUnlocked
      ? 100
      : Math.min(99, Math.round((clampedVal / Math.max(1, selectedBadge.targetValue)) * 100));
    return {
      badge: selectedBadge,
      isUnlocked,
      rarity: BADGE_RARITY_META[selectedBadge.rarity],
      clampedVal,
      pct,
      earnedDate: formatEarnedDate(badges.unlockedAt[selectedBadge.id]),
    };
  }, [selectedBadge, unlockedSet, evalCtx, badges.unlockedAt]);

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-6 studio-safe-y studio-screen-enter space-y-6 pb-14">
      <StudioSubHeader
        backLabel="SHAPE GRID Home"
        onBack={onBack}
        rightContent={
          <span className="font-mono-num font-semibold text-indigo-600 dark:text-indigo-400">
            {unlockedCount} / 50 Earned
          </span>
        }
      />

      {/* Unified Header & Progressive Discovery Meter (matches POWER GRID) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className={`md:col-span-7 ${studioTokens.card} p-5 space-y-3`}>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            50 SHAPE GRID Badges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Earn achievements across five geometric disciplines to progressively reveal all 50
            emblems. Tap any revealed badge to inspect details.
          </p>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
              style={{ width: `${Math.round((unlockedCount / 50) * 100)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Earned{' '}
              <strong className="font-mono-num text-slate-950 dark:text-white">
                {unlockedCount}
              </strong>
            </span>
            <span>·</span>
            <span>
              Discovered{' '}
              <strong className="font-mono-num text-slate-950 dark:text-white">
                {revealedCount}
              </strong>
            </span>
            <span>·</span>
            <span>
              Hidden Mystery{' '}
              <strong className="font-mono-num text-slate-950 dark:text-white">
                {hiddenCount}
              </strong>
            </span>
          </div>
        </div>

        <div className={`md:col-span-5 ${studioTokens.card} p-5 flex flex-col justify-between gap-3`}>
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/15 text-indigo-500 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Progressive Discovery · {Math.round((revealedCount / 50) * 100)}% Revealed
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {hiddenCount === 0
                  ? 'All 50 SHAPE GRID emblems have been revealed in your collection.'
                  : 'Unlock earlier geometric milestones to unveil hidden high-tier emblems tailored to your progression.'}
              </p>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Hidden emblems can still be earned immediately if you hit their goal!
          </div>
        </div>
      </div>

      {/* Recently Earned Badges */}
      {recentlyEarned.length > 0 && (
        <section>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            <span>Recently Earned</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentlyEarned.map(({ badge, earnedAt }) => {
              const rarity = BADGE_RARITY_META[badge.rarity];
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => setSelectedBadge(badge)}
                  className={`text-left p-3.5 ${studioTokens.cardCompact} ${rarity.borderClass} hover:border-indigo-500/60 flex items-center gap-3 transition-colors cursor-pointer`}
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center p-1.5 shrink-0">
                    <ShapeGlyph
                      level={badge.shapeLevelEmblem}
                      style={settings.defaultProgressionStyle}
                      scaleInsideCell={false}
                      animated={false}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
                      {badge.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      <span className={rarity.textClass}>{rarity.label}</span> ·{' '}
                      {formatEarnedDate(earnedAt)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Personalized Next Suggestions */}
      {suggestions.length > 0 && (
        <section>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Suggested Next for Your Playstyle</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {suggestions.map(({ badge, progressPct, reason }) => {
              const rarity = BADGE_RARITY_META[badge.rarity];
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => setSelectedBadge(badge)}
                  className={`text-left p-4 ${studioTokens.cardCompact} border-indigo-300/70 dark:border-indigo-500/30 hover:border-indigo-500/70 flex items-center gap-3.5 transition-colors cursor-pointer`}
                >
                  <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center p-2 shrink-0">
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
                    <div className="text-sm font-bold text-slate-950 dark:text-white truncate">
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
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Unified Category & Status Filters (matches POWER GRID) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? cat.id === 'all'
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-indigo-600 text-white'
                    : 'bg-slate-200/70 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.11]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className={`${studioTokens.segmentedTrackCompact} text-xs`}>
          {(['all', 'revealed', 'earned'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setStatusFilter(m)}
              className={`px-3 py-1 rounded-lg font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === m
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* 50-Badge Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredBadges.map((badge) => {
          const isUnlocked = unlockedSet.has(badge.id);
          const isRevealed = revealedSet.has(badge.id) || isUnlocked;
          const rarity = BADGE_RARITY_META[badge.rarity];

          if (!isRevealed) {
            return (
              <div
                key={badge.id}
                className="rounded-2xl bg-slate-100/80 dark:bg-[#0F141F] border border-dashed border-slate-300 dark:border-white/10 p-4 flex items-center gap-3.5"
              >
                <div className="w-12 h-12 rounded-xl bg-slate-200/70 dark:bg-white/[0.05] flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-600">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3" />
                    <span>Undiscovered · {rarity.label}</span>
                  </div>
                  <div className="font-display text-sm font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                    Mystery Emblem
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Earn more badges to reveal this {BADGE_CATEGORY_LABELS[badge.category]}{' '}
                    challenge.
                  </p>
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
            <button
              key={badge.id}
              type="button"
              onClick={() => setSelectedBadge(badge)}
              className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                isUnlocked
                  ? `bg-white dark:bg-[#111723] ${rarity.borderClass} shadow-sm hover:border-indigo-500/60`
                  : 'bg-white/80 dark:bg-[#111723]/80 border-slate-200 dark:border-white/[0.08] hover:border-indigo-500/50'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center p-2 shrink-0 ${
                    isUnlocked
                      ? 'bg-indigo-500/10'
                      : 'bg-slate-100 dark:bg-white/[0.06] opacity-65 grayscale'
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
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className={rarity.textClass}>{rarity.label}</span>
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {BADGE_CATEGORY_LABELS[badge.category]}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white mt-0.5 leading-snug">
                    {badge.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {badge.description}
                  </p>
                </div>
              </div>

              {isUnlocked ? (
                <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Unlocked
                  </span>
                  {earnedDate && (
                    <span className="text-slate-500 dark:text-slate-400">{earnedDate}</span>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Progress</span>
                    <span className="font-mono-num font-semibold">
                      {clampedVal.toLocaleString()} / {badge.targetValue.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Unified Badge Detail Dialog */}
      <StudioModal
        open={Boolean(selectedBadgeDetails)}
        onClose={() => setSelectedBadge(null)}
        ariaLabel={selectedBadgeDetails ? selectedBadgeDetails.badge.name : 'Badge Details'}
        reducedMotion={settings.reducedMotion}
      >
        {selectedBadgeDetails && (
          <div className="p-6 text-center space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {selectedBadgeDetails.rarity.label} ·{' '}
              {BADGE_CATEGORY_LABELS[selectedBadgeDetails.badge.category]}
            </div>

            <div
              className={`mx-auto w-24 h-24 rounded-3xl flex items-center justify-center p-4 ${
                selectedBadgeDetails.isUnlocked
                  ? 'bg-indigo-500/10'
                  : 'bg-slate-100 dark:bg-white/[0.06] grayscale opacity-75'
              }`}
            >
              <ShapeGlyph
                level={selectedBadgeDetails.badge.shapeLevelEmblem}
                style={settings.defaultProgressionStyle}
                scaleInsideCell={false}
                animated={selectedBadgeDetails.isUnlocked && !settings.reducedMotion}
              />
            </div>

            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                {selectedBadgeDetails.badge.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {selectedBadgeDetails.badge.description}
              </p>
            </div>

            <div className={`p-3.5 ${studioTokens.inset} space-y-2 text-left`}>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                {selectedBadgeDetails.isUnlocked ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Unlocked
                    {selectedBadgeDetails.earnedDate ? ` · ${selectedBadgeDetails.earnedDate}` : ''}
                  </span>
                ) : (
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {selectedBadgeDetails.clampedVal.toLocaleString()} /{' '}
                    {selectedBadgeDetails.badge.targetValue.toLocaleString()} (
                    {selectedBadgeDetails.pct}%)
                  </span>
                )}
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    selectedBadgeDetails.isUnlocked ? 'bg-emerald-500' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${selectedBadgeDetails.pct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              className={`w-full py-3 ${getPrimaryBtnClass('shape')}`}
            >
              Close
            </button>
          </div>
        )}
      </StudioModal>
    </div>
  );
};
