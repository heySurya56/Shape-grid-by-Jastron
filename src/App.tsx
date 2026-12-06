/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowRight, Flame, Hexagon, Moon, Play, Sun, Trophy, Zap } from 'lucide-react';
import type { ActiveGameId } from './games/shape-grid/types';
import { ShapeGridApp } from './games/shape-grid/ShapeGridApp';
import { formatScoreValue } from './games/power-grid/engine/bigIntMath';
import { loadPowerSummaryCache } from './games/power-grid/storage/storageService';
import {
  getPrimaryBtnClass,
  readSyncedStudioTheme,
  studioTokens,
  syncStudioThemeMeta,
} from './shared/ui/tokens';

const PowerGridApp = lazy(() => import('./games/power-grid/PowerGridApp'));

type RootView = 'collection' | ActiveGameId;

const ACTIVE_GAME_KEY = 'grid_collection_active_game';
const COLLECTION_THEME_KEY = 'grid_collection_home_theme';

interface ShapeGridSummary {
  bestScore: number;
  highestShape: number;
  badgesEarned: number;
  currentStreak: number;
}

function readShapeGridReadOnlySummary(): ShapeGridSummary {
  try {
    const rawStats = window.localStorage.getItem('shape_grid_v1_stats');
    const rawBadges = window.localStorage.getItem('shape_grid_v1_badges');
    const rawStreak = window.localStorage.getItem('shape_grid_v1_streaks');
    const stats = rawStats ? JSON.parse(rawStats) : null;
    const badges = rawBadges ? JSON.parse(rawBadges) : null;
    const streak = rawStreak ? JSON.parse(rawStreak) : null;
    return {
      bestScore: typeof stats?.bestScoreOverall === 'number' ? stats.bestScoreOverall : 0,
      highestShape: typeof stats?.highestShapeEver === 'number' ? stats.highestShapeEver : 0,
      badgesEarned: Array.isArray(badges?.unlockedIds) ? badges.unlockedIds.length : 0,
      currentStreak: typeof streak?.currentStreak === 'number' ? streak.currentStreak : 0,
    };
  } catch {
    return { bestScore: 0, highestShape: 0, badgesEarned: 0, currentStreak: 0 };
  }
}

/**
 * Two-Game Collection Root Shell:
 * - Provides a clean Common Home Screen with independent entry cards for SHAPE GRID and POWER GRID.
 * - Shares unified GRID STUDIO tokens & zero-flash theme synchronization across views.
 */
