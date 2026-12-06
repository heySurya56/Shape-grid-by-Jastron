import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Flame,
  Grid2x2,
  Infinity as InfinityIcon,
  Moon,
  Play,
  Settings,
  Sliders,
  Sun,
  Zap,
} from 'lucide-react';
import type {
  PowerBadgeState,
  PowerGridScreen,
  PowerPlayerProgress,
  PowerSession,
  PowerStats,
  PowerStreakData,
} from '../types';
import { POWER_BADGES } from '../engine/badges';
import { formatScoreValue, formatTileValue } from '../engine/bigIntMath';
import { POWER_DIFFICULTY_PROFILES } from '../engine/powerEngine';
import { getLevelProgressBar } from '../engine/progression';
import { getEffectiveCurrentStreak } from '../engine/streaks';
import { StudioTopNav } from '../../../shared/ui/StudioComponents';
import { studioTokens } from '../../../shared/ui/tokens';

interface PowerHomeScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  stats: PowerStats;
  progress: PowerPlayerProgress;
  badges: PowerBadgeState;
  streaks: PowerStreakData;
  activeSession: PowerSession | null;
  onResumeSession: () => void;
  onStartQuickPlay: () => void;
  onStartEndless: () => void;
  onNavigate: (screen: PowerGridScreen) => void;
  onSwitchToShapeGrid: () => void;
  onReturnToCollection?: () => void;
}

