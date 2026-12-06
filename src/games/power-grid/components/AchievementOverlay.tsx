import React from 'react';
import { Flame, Layers, Sparkles, TrendingUp } from 'lucide-react';
import type { PowerCelebrationItem } from '../types';
import { BADGE_RARITY_META, POWER_BADGES } from '../engine/badges';
import { BadgeEmblem } from './BadgeEmblem';

interface AchievementOverlayProps {
  queue: PowerCelebrationItem[];
  onContinue: () => void;
}

/**
 * Queued Celebration Overlay for POWER GRID.
 * - Pauses gameplay input cleanly until the user taps `Continue Playing`.
 * - Renders compact focused modal for Bronze/Silver minor unlocks, and
 *   rich milestone celebration for Gold/Platinum/Diamond/Legendary badges,
 *   Collection Batch Unlocks, Level Ups, and Streak Milestones.
 */
export const AchievementOverlay: React.FC<AchievementOverlayProps> = ({ queue, onContinue }) => {
  if (queue.length === 0) return null;
  const item = queue[0];
  const remainingCount = queue.length - 1;

  if (item.kind === 'badge') {
    const { badge, totalEarned } = item;
    const rarityMeta = BADGE_RARITY_META[badge.rarity];
    const isMajor = badge.isMajor;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Achievement unlocked: ${badge.name}`}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      >
        <div
          className={`w-full ${isMajor ? 'max-w-md' : 'max-w-sm'} rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden sg-anim-spawn`}
        >
          {/* Top accent header */}
          <div
            className="px-6 pt-6 pb-5 text-center relative"
            style={{
              background: isMajor
                ? `radial-gradient(circle at 50% 0%, ${rarityMeta.accent}33 0%, transparent 72%)`
                : `linear-gradient(180deg, ${rarityMeta.accent}18 0%, transparent 100%)`,
            }}
          >
            <div className="flex items-center justify-center gap-2 text-xs font-semibold tracking-wide uppercase" style={{ color: rarityMeta.accent }}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isMajor ? 'Major Milestone Unlocked' : 'Badge Unlocked'}</span>
              <span>·</span>
              <span>{rarityMeta.label}</span>
            </div>

            <div className="mt-4 flex justify-center">
              <BadgeEmblem
                rarity={badge.rarity}
                motif={badge.motif}
                badgeNumber={badge.number}
                size={isMajor ? 92 : 72}
              />
            </div>

            <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white mt-4">
              {badge.name}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              {badge.description}
            </p>
          </div>

          {/* Reward & counter row */}
          <div className="px-6 pb-6 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">XP Reward</div>
                <div className="font-mono-num text-base font-bold text-amber-600 dark:text-amber-400">
                  +{badge.rewardXp} XP
                </div>
              </div>
              <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Collection</div>
                <div className="font-mono-num text-base font-bold text-slate-900 dark:text-white">
                  {totalEarned} / {POWER_BADGES.length}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onContinue}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-semibold text-sm transition-all cursor-pointer"
            >
              {remainingCount > 0 ? `Next Reward (${remainingCount} more)` : 'Continue Playing'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (item.kind === 'batch') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New badge collection unlocked"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111723] border border-amber-500/35 shadow-2xl p-6 text-center space-y-4 sg-anim-spawn">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <Layers className="w-8 h-8" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
            Badge Collection Expanded · Batch {item.batchNumber}
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            {item.newlyRevealedCount} New Badges Discovered!
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Your progress unlocked the next curated badge tier tailored to your gameplay style. You can now track{' '}
            <strong className="font-mono-num text-slate-950 dark:text-white">
              {item.totalRevealed} / {item.totalBadges}
            </strong>{' '}
            POWER GRID badges.
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            {remainingCount > 0 ? `Next Reward (${remainingCount} more)` : 'Continue Playing'}
          </button>
        </div>
      </div>
    );
  }

  if (item.kind === 'level') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Player level ${item.newLevel} reached`}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      >
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-sky-500/30 shadow-2xl p-6 text-center space-y-4 sg-anim-spawn">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center mx-auto">
            <TrendingUp className="w-8 h-8" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-wide text-sky-600 dark:text-sky-400">
            Player Level Up
          </div>
          <h2 className="font-display text-3xl font-bold font-mono-num text-slate-950 dark:text-white">
            Level {item.newLevel}
          </h2>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{item.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Earned through normalized exponent mastery across POWER GRID.
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            {remainingCount > 0 ? `Next Reward (${remainingCount} more)` : 'Continue Playing'}
          </button>
        </div>
      </div>
    );
  }

  // Streak milestone
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${item.days} day streak milestone`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-orange-500/35 shadow-2xl p-6 text-center space-y-4 sg-anim-spawn">
        <div className="w-16 h-16 rounded-2xl bg-orange-500/15 text-orange-500 flex items-center justify-center mx-auto">
          <Flame className="w-8 h-8" />
        </div>
        <div className="text-xs font-semibold uppercase tracking-wide text-orange-600 dark:text-orange-400">
          Daily Streak Milestone
        </div>
        <h2 className="font-display text-3xl font-bold font-mono-num text-slate-950 dark:text-white">
          {item.days} {item.days === 1 ? 'Day' : 'Days'}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Consistency bonus awarded:{' '}
          <strong className="font-mono-num text-amber-600 dark:text-amber-400">+{item.bonusXp} XP</strong>
        </p>
        <button
          type="button"
          onClick={onContinue}
          className="w-full py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold text-sm cursor-pointer"
        >
          {remainingCount > 0 ? `Next Reward (${remainingCount} more)` : 'Continue Playing'}
        </button>
      </div>
    </div>
  );
};
