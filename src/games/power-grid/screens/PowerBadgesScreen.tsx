import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Lock } from 'lucide-react';
import type {
  PowerBadgeCategory,
  PowerBadgeDefinition,
  PowerBadgeState,
  PowerPlayerProgress,
  PowerStats,
  PowerStreakData,
} from '../types';
import {
  BADGE_CATEGORY_META,
  BADGE_CATEGORY_ORDER,
  BADGE_RARITY_META,
  POWER_BADGES,
} from '../engine/badges';
import { BadgeEmblem } from '../components/BadgeEmblem';
import { StudioModal, StudioSubHeader } from '../../../shared/ui/StudioComponents';
import { getPrimaryBtnClass, studioTokens } from '../../../shared/ui/tokens';

interface PowerBadgesScreenProps {
  badgeState: PowerBadgeState;
  stats: PowerStats;
  streak: PowerStreakData;
  progress: PowerPlayerProgress;
  onBack: () => void;
}

export const PowerBadgesScreen: React.FC<PowerBadgesScreenProps> = ({
  badgeState,
  stats,
  streak,
  progress,
  onBack,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | PowerBadgeCategory>('all');
  const [filterMode, setFilterMode] = useState<'all' | 'earned' | 'revealed'>('all');
  const [selectedBadge, setSelectedBadge] = useState<PowerBadgeDefinition | null>(null);

  const unlockedSet = useMemo(() => new Set(badgeState.unlockedIds), [badgeState.unlockedIds]);
  const revealedSet = useMemo(() => new Set(badgeState.revealedIds), [badgeState.revealedIds]);

  const earnedCount = badgeState.unlockedIds.length;
  const revealedCount = badgeState.revealedIds.length;
  const hiddenCount = Math.max(0, POWER_BADGES.length - revealedCount);
  const nextBatchThreshold = Math.min(40, (Math.floor(earnedCount / 10) + 1) * 10);
  const untilNextBatch = Math.max(0, nextBatchThreshold - earnedCount);

  const evalCtx = useMemo(
    () => ({
      stats,
      streak,
      progress,
      unlockedIds: unlockedSet,
    }),
    [stats, streak, progress, unlockedSet]
  );

  const filteredBadges = useMemo(() => {
    return POWER_BADGES.filter((b) => {
      if (selectedCategory !== 'all' && b.category !== selectedCategory) return false;
      const isEarned = unlockedSet.has(b.id);
      const isRevealed = revealedSet.has(b.id) || isEarned;
      if (filterMode === 'earned') return isEarned;
      if (filterMode === 'revealed') return isRevealed;
      return true;
    });
  }, [selectedCategory, filterMode, unlockedSet, revealedSet]);

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-6 studio-safe-y studio-screen-enter space-y-6 pb-14">
      <StudioSubHeader
        backLabel="POWER GRID Home"
        onBack={onBack}
        rightContent={
          <span className="font-mono-num font-semibold text-amber-600 dark:text-amber-400">
            {earnedCount} / {POWER_BADGES.length} Earned
          </span>
        }
      />

      {/* Header & Progressive Discovery Meter */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        <div className="md:col-span-7 rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            50 POWER GRID Badges
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Six rarity tiers — Bronze, Silver, Gold, Platinum, Diamond, and Legendary. Each unlocked badge awards permanent Player Level XP.
          </p>
          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300"
              style={{ width: `${Math.round((earnedCount / POWER_BADGES.length) * 100)}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Earned <strong className="font-mono-num text-slate-950 dark:text-white">{earnedCount}</strong>
            </span>
            <span>·</span>
            <span>
              Discovered <strong className="font-mono-num text-slate-950 dark:text-white">{revealedCount}</strong>
            </span>
            <span>·</span>
            <span>
              Hidden Mystery <strong className="font-mono-num text-slate-950 dark:text-white">{hiddenCount}</strong>
            </span>
          </div>
        </div>

        <div className="md:col-span-5 rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/15 text-amber-500 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Progressive Discovery · Tier {badgeState.batchesUnlocked}/5
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {hiddenCount === 0
                  ? 'All 50 POWER GRID badges are revealed in your collection.'
                  : `Earn ${untilNextBatch} more ${untilNextBatch === 1 ? 'badge' : 'badges'} to reveal the next batch of 10 curated badges matched to your play style.`}
              </p>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Hidden badges can still be unlocked early if you hit their goal!
          </div>
        </div>
      </div>

      {/* Category & Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                : 'bg-slate-200/70 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300'
            }`}
          >
            All (50)
          </button>
          {BADGE_CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-200/70 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300'
              }`}
            >
              {BADGE_CATEGORY_META[cat].label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-white/[0.06] p-1 text-xs">
          {(['all', 'revealed', 'earned'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setFilterMode(m)}
              className={`px-3 py-1 rounded-lg font-semibold capitalize cursor-pointer ${
                filterMode === m
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Badge Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredBadges.map((badge) => {
          const isEarned = unlockedSet.has(badge.id);
          const isRevealed = revealedSet.has(badge.id) || isEarned;
          const rarity = BADGE_RARITY_META[badge.rarity];
          const prog = badge.getProgress(evalCtx);
          const pct = prog.target > 0 ? Math.min(100, Math.round((prog.current / prog.target) * 100)) : 0;
          const earnedDate = badgeState.unlockedAt[badge.id];

          if (!isRevealed) {
            return (
              <div
                key={badge.id}
                className="rounded-2xl bg-slate-100/80 dark:bg-[#0F141F] border border-dashed border-slate-300 dark:border-white/10 p-4 flex items-center gap-3.5"
              >
                <BadgeEmblem rarity={badge.rarity} motif={badge.motif} badgeNumber={badge.number} size={52} hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3" />
                    <span>Undiscovered · #{badge.number}</span>
                  </div>
                  <div className="font-display text-sm font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                    Mystery Badge
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Earn more badges to reveal this {BADGE_CATEGORY_META[badge.category].label} challenge.
                  </p>
                </div>
              </div>
            );
          }

          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => setSelectedBadge(badge)}
              className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                isEarned
                  ? 'bg-white dark:bg-[#111723] border-amber-500/35 shadow-sm hover:border-amber-500/70'
                  : 'bg-white/75 dark:bg-[#111723]/75 border-slate-200 dark:border-white/[0.08] hover:border-amber-500/50'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <BadgeEmblem
                  rarity={badge.rarity}
                  motif={badge.motif}
                  badgeNumber={badge.number}
                  size={56}
                  locked={!isEarned}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span style={{ color: rarity.accent }}>
                      #{badge.number} · {rarity.label}
                    </span>
                    <span className="font-mono-num text-slate-500 dark:text-slate-400">
                      +{badge.rewardXp} XP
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

              {isEarned ? (
                <div className="flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Unlocked
                  </span>
                  {earnedDate && (
                    <span className="text-slate-500 dark:text-slate-400">
                      {new Date(earnedDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{BADGE_CATEGORY_META[badge.category].label}</span>
                    <span className="font-mono-num font-semibold">
                      {prog.current.toLocaleString()} / {prog.target.toLocaleString()}
                      {prog.unit ? ` ${prog.unit}` : ''}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: rarity.accent }}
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
        open={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
        ariaLabel={selectedBadge ? selectedBadge.name : 'Badge Details'}
      >
        {selectedBadge && (() => {
          const isEarned = unlockedSet.has(selectedBadge.id);
          const rarity = BADGE_RARITY_META[selectedBadge.rarity];
          const prog = selectedBadge.getProgress(evalCtx);
          const pct = isEarned
            ? 100
            : prog.target > 0
              ? Math.min(99, Math.round((prog.current / prog.target) * 100))
              : 0;
          const earnedDate = badgeState.unlockedAt[selectedBadge.id];
          return (
            <div className="p-6 text-center space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: rarity.accent }}>
                #{selectedBadge.number} · {rarity.label} · {BADGE_CATEGORY_META[selectedBadge.category].label}
              </div>

              <div className="flex justify-center">
                <BadgeEmblem
                  rarity={selectedBadge.rarity}
                  motif={selectedBadge.motif}
                  badgeNumber={selectedBadge.number}
                  size={92}
                  locked={!isEarned}
                />
              </div>

              <div>
                <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                  {selectedBadge.name}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {selectedBadge.description}
                </p>
              </div>

              <div className={`p-3.5 ${studioTokens.inset} space-y-2 text-left`}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Reward <strong className="font-mono-num text-amber-600 dark:text-amber-400">+{selectedBadge.rewardXp} XP</strong>
                  </span>
                  {isEarned ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Unlocked{earnedDate ? ` · ${new Date(earnedDate).toLocaleDateString()}` : ''}
                    </span>
                  ) : (
                    <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                      {prog.current.toLocaleString()} / {prog.target.toLocaleString()}
                      {prog.unit ? ` ${prog.unit}` : ''}
                    </span>
                  )}
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isEarned ? '#10B981' : rarity.accent,
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBadge(null)}
                className={`w-full py-3 ${getPrimaryBtnClass('power')}`}
              >
                Close
              </button>
            </div>
          );
        })()}
      </StudioModal>
    </div>
  );
};