export const PowerHomeScreen: React.FC<PowerHomeScreenProps> = ({
  isDark,
  onToggleTheme,
  stats,
  progress,
  badges,
  streaks,
  activeSession,
  onResumeSession,
  onStartQuickPlay,
  onStartEndless,
  onNavigate,
  onSwitchToShapeGrid,
  onReturnToCollection,
}) => {
  const levelBar = getLevelProgressBar(progress);
  const liveStreak = getEffectiveCurrentStreak(streaks);
  const bestScoreFmt = formatScoreValue(stats.highestScoreStr);
  const bestTileFmt =
    stats.highestTileValueStr !== '0'
      ? formatTileValue(stats.highestTileValueStr)
      : { label: '—', exact: 'None yet', isCompact: false };

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-8 studio-safe-y studio-screen-enter flex flex-col justify-between gap-6">
      {/* Unified Studio Top Navigation Bar */}
      <StudioTopNav
        activeGame="power-grid"
        onSelectShapeGrid={onSwitchToShapeGrid}
        onReturnToCollection={onReturnToCollection}
        rightSlot={
          <>
            <button
              type="button"
              onClick={() => onNavigate('how-to-play')}
              aria-label="How to Play"
              title="How to Play"
              className={studioTokens.iconBtn}
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Settings"
              title="Settings"
              className={studioTokens.iconBtn}
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
              className={studioTokens.iconBtn}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </>
        }
      />

      {/* Main Split Hero + Modes */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center my-auto">
        {/* Left Brand & Player Identity */}
        <section className="lg:col-span-5 space-y-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <Zap className="w-4 h-4" />
            <span>Custom-Base Number Merging · BigInt Engine</span>
          </div>

          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.04]">
              POWER GRID
            </h1>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto lg:mx-0">
              Combine identical tiles by any base <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-200">B</span> across custom rectangular boards and <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-200">K</span>-way merges.
            </p>
          </div>

          {/* Crisp mathematical progression preview strip */}
          <div className="flex items-center justify-center lg:justify-start gap-2 pt-1">
            {[
              { label: '2', bg: 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100' },
              { label: '4', bg: 'bg-amber-200 text-amber-950' },
              { label: '8', bg: 'bg-orange-400 text-white' },
              { label: '16', bg: 'bg-rose-500 text-white' },
              { label: 'Bⁿ', bg: 'bg-indigo-600 text-white' },
            ].map((item) => (
              <div
                key={item.label}
                className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono-num font-extrabold text-sm shadow-sm ${item.bg}`}
              >
                {item.label}
              </div>
            ))}
          </div>

          {/* Normalized Player Level Card */}
          <div className="rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-4 text-left space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Player Level
                </div>
                <div className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  <span className="font-mono-num text-amber-600 dark:text-amber-400">Lv. {progress.level}</span> ·{' '}
                  {progress.title}
                </div>
              </div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {levelBar.currentInLevel} / {levelBar.neededForNext} XP
              </div>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
                style={{ width: `${levelBar.percent}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Best <strong className="font-mono-num text-slate-900 dark:text-white">{bestScoreFmt.label}</strong>
              </span>
              <span>·</span>
              <span>
                Peak Tile <strong className="font-mono-num text-slate-900 dark:text-white">{bestTileFmt.label}</strong>
              </span>
              <span>·</span>
              <span>
                Runs <strong className="font-mono-num text-slate-900 dark:text-white">{stats.totalGamesPlayed}</strong>
              </span>
            </div>
          </div>
        </section>

        {/* Right Primary Actions & Collection Hub */}
        <section className="lg:col-span-7 space-y-3.5">
          {/* Active Resume Card (if unfinished game exists) */}
          {activeSession && !activeSession.isGameOver && (
            <div className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-slate-950 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-amber-500/15">
              <div className="space-y-1">
                <div className="text-xs font-semibold opacity-80">
                  Saved Board · Base {activeSession.config.base} · {activeSession.config.rows}×{activeSession.config.cols} ·{' '}
                  {activeSession.config.mergeCount}× Merge · {POWER_DIFFICULTY_PROFILES[activeSession.config.difficulty].label}
                </div>
                <div className="font-display text-2xl font-extrabold">Continue Unfinished Game</div>
                <div className="text-xs font-medium opacity-90">
                  Score <strong className="font-mono-num">{formatScoreValue(activeSession.scoreStr).label}</strong> ·{' '}
                  Moves <strong className="font-mono-num">{activeSession.moves}</strong> · Peak{' '}
                  <strong className="font-mono-num">
                    {formatTileValue(activeSession.maxTileValueStr, activeSession.config.base, activeSession.maxExponent).label}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={onResumeSession}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-semibold text-sm shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>
            </div>
          )}

          {/* Primary Play Card */}
          <div className="rounded-3xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-300 dark:text-slate-600">
                Base 2 · 4 × 4 · 2× Merge · Strategist
              </div>
              <h2 className="font-display text-2xl font-bold mt-1">Quick Play</h2>
              <p className="text-sm text-slate-300 dark:text-slate-600 mt-1">
                Launch a balanced classic power-of-2 board right away.
              </p>
            </div>
            <button
              type="button"
              onClick={onStartQuickPlay}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm shrink-0 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Now</span>
            </button>
          </div>

          {/* Setup & Endless Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigate('setup')}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] hover:border-amber-500/60 transition-colors cursor-pointer"
            >
              <Sliders className="w-5 h-5 text-amber-500" />
              <div className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                Custom Game Setup
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Any base (2, 3, 5, 10, custom), 2×2 to 10×10 rectangular boards, K-way merges & 4 difficulties.
              </div>
            </button>

            <button
              type="button"
              onClick={onStartEndless}
              className="text-left p-5 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] hover:border-sky-500/60 transition-colors cursor-pointer"
            >
              <InfinityIcon className="w-5 h-5 text-sky-500" />
              <div className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                Endless BigInt Climb
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                5×5 Base 3 unlimited progression with no ceiling — chase massive exact exponents.
              </div>
            </button>
          </div>

          {/* Secondary Progression Hub */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('badges')}
              className="text-left p-4 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] hover:border-amber-500/50 transition-colors cursor-pointer"
            >
              <Award className="w-5 h-5 text-amber-500" />
              <div className="mt-2.5 text-sm font-semibold text-slate-950 dark:text-white">Badges</div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                {badges.unlockedIds.length} / {POWER_BADGES.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('streaks')}
              className="text-left p-4 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] hover:border-orange-500/50 transition-colors cursor-pointer"
            >
              <Flame className="w-5 h-5 text-orange-500" />
              <div className="mt-2.5 text-sm font-semibold text-slate-950 dark:text-white">Streaks</div>
              <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mt-0.5">
                {liveStreak}d · Best {streaks.bestStreak}d
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('statistics')}
              className="text-left p-4 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/50 transition-colors cursor-pointer"
            >
              <BarChart3 className="w-5 h-5 text-emerald-500" />
              <div className="mt-2.5 text-sm font-semibold text-slate-950 dark:text-white">Records</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stats & History
              </div>
            </button>
          </div>
        </section>
      </main>

      {/* Subtle footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
        <div className="inline-flex items-center gap-1.5">
          <Grid2x2 className="w-3.5 h-3.5" />
          <span>Independent POWER GRID save · Offline PWA ready</span>
        </div>
        <div>Arrow Keys · WASD · Swipe · Z Undo · Esc Pause</div>
      </footer>
    </div>
  );
};
