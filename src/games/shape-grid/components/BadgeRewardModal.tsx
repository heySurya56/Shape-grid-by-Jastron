import React, { useEffect } from 'react';
import type { BadgeDefinition, ProgressionStyle } from '../types';
import { BADGE_CATEGORY_LABELS, BADGE_RARITY_META } from '../engine/badges';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { Award, ArrowRight } from 'lucide-react';

interface BadgeRewardModalProps {
  queue: BadgeDefinition[];
  progressionStyle: ProgressionStyle;
  reducedMotion: boolean;
  onContinue: () => void;
}

/**
 * Blocking Badge Reward Popup:
 * Pauses additional gameplay input while visible, displays animated geometric badge artwork,
 * rarity, category, and description, supports queued multi-badge unlocks, and returns the player
 * straight to the exact same game.
 */
export const BadgeRewardModal: React.FC<BadgeRewardModalProps> = ({
  queue,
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
  const remaining = queue.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Badge Earned: ${badge.name}`}
    >
      <div
        className={`w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border ${rarity.borderClass} p-6 sm:p-7 shadow-2xl text-center space-y-5 ${
          reducedMotion ? '' : 'sg-anim-spawn'
        }`}
      >
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
          <Award className="w-4 h-4" />
          <span>Badge Earned</span>
          {remaining > 0 && (
            <span className="font-mono-num text-slate-400 dark:text-slate-500">
              · +{remaining} queued
            </span>
          )}
        </div>

        {/* Animated Emblem Showcase */}
        <div className="relative mx-auto w-28 h-28 rounded-3xl bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center p-4">
          {!reducedMotion && (
            <div className="absolute inset-1 rounded-3xl border border-amber-400/50 sg-anim-ring pointer-events-none" />
          )}
          <ShapeGlyph
            level={badge.shapeLevelEmblem}
            style={progressionStyle}
            scaleInsideCell={false}
            animated={!reducedMotion}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2 text-xs">
            <span className={`font-semibold ${rarity.textClass}`}>{rarity.label}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              {BADGE_CATEGORY_LABELS[badge.category]}
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            {badge.name}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {badge.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors cursor-pointer"
        >
          <span>{remaining > 0 ? 'Next Reward' : 'Continue Game'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