export default function App() {
  const [view, setView] = useState<RootView>(() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_GAME_KEY);
      if (saved === 'power-grid' || saved === 'shape-grid' || saved === 'collection') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'collection';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    const synced = readSyncedStudioTheme();
    if (synced) return synced === 'dark';
    try {
      const saved = window.localStorage.getItem(COLLECTION_THEME_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore
    }
    return true;
  });

  useEffect(() => {
    if (view !== 'collection') return;
    document.documentElement.classList.toggle('dark', isDark);
    syncStudioThemeMeta(isDark);
    try {
      window.localStorage.setItem(COLLECTION_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [view, isDark]);

  const navigateView = (next: RootView) => {
    if (next === 'collection') {
      const synced = readSyncedStudioTheme();
      if (synced) setIsDark(synced === 'dark');
    }
    setView(next);
    try {
      window.localStorage.setItem(ACTIVE_GAME_KEY, next);
    } catch {
      // ignore
    }
  };

  if (view === 'power-grid') {
    return (
      <Suspense
        fallback={
          <div className={`${studioTokens.shell} flex items-center justify-center text-xs text-slate-500 dark:text-slate-400`}>
            Loading POWER GRID...
          </div>
        }
      >
        <PowerGridApp
          onSwitchToShapeGrid={() => navigateView('shape-grid')}
          onReturnToCollection={() => navigateView('collection')}
        />
      </Suspense>
    );
  }

  if (view === 'shape-grid') {
    return (
      <ShapeGridApp
        onSwitchToPowerGrid={() => navigateView('power-grid')}
        onReturnToCollection={() => navigateView('collection')}
      />
    );
  }

  const shapeSummary = readShapeGridReadOnlySummary();
  const powerSummary = loadPowerSummaryCache();

  return (
    <div className={studioTokens.shell}>
      <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-8 studio-safe-y studio-screen-enter flex flex-col justify-between gap-8">
        <header className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Offline Puzzle Collection · Two Independent Games
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white mt-0.5">
              GRID STUDIO
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label="Toggle theme"
            className={studioTokens.iconBtn}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-2 gap-6 my-auto">
          {/* SHAPE GRID Card */}
          <article className={`${studioTokens.card} p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm hover:border-indigo-500/60 transition-colors`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Hexagon className="w-4 h-4" />
                  <span>Number-Free Geometric Merging</span>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  50+ Shapes
                </span>
              </div>

              <div>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                  SHAPE GRID
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Pure visual evolution without numbers. Merge Circles into Squares, Diamonds, Stars, Crystals, and endless procedural cosmic silhouettes.
                </p>
              </div>

              {/* Distinct geometric icon preview */}
              <div className="flex items-center gap-2.5 pt-1">
                <span className="w-9 h-9 rounded-full bg-indigo-500/20 border border-indigo-500/40 inline-block" />
                <span className="w-9 h-9 rounded-lg bg-cyan-500/20 border border-cyan-500/40 inline-block" />
                <span className="w-8 h-8 rotate-45 rounded-md bg-emerald-500/20 border border-emerald-500/40 inline-block mx-0.5" />
                <span className="w-9 h-9 rounded-2xl bg-violet-500/20 border border-violet-500/40 inline-block" />
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                <span className="inline-flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-indigo-500" />
                  Best <strong className="font-mono-num text-slate-900 dark:text-white">{shapeSummary.bestScore.toLocaleString()}</strong>
                </span>
                <span>·</span>
                <span>
                  Badges <strong className="font-mono-num text-slate-900 dark:text-white">{shapeSummary.badgesEarned}/50</strong>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <strong className="font-mono-num text-slate-900 dark:text-white">{shapeSummary.currentStreak}d</strong>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateView('shape-grid')}
              className={`w-full py-3.5 px-5 ${getPrimaryBtnClass('shape')}`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play SHAPE GRID</span>
              <ArrowRight className="w-4 h-4 ml-auto" />
            </button>
          </article>

          {/* POWER GRID Card */}
          <article className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-sm hover:border-amber-500/60 transition-colors">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <Zap className="w-4 h-4" />
                  <span>Custom-Base BigInt Math Puzzle</span>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                  Base 2, 3, 5, 10, B
                </span>
              </div>

              <div>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                  POWER GRID
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  Tactical power merging for any integer base, custom rectangular grids up to 10×10, K-way merges, 50 progressive badges, and exact BigInt precision.
                </p>
              </div>

              {/* Distinct numeric power tiles preview */}
              <div className="flex items-center gap-2 pt-1 font-mono-num text-xs font-extrabold">
                <span className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center">
                  2
                </span>
                <span className="w-9 h-9 rounded-xl bg-amber-300 text-amber-950 flex items-center justify-center">
                  9
                </span>
                <span className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center">
                  25
                </span>
                <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  Bⁿ
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                <span className="inline-flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  Best{' '}
                  <strong className="font-mono-num text-slate-900 dark:text-white">
                    {powerSummary ? formatScoreValue(powerSummary.highestScoreStr).label : '0'}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Lv.<strong className="font-mono-num text-slate-900 dark:text-white">{powerSummary?.level ?? 1}</strong>
                </span>
                <span>·</span>
                <span>
                  Badges <strong className="font-mono-num text-slate-900 dark:text-white">{powerSummary?.badgesEarned ?? 0}/50</strong>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  <strong className="font-mono-num text-slate-900 dark:text-white">{powerSummary?.currentStreak ?? 0}d</strong>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigateView('power-grid')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{powerSummary?.hasActiveSession ? 'Continue POWER GRID' : 'Play POWER GRID'}</span>
              <ArrowRight className="w-4 h-4 ml-auto" />
            </button>
          </article>
        </main>

        <footer className="text-center text-xs text-slate-500 dark:text-slate-400">
          Both games keep 100% isolated engines, high scores, badges, daily streaks, and offline storage.
        </footer>
      </div>
    </div>
  );
}
