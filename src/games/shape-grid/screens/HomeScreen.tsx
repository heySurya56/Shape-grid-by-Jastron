import React, { useEffect, useState } from 'react';
import type {
  BadgeProgressState,
  PlayerProgress,
  ProgressionStyle,
  SavedSession,
  ShapeGridScreen,
  ShapeGridSettings,
  ShapeGridStats,
  StreakData,
} from '../types';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition, getTierLabel } from '../shapes/shapeEngine';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { StudioTopNav } from '../../../shared/ui/StudioComponents';
import { getPrimaryBtnClass, studioTokens } from '../../../shared/ui/tokens';
import {
  Award,
  BarChart3,
  Dices,
  Flame,
  Hexagon,
  Infinity as InfinityIcon,
  Moon,
  Play,
  Settings,
  Sliders,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

interface HomeScreenProps {
  settings: ShapeGridSettings;
  isDark: boolean;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  badges: BadgeProgressState;
  streaks: StreakData;
  unlimitedSession: SavedSession | null;
  quickSession: SavedSession | null;
  onQuickPlayNow: () => void;
  onNavigate: (screen: ShapeGridScreen) => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onSwitchToPowerGrid?: () => void;
  onReturnToCollection?: () => void;
}

const SHOWCASE_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 17, 19, 23, 30, 42, 54];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  settings,
  isDark,
  stats,
  progress,
  badges,
  streaks,
  unlimitedSession,
  quickSession,
  onQuickPlayNow,
  onNavigate,
  onToggleSound,
  onToggleTheme,
  onSwitchToPowerGrid,
  onReturnToCollection,
}) => {
  const [showcaseIdx, setShowcaseIdx] = useState(0);
  const style: ProgressionStyle = settings.defaultProgressionStyle;

  // Ambient live geometric morph showcase (respects reducedMotion)
  useEffect(() => {
    if (settings.reducedMotion) return;
    const id = window.setInterval(() => {
      setShowcaseIdx((i) => (i + 1) % SHOWCASE_LEVELS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, [settings.reducedMotion]);

  // Enter launches Quick Play directly from the title screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        onQuickPlayNow();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onQuickPlayNow]);

  const activeLevel = SHOWCASE_LEVELS[showcaseIdx];
  const activeDef = getShapeDefinition(activeLevel, style);
  const highestEverDef = getShapeDefinition(Math.max(1, stats.highestShapeEver), style);

  const xpSpan = Math.max(1, progress.xpForNextLevel - progress.xpForCurrentLevel);
  const currentInLevel = Math.max(0, progress.xp - progress.xpForCurrentLevel);
  const xpPct = Math.min(100, Math.round((currentInLevel / xpSpan) * 100));

  const hasActiveUnlimited = Boolean(
    unlimitedSession && !unlimitedSession.isGameOver && unlimitedSession.moves > 0
  );
  const hasActiveQuick = Boolean(
    quickSession && !quickSession.isGameOver && quickSession.moves > 0
  );

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-8 studio-safe-y studio-screen-enter flex flex-col justify-between gap-6">
      {/* Unified Studio Top Navigation Bar */}
      <StudioTopNav
        activeGame="shape-grid"
        onSelectPowerGrid={onSwitchToPowerGrid}
        onReturnToCollection={onReturnToCollection}
        rightSlot={
          <>
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
              title={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
              className={studioTokens.iconBtn}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Open Settings"
              title="Settings"
              className={studioTokens.iconBtn}
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title="Toggle theme"
              className={studioTokens.iconBtn}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </>
        }
      />

      {/* Main Split Stage: Geometric Brand + Player Level & 4 Play Modes */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center my-auto">
        {/* Left Column: Bespoke SVG Wordmark, Interactive Living Geometry Stage & Player Level */}
        <section className="lg:col-span-5 space-y-4 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <Hexagon className="w-4 h-4" />
            <span>Number-Free Geometric Merging · 50+ Forms</span>
          </div>

          <div className="flex items-center justify-center lg:justify-start gap-3.5">
            <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="sgLogoG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="52%" stopColor="#818CF8" />
                  <stop offset="100%" stopColor="#F472B6" />
                </linearGradient>
              </defs>
              <rect
                x="2"
                y="2"
                width="52"
                height="52"
                rx="14"
                fill="url(#sgLogoG)"
                fillOpacity="0.14"
                stroke="url(#sgLogoG)"
                strokeWidth="2"
              />
              <polygon
                points="28,9 44,18.5 44,37.5 28,47 12,37.5 12,18.5"
                fill="none"
                stroke="url(#sgLogoG)"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <polygon
                points="28,17 37,33 19,33"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <circle cx="28" cy="28" r="4.5" fill="#FBBF24" />
            </svg>
            <div className="text-left">
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.04]">
                SHAPE GRID
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Pure visual evolution · Zero numbers on tiles
              </p>
            </div>
          </div>

          {/* Interactive Living Geometry Stage */}
          <button
            type="button"
            onClick={() => setShowcaseIdx((i) => (i + 1) % SHOWCASE_LEVELS.length)}
            className={`group relative w-full ${studioTokens.card} hover:border-indigo-500/60 p-5 flex flex-col items-center justify-center overflow-hidden transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500`}
            aria-label={`Preview next geometric form. Currently showing ${activeDef.name}`}
          >
            <div
              className="absolute inset-0 opacity-[0.05] dark:opacity-[0.08] pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }}
            />

            <div
              className={`relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center ${
                settings.reducedMotion ? '' : 'sg-anim-float'
              }`}
            >
              <ShapeGlyph
                level={activeLevel}
                style={style}
                scaleInsideCell={false}
                animated={!settings.reducedMotion}
              />
            </div>

            <div className="relative mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-950 dark:text-white text-sm">
                {activeDef.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{getTierLabel(activeDef.tier)} Form</span>
              <span aria-hidden="true">·</span>
              <span className="group-hover:text-indigo-500 transition-colors">Tap to morph</span>
            </div>

            <div className="relative mt-2.5 flex items-center gap-1.5">
              {SHOWCASE_LEVELS.slice(0, 9).map((lvl, idx) => (
                <span
                  key={lvl}
                  className={`h-1 rounded-full transition-all ${
                    idx === showcaseIdx % 9
                      ? 'w-5 bg-indigo-500'
                      : 'w-1.5 bg-slate-300 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </button>

          {/* Unified Player Level & XP Progress Card */}
          <div className={`${studioTokens.cardCompact} p-4 text-left space-y-2.5`}>
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className={studioTokens.metricLabel}>Player Level</div>
                <div className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  <span className="font-mono-num text-indigo-600 dark:text-indigo-400">
                    Lv. {progress.level}
                  </span>{' '}
                  · {progress.title}
                </div>
              </div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {currentInLevel} / {xpSpan} XP
              </div>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Best{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {stats.bestScoreOverall.toLocaleString()}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Peak{' '}
                <strong className="text-slate-900 dark:text-white">
                  {stats.highestShapeEver > 0 ? highestEverDef.name : '—'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Runs{' '}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {stats.gamesPlayed}
                </strong>
              </span>
            </div>
          </div>
        </section>

        {/* Right Column: The Four Main Gameplay Modes & Collection Hub */}
        <section className="lg:col-span-7 space-y-3.5">
          {/* A. QUICK PLAY — Primary Focal CTA */}
          <div className="rounded-3xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-300 dark:text-slate-600">
                <Zap className="w-3.5 h-3.5 text-indigo-400 dark:text-indigo-600" />
                <span>4 × 4 · Strategist · Pair Merge</span>
              </div>
              <h2 className="font-display text-2xl font-bold mt-1">Quick Play</h2>
              <p className="mt-1 text-sm text-slate-300 dark:text-slate-600 max-w-md">
                Jump straight into a balanced classic geometric board with zero setup.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onQuickPlayNow}
                className={`px-6 py-3.5 whitespace-nowrap shrink-0 ${getPrimaryBtnClass('shape')}`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{hasActiveQuick ? 'Resume Quick' : 'Play Now'}</span>
              </button>
              {hasActiveQuick && (
                <button
                  type="button"
                  onClick={() => onNavigate('quick-play')}
                  className="px-3.5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 dark:bg-slate-900/10 dark:hover:bg-slate-900/20 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Options
                </button>
              )}
            </div>
          </div>

          {/* B, C, D Secondary Mode Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* B. UNLIMITED */}
            <button
              type="button"
              onClick={() => onNavigate('unlimited')}
              className={`group text-left p-5 ${studioTokens.cardCompact} hover:border-indigo-500/60 transition-colors flex flex-col justify-between min-h-[164px] cursor-pointer`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <InfinityIcon className="w-5 h-5 text-indigo-500" />
                  {hasActiveUnlimited && (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Continue
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                  Unlimited
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  No ceiling. Endless dynamically generated shapes with auto-save.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Best</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {stats.modesPlayed.unlimited.bestScore.toLocaleString()}
                </span>
              </div>
            </button>

            {/* C. YOUR WISH */}
            <button
              type="button"
              onClick={() => onNavigate('your-wish')}
              className={`group text-left p-5 ${studioTokens.cardCompact} hover:border-emerald-500/60 transition-colors flex flex-col justify-between min-h-[164px] cursor-pointer`}
            >
              <div>
                <Sliders className="w-5 h-5 text-emerald-500" />
                <h3 className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                  Your Wish
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Custom rows, columns, merge count, difficulty, shapes, and theme.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Up to 10 × 10</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Customize
                </span>
              </div>
            </button>

            {/* D. RANDOM */}
            <button
              type="button"
              onClick={() => onNavigate('random')}
              className={`group text-left p-5 ${studioTokens.cardCompact} hover:border-amber-500/60 transition-colors flex flex-col justify-between min-h-[164px] cursor-pointer`}
            >
              <div>
                <Dices className="w-5 h-5 text-amber-500" />
                <h3 className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                  Random
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Surprise tall grids, rules, and visual themes with live reroll.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Tall Grids</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">Generate</span>
              </div>
            </button>
          </div>

          {/* Unified Secondary Progression Hub (identical card rhythm to POWER GRID) */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('badges')}
              className={`text-left p-4 ${studioTokens.cardCompact} hover:border-indigo-500/50 transition-colors cursor-pointer`}
            >
              <Award className="w-5 h-5 text-indigo-500" />
              <div className="mt-2.5 text-sm font-semibold text-slate-950 dark:text-white">
                Badges
              </div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                {badges.unlockedIds.length} / 50
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('streaks')}
              className={`text-left p-4 ${studioTokens.cardCompact} hover:border-orange-500/50 transition-colors cursor-pointer`}
            >
              <Flame className="w-5 h-5 text-orange-500" />
              <div className="mt-2.5 text-sm font-semibold text-slate-950 dark:text-white">
                Streaks
              </div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                {streaks.currentStreak}d · Best {streaks.bestStreak}d
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className={`text-left p-4 ${studioTokens.cardCompact} hover:border-emerald-500/50 transition-colors cursor-pointer`}
            >
              <BarChart3 className="w-5 h-5 text-emerald-500" />
              <div className="mt-2.5 text-sm font-semibold text-slate-950 dark:text-white">
                Records
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stats & Vault
              </div>
            </button>
          </div>
        </section>
      </main>

      {/* Unified subtle studio footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
        <div className="inline-flex items-center gap-1.5">
          <Hexagon className="w-3.5 h-3.5" />
          <span>Independent SHAPE GRID save · Offline PWA ready</span>
        </div>
        <div>Arrow Keys · WASD · Swipe · Z Undo · Esc Pause</div>
      </footer>
    </div>
  );
};
