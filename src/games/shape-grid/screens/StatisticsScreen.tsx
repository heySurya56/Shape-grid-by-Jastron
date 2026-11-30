import React, { useMemo } from 'react';
import type {
  BadgeProgressState,
  CompletedGameRecord,
  PlayerProgress,
  ShapeGridSettings,
  ShapeGridStats,
  StreakData,
} from '../types';
import { DIFFICULTY_LIST } from '../engine/boardEngine';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition, getTierLabel } from '../shapes/shapeEngine';
import { ArrowLeft, Award, BarChart3, Flame, Grid3X3, History, Layers, Trophy } from 'lucide-react';

interface StatisticsScreenProps {
  settings: ShapeGridSettings;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  badges: BadgeProgressState;
  streaks: StreakData;
  history: CompletedGameRecord[];
  onBack: () => void;
}

export const StatisticsScreen: React.FC<StatisticsScreenProps> = ({
  settings,
  stats,
  progress,
  badges,
  streaks,
  history,
  onBack,
}) => {
  const style = settings.defaultProgressionStyle;
  const highestDef = getShapeDefinition(stats.highestShapeEver, style);
  const overallEfficiency =
    stats.totalMoves > 0 ? Math.round((stats.totalMerges / stats.totalMoves) * 100) : 0;

  const xpSpan = Math.max(1, progress.xpForNextLevel - progress.xpForCurrentLevel);
  const xpPct = Math.min(
    100,
    Math.round(((progress.xp - progress.xpForCurrentLevel) / xpSpan) * 100)
  );

  const bestGridConfig = useMemo(() => {
    const entries = Object.values(stats.gridConfigRecords ?? {});
    if (entries.length === 0) return null;
    return entries.sort((a, b) => b.bestScore - a.bestScore)[0];
  }, [stats.gridConfigRecords]);

  const totalDifficultyPlays = Math.max(
    1,
    DIFFICULTY_LIST.reduce((acc, d) => acc + (stats.difficultyPlays[d.id] ?? 0), 0)
  );

  const modeCards = [
    { key: 'quick' as const, label: 'Quick Play' },
    { key: 'unlimited' as const, label: 'Unlimited' },
    { key: 'wish' as const, label: 'Your Wish' },
    { key: 'random' as const, label: 'Random' },
  ];

  return (
    <div className="min-h-[100dvh] max-w-6xl mx-auto px-4 sm:px-8 py-6 flex flex-col">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Independent SHAPE GRID Records
        </span>
      </div>

      <div className="mt-6">
        <div className="inline-flex items-center gap-2 text-sm font-medium text-sky-600 dark:text-sky-400">
          <BarChart3 className="w-4 h-4" />
          <span>Career Analytics</span>
        </div>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
          Statistics & Vault
        </h1>
      </div>

      {/* Top Tier: Player Level, Highest Form, Core Career Totals */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Player Level (Independent of Score)
            </div>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-display text-4xl font-bold font-mono-num text-slate-950 dark:text-white">
                {progress.level}
              </span>
              <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                {progress.title}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Normalized from shape progression, board density, difficulty, and merge efficiency.
            </p>
          </div>
          <div className="mt-5">
            <div className="flex justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400 mb-1.5">
              <span>{progress.xp.toLocaleString()} XP</span>
              <span>Next: {progress.xpForNextLevel.toLocaleString()} XP</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-2.5 shrink-0">
            <ShapeGlyph
              level={stats.highestShapeEver}
              style={style}
              scaleInsideCell={false}
              animated={!settings.reducedMotion}
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">Highest Shape Reached</div>
            <div className="mt-1 font-display text-2xl font-bold text-slate-950 dark:text-white truncate">
              {highestDef.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {getTierLabel(highestDef.tier)} Tier · {stats.discoveredShapes.length} Forms Forged
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Best Score</div>
            <div className="mt-1 text-xl font-bold font-mono-num text-slate-950 dark:text-white">
              {stats.bestScoreOverall.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Total Score</div>
            <div className="mt-1 text-xl font-bold font-mono-num text-slate-950 dark:text-white">
              {stats.totalScoreCumulative.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Best Efficiency</div>
            <div className="mt-1 text-lg font-semibold font-mono-num text-emerald-600 dark:text-emerald-400">
              {Math.max(overallEfficiency, stats.bestEfficiencyEver)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Total Games</div>
            <div className="mt-1 text-lg font-semibold font-mono-num text-slate-900 dark:text-white">
              {stats.gamesPlayed.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Records Row: Merges/Moves, Best Grid Config, Badges, Streak Record */}
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Merges / Moves</div>
          <div className="mt-1.5 text-lg font-bold font-mono-num text-slate-950 dark:text-white">
            {stats.totalMerges.toLocaleString()} / {stats.totalMoves.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Avg efficiency {overallEfficiency}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Grid3X3 className="w-3.5 h-3.5 text-indigo-500" />
            <span>Best Grid Config</span>
          </div>
          <div className="mt-1.5 text-lg font-bold font-mono-num text-slate-950 dark:text-white">
            {bestGridConfig ? `${bestGridConfig.rows} × ${bestGridConfig.cols}` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
            {bestGridConfig ? `${bestGridConfig.bestScore.toLocaleString()} pts` : 'Play to record'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>Total Badges</span>
          </div>
          <div className="mt-1.5 text-lg font-bold font-mono-num text-slate-950 dark:text-white">
            {badges.unlockedIds.length} / 50
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {Math.round((badges.unlockedIds.length / 50) * 100)}% complete
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            <span>Daily Streak Record</span>
          </div>
          <div className="mt-1.5 text-lg font-bold font-mono-num text-slate-950 dark:text-white">
            {streaks.bestStreak} days
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
            Current: {streaks.currentStreak}d · {streaks.activeDates.length} active
          </div>
        </div>
      </div>

      {/* Games by Difficulty & Mode Breakdown */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Games by Difficulty
          </h2>
          {DIFFICULTY_LIST.map((d) => {
            const count = stats.difficultyPlays[d.id] ?? 0;
            const pct = Math.round((count / totalDifficultyPlays) * 100);
            return (
              <div key={d.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{d.label}</span>
                  <span className="font-mono-num text-slate-500 dark:text-slate-400">
                    {count} runs
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        <section className="lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-3">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Personal Mode Records</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {modeCards.map(({ key, label }) => {
              const rec = stats.modesPlayed[key];
              const def = getShapeDefinition(rec.highestShape, style);
              return (
                <div
                  key={key}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {label}
                    </span>
                    <span className="text-xs font-mono-num text-slate-400">
                      {rec.gamesPlayed} runs
                    </span>
                  </div>
                  <div className="text-2xl font-bold font-mono-num text-slate-950 dark:text-white">
                    {rec.bestScore.toLocaleString()}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="w-6 h-6 shrink-0">
                      <ShapeGlyph
                        level={rec.highestShape}
                        style={style}
                        scaleInsideCell={false}
                        animated={false}
                      />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {def.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Discovered Shapes Vault */}
      <section className="mt-7">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-3">
          <Layers className="w-4 h-4 text-indigo-500" />
          <span>Discovered Geometric Forms</span>
        </div>
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-3">
            {stats.discoveredShapes.map((lvl) => {
              const def = getShapeDefinition(lvl, style);
              return (
                <div
                  key={lvl}
                  className="flex flex-col items-center p-2.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/60 text-center"
                >
                  <div className="w-10 h-10 flex items-center justify-center">
                    <ShapeGlyph
                      level={lvl}
                      style={style}
                      scaleInsideCell={false}
                      animated={false}
                    />
                  </div>
                  <span className="mt-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-full">
                    {def.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Game History (IndexedDB) */}
      <section className="mt-7 pb-8">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-3">
          <History className="w-4 h-4 text-slate-500" />
          <span>Recent Completed Games</span>
        </div>
        {history.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
            Completed runs will be archived locally here once you finish a board.
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-medium">Mode</th>
                    <th className="py-3 px-4 font-medium">Grid</th>
                    <th className="py-3 px-4 font-medium">Highest Form</th>
                    <th className="py-3 px-4 font-medium">Score</th>
                    <th className="py-3 px-4 font-medium">Efficiency</th>
                    <th className="py-3 px-4 font-medium">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {history.slice(0, 15).map((rec) => {
                    const def = getShapeDefinition(rec.highestShape, style);
                    return (
                      <tr key={rec.id} className="text-slate-700 dark:text-slate-300">
                        <td className="py-3 px-4 font-medium capitalize">{rec.mode}</td>
                        <td className="py-3 px-4 font-mono-num">
                          {rec.rows}×{rec.cols} · {rec.mergeCount}×
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 shrink-0">
                              <ShapeGlyph
                                level={rec.highestShape}
                                style={style}
                                scaleInsideCell={false}
                                animated={false}
                              />
                            </div>
                            <span>{def.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-num font-semibold text-slate-950 dark:text-white">
                          {rec.score.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-mono-num">{rec.efficiency}%</td>
                        <td className="py-3 px-4 font-mono-num text-indigo-600 dark:text-indigo-400">
                          +{rec.xpEarned}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
