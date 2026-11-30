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
import {
  Award,
  BarChart3,
  Dices,
  Flame,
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
  const xpSpan = Math.max(1, progress.xpForNextLevel - progress.xpForCurrentLevel);
  const xpPct = Math.min(100, Math.round(((progress.xp - progress.xpForCurrentLevel) / xpSpan) * 100));

  const hasActiveUnlimited = Boolean(unlimitedSession && !unlimitedSession.isGameOver && unlimitedSession.moves > 0);
  const hasActiveQuick = Boolean(quickSession && !quickSession.isGameOver && quickSession.moves > 0);

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between px-4 sm:px-8 py-5 sm:py-7 max-w-6xl mx-auto">
      {/* Top utility bar with Game Collection Switcher + Player Level + Quick Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {onSwitchToPowerGrid && (
            <div className="inline-flex items-center p-1 rounded-2xl bg-slate-900/[0.05] dark:bg-white/[0.06] border border-slate-900/[0.07] dark:border-white/[0.07]">
              <button
                type="button"
                onClick={onSwitchToPowerGrid}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                POWER GRID
              </button>
              <button
                type="button"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                SHAPE GRID
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-900 dark:text-white font-mono-num">
              Lvl {progress.level}
            </span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">{progress.title}</span>
            <div className="hidden sm:block w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="p-2.5 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.05] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-300 transition-colors"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2.5 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.05] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-300 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Open Settings"
            className="p-2.5 rounded-xl bg-slate-900/[0.04] dark:bg-white/[0.05] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1] text-slate-700 dark:text-slate-300 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split Stage: Atmospheric Geometric Hero + 4 Play Modes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center my-6 sm:my-10">
        {/* Left Column: Bespoke SVG Wordmark & Interactive Live Geometric Centerpiece */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left">
          {/* Bespoke inline SVG Title Lockup */}
          <div className="flex items-center gap-3.5 mb-4">
            <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="sgLogoG" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="52%" stopColor="#818CF8" />
                  <stop offset="100%" stopColor="#F472B6" />
                </linearGradient>
              </defs>
              <rect x="2" y="2" width="52" height="52" rx="14" fill="url(#sgLogoG)" fillOpacity="0.14" stroke="url(#sgLogoG)" strokeWidth="2" />
              <polygon points="28,9 44,18.5 44,37.5 28,47 12,37.5 12,18.5" fill="none" stroke="url(#sgLogoG)" strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points="28,17 37,33 19,33" fill="none" stroke="#FBBF24" strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="28" cy="28" r="4.5" fill="#FBBF24" />
            </svg>
            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-950 dark:text-white leading-none">
                SHAPE GRID
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Pure geometric merging · Zero numbers
              </p>
            </div>
          </div>

          {/* Interactive Living Geometry Stage */}
          <button
            type="button"
            onClick={() => setShowcaseIdx((i) => (i + 1) % SHOWCASE_LEVELS.length)}
            className="group relative mt-3 w-full max-w-[330px] aspect-[5/4] rounded-3xl bg-white/80 dark:bg-slate-900/75 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center p-6 overflow-hidden transition-transform hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={`Preview next geometric form. Currently showing ${activeDef.name}`}
          >
            {/* Subtle architectural grid lines behind showcase */}
            <div
              className="absolute inset-0 opacity-[0.06] dark:opacity-[0.09] pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            <div className={`relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center ${settings.reducedMotion ? '' : 'sg-anim-float'}`}>
              <ShapeGlyph
                level={activeLevel}
                style={style}
                scaleInsideCell={false}
                animated={!settings.reducedMotion}
              />
            </div>

            <div className="relative mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-white text-sm">
                {activeDef.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{getTierLabel(activeDef.tier)} Form</span>
              <span aria-hidden="true">·</span>
              <span className="group-hover:text-indigo-500 transition-colors">Tap to morph</span>
            </div>

            {/* Quiet mini evolution dots */}
            <div className="relative mt-3 flex items-center gap-1.5">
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

          {/* Quiet career summary line */}
          <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Best <strong className="font-mono-num text-slate-800 dark:text-slate-200">{stats.bestScoreOverall.toLocaleString()}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Streak <strong className="font-mono-num text-slate-800 dark:text-slate-200">{streaks.currentStreak}d</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Badges <strong className="font-mono-num text-slate-800 dark:text-slate-200">{badges.unlockedIds.length}/50</strong>
            </span>
          </div>
        </div>

        {/* Right Column: The Four Main Gameplay Modes */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          {/* A. QUICK PLAY — Primary Focal CTA */}
          <div className="relative rounded-3xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 p-6 sm:p-7 shadow-lg transition-transform hover:-translate-y-0.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-300 dark:text-slate-600 mb-1">
                  <Zap className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                  <span>4 × 4</span>
                  <span aria-hidden="true">·</span>
                  <span>Strategist</span>
                  <span aria-hidden="true">·</span>
                  <span>Pair Merge</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Quick Play
                </h2>
                <p className="mt-1 text-sm text-slate-300 dark:text-slate-600 max-w-md">
                  Jump straight into a balanced classic board with zero setup.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onQuickPlayNow}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-500 hover:bg-indigo-400 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{hasActiveQuick ? 'Resume Quick' : 'Play Now'}</span>
                </button>
                {hasActiveQuick && (
                  <button
                    type="button"
                    onClick={() => onNavigate('quick-play')}
                    className="px-3.5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 dark:bg-slate-900/10 dark:hover:bg-slate-900/20 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Options
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* B, C, D Secondary Mode Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* B. UNLIMITED */}
            <button
              type="button"
              onClick={() => onNavigate('unlimited')}
              className="group text-left rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/70 transition-all hover:-translate-y-0.5 flex flex-col justify-between min-h-[164px] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <InfinityIcon className="w-5 h-5" />
                  </div>
                  {hasActiveUnlimited && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Continue
                    </span>
                  )}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Unlimited
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  No ceiling. Endless dynamically generated shapes with auto-save.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Best</span>
                <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                  {stats.modesPlayed.unlimited.bestScore.toLocaleString()}
                </span>
              </div>
            </button>

            {/* C. YOUR WISH */}
            <button
              type="button"
              onClick={() => onNavigate('your-wish')}
              className="group text-left rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-500/70 transition-all hover:-translate-y-0.5 flex flex-col justify-between min-h-[164px] cursor-pointer"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Sliders className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Your Wish
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Custom rows, columns, merge count, difficulty, shapes, and theme.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Up to 10 × 10</span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Customize</span>
              </div>
            </button>

            {/* D. RANDOM */}
            <button
              type="button"
              onClick={() => onNavigate('random')}
              className="group text-left rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/70 transition-all hover:-translate-y-0.5 flex flex-col justify-between min-h-[164px] cursor-pointer"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Dices className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Random
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Surprise tall grids, rules, and visual themes with live reroll.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                <span>Tall Grids</span>
                <span className="font-medium text-amber-600 dark:text-amber-400">Generate</span>
              </div>
            </button>
          </div>

          {/* Dedicated Career & Progression Destinations */}
          <div className="grid grid-cols-3 gap-3 mt-1">
            <button
              type="button"
              onClick={() => onNavigate('badges')}
              className="flex items-center justify-center sm:justify-between gap-2 px-4 py-3.5 rounded-2xl bg-slate-900/[0.035] dark:bg-white/[0.04] hover:bg-slate-900/[0.07] dark:hover:bg-white/[0.08] border border-slate-900/[0.06] dark:border-white/[0.06] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                  Badges
                </span>
              </div>
              <span className="hidden sm:inline text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {badges.unlockedIds.length}/50
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('streaks')}
              className="flex items-center justify-center sm:justify-between gap-2 px-4 py-3.5 rounded-2xl bg-slate-900/[0.035] dark:bg-white/[0.04] hover:bg-slate-900/[0.07] dark:hover:bg-white/[0.08] border border-slate-900/[0.06] dark:border-white/[0.06] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Flame className="w-4 h-4 text-orange-500 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                  Streaks
                </span>
              </div>
              <span className="hidden sm:inline text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {streaks.currentStreak}d
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className="flex items-center justify-center sm:justify-between gap-2 px-4 py-3.5 rounded-2xl bg-slate-900/[0.035] dark:bg-white/[0.04] hover:bg-slate-900/[0.07] dark:hover:bg-white/[0.08] border border-slate-900/[0.06] dark:border-white/[0.06] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BarChart3 className="w-4 h-4 text-sky-500 shrink-0" />
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                  Statistics
                </span>
              </div>
              <span className="hidden sm:inline text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {stats.gamesPlayed}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Single flat control-hint footer line */}
      <div className="text-center text-xs text-slate-500 dark:text-slate-500 pt-2">
        Arrow Keys, WASD, or Swipe to Merge · Enter Quick Play · Esc Pause
      </div>
    </div>
  );
};
