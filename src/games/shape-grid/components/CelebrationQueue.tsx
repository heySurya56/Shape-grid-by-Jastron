import React, { useEffect } from 'react';
import type { ProgressionStyle } from '../types';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { Award, Flame, Sparkles, TrendingUp, X } from 'lucide-react';

export interface CelebrationItem {
  id: string;
  kind: 'badge' | 'discovery' | 'levelUp' | 'streak';
  title: string;
  subtitle: string;
  shapeLevel?: number;
}

interface CelebrationQueueProps {
  queue: CelebrationItem[];
  progressionStyle: ProgressionStyle;
  reducedMotion: boolean;
  onDismissCurrent: () => void;
}

export const CelebrationQueue: React.FC<CelebrationQueueProps> = ({
  queue,
  progressionStyle,
  reducedMotion,
  onDismissCurrent,
}) => {
  const active = queue[0] ?? null;

  useEffect(() => {
    if (!active) return;
    const duration = active.kind === 'discovery' ? 2400 : 3400;
    const timer = window.setTimeout(onDismissCurrent, duration);
    return () => window.clearTimeout(timer);
  }, [active, onDismissCurrent]);

  if (!active) return null;

  const kicker =
    active.kind === 'badge'
      ? 'Badge Unlocked'
      : active.kind === 'levelUp'
        ? 'Player Level Up'
        : active.kind === 'streak'
          ? 'Daily Streak'
          : 'New Shape Forged';

  const Icon =
    active.kind === 'badge'
      ? Award
      : active.kind === 'levelUp'
        ? TrendingUp
        : active.kind === 'streak'
          ? Flame
          : Sparkles;

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,380px)] pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-white/95 dark:bg-[#111723]/95 border border-slate-200 dark:border-white/10 shadow-xl backdrop-blur-md ${
          reducedMotion ? '' : 'sg-anim-spawn'
        }`}
      >
        <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center shrink-0">
          {active.shapeLevel ? (
            <div className="w-8 h-8">
              <ShapeGlyph
                level={active.shapeLevel}
                style={progressionStyle}
                scaleInsideCell={false}
                animated={!reducedMotion}
              />
            </div>
          ) : (
            <Icon className="w-5 h-5 text-indigo-500" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{kicker}</span>
            {queue.length > 1 && (
              <span className="text-slate-400 dark:text-slate-500 font-mono-num">
                · +{queue.length - 1}
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-slate-950 dark:text-white truncate">
            {active.title}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {active.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismissCurrent}
          aria-label="Dismiss notification"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
