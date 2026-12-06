import React, { useEffect } from 'react';
import type { BadgeDefinition, ProgressionStyle } from '../types';
import { BADGE_CATEGORY_LABELS, BADGE_RARITY_META } from '../engine/badges';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getPrimaryBtnClass, studioTokens } from '../../../shared/ui/tokens';
import { ArrowRight, Award } from 'lucide-react';

interface BadgeRewardModalProps {
  queue: BadgeDefinition[];
  totalEarnedCount?: number;
  progressionStyle: ProgressionStyle;
  reducedMotion: boolean;
  onContinue: () => void;
}

const RARITY_GLOW: Record<string, string> = {
  common: '#94A3B8',
  rare: '#38BDF8',
  epic: '#A855F7',
  legendary: '#F59E0B',
};

/**
 * Blocking Badge Reward Popup (Unified GRID STUDIO Achievement Dialog):
 * Pauses additional gameplay input while visible, displays radial rarity glow + animated geometric
 * badge artwork, category + collection progress, supports queued multi-badge unlocks, and returns
 * the player straight to the exact same game.
 */
export const BadgeRewardModal: React.FC<BadgeRewardModalProps> = ({
  queue,
  totalEarnedCount,
  progressionStyle,
  reducedMotion,
  onContinue,
}) => {
  const badge = queue[0] ?? null;

  useEffect(() => {
    if (!badge) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [badge, onContinue]);

  if (!badge) return null;

  const rarity = BADGE_RARITY_META[badge.rarity];
  const glowHex = RARITY_GLOW[badge.rarity] ?? '#6366F1';
  const remaining = queue.length - 1;

  return (
    <div
      className={studioTokens.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label={`Badge Earned: ${badge.name}`}
    >
      <div
        className={`${studioTokens.modalCard} max-w-sm overflow-hidden ${rarity.borderClass} ${
          reducedMotion ? '' : 'sg-anim-spawn'
        }`}
      >
        {/* Radial Rarity Glow Header (matches POWER GRID AchievementOverlay) */}
        <div
          className="px-6 pt-6 pb-5 text-center relative"
          style={{
            background: `radial-gradient(circle at 50% 0%, ${glowHex}28, transparent 72%)`,
          }}
        >
          <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Award className="w-4 h-4" />
            <span>{rarity.label} Badge Earned</span>
            {remaining > 0 && (
              <span className="font-mono-num text-slate-500 dark:text-slate-400">
                · +{remaining}
              </span>
            )}
          </div>

          <div className="relative mx-auto mt-4 w-24 h-24 rounded-3xl bg-slate-100/90 dark:bg-white/[0.06] flex items-center justify-center p-3.5">
            {!reducedMotion && (
              <div
                className="absolute inset-1 rounded-3xl border sg-anim-ring pointer-events-none"
                style={{ borderColor: `${glowHex}80` }}
              />
            )}
            <ShapeGlyph
              level={badge.shapeLevelEmblem}
              style={progressionStyle}
              scaleInsideCell={false}
              animated={!reducedMotion}
            />
          </div>

          <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white mt-4">
            {badge.name}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
            {badge.description}
          </p>
        </div>

        <div className="px-6 pb-6 space-y-4">
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className={`p-3 ${studioTokens.inset}`}>
              <div className={studioTokens.metricLabel}>Category</div>
              <div className="text-xs font-bold text-slate-950 dark:text-white mt-0.5 truncate">
                {BADGE_CATEGORY_LABELS[badge.category]}
              </div>
            </div>
            <div className={`p-3 ${studioTokens.inset}`}>
              <div className={studioTokens.metricLabel}>Collection</div>
              <div className="font-mono-num text-sm font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
                {typeof totalEarnedCount === 'number' ? `${totalEarnedCount} / 50` : rarity.label}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            className={`w-full py-3.5 ${getPrimaryBtnClass('shape')}`}
          >
            <span>{remaining > 0 ? 'Next Reward' : 'Continue Playing'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
