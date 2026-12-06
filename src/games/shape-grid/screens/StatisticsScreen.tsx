import React, { useMemo, useState } from 'react';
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
import { StudioSubHeader } from '../../../shared/ui/StudioComponents';
import { studioTokens } from '../../../shared/ui/tokens';
import { Award, BarChart3, Flame, Grid3X3, History, Layers, Trophy } from 'lucide-react';

interface StatisticsScreenProps {
  settings: ShapeGridSettings;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  badges: BadgeProgressState;
  streaks: StreakData;
  history: CompletedGameRecord[];
  onBack: () => void;
}

type StatsTab = 'overview' | 'records' | 'history';

export const StatisticsScreen: React.FC<StatisticsScreenProps> = ({
  settings,
  stats,
  progress,
  badges,
  streaks,
  history,
  onBack,
}) => {
  const [tab, setTab] = useState<StatsTab>('overview');

  const style = settings.defaultProgressionStyle;
  const highestDef = getShapeDefinition(stats.highestShapeEver, style);
  const overallEfficiency =
    stats.totalMoves > 0 ? Math.round((stats.totalMerges / stats.totalMoves) * 100) : 0;

  const xpSpan = Math.max(1, progress.xpForNextLevel - progress.xpForCurrentLevel);
  const xpPct = Math.min(
    100,
    Math.round(((progress.xp - progress.xpForCurrentLevel) / xpSpan) * 100)
  );

  const gridConfigEntries = useMemo(() => {
    return Object.values(stats.gridConfigRecords ?? {}).sort((a, b) => b.bestScore - a.bestScore);
  }, [stats.gridConfigRecords]);

  const bestGridConfig = gridConfigEntries[0] ?? null;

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
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-6 studio-safe-y studio-screen-enter space-y-6 pb-14">
      <StudioSubHeader
        backLabel="SHAPE GRID Home"
        onBack={onBack}
        rightContent="Independent SHAPE GRID Records"
      />

      {/* Unified Header + Segmented Tabs (matching POWER GRID PowerStatsScreen) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            <BarChart3 className="w-4 h-4" />
            <span>SHAPE GRID Career Analytics</span>
          </div>
          <h1 className={`mt-1 ${studioTokens.pageTitle}`}>Statistics & Vault</h1>
        </div>

        <div className={`${studioTokens.segmentedTrackCompact} text-xs self-start sm:self-auto`}>
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'records', label: 'Records' },
              { id: 'history', label: `History (${history.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {/* Top Tier: Player Level, Highest Form, Core Career Totals */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className={`lg:col-span-4 p-5 ${studioTokens.card} flex flex-col justify-between`}>
              <div>
                <div className={studioTokens.metricLabel}>Player Level</div>
                <div className="mt-1.5 flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                    {progress.level}
                  </span>
                  <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                    {progress.title}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Normalized from shape progression, board density, difficulty, and merge
                  efficiency.
                </p>
              </div>
              <div className="mt-5">
                <div className="flex justify-between text-xs font-mono-num text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>{progress.xp.toLocaleString()} XP</span>
                  <span>Next: {progress.xpForNextLevel.toLocaleString()} XP</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className={`lg:col-span-4 p-5 ${studioTokens.card} flex items-center gap-4`}>
              <div
                className={`w-20 h-20 ${studioTokens.inset} flex items-center justify-center p-2.5 shrink-0`}
              >
                <ShapeGlyph
                  level={stats.highestShapeEver}
                  style={style}
                  scaleInsideCell={false}
                  animated={!settings.reducedMotion}
                />
              </div>
              <div className="min-w-0">
                <div className={studioTokens.metricLabel}>Highest Shape Reached</div>
                <div className="mt-1 font-display text-2xl font-extrabold text-slate-950 dark:text-white truncate">
                  {highestDef.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {getTierLabel(highestDef.tier)} Tier · {stats.discoveredShapes.length} Forms
                  Forged
                </div>
              </div>
            </div>

            <div className={`lg:col-span-4 p-5 ${studioTokens.card} grid grid-cols-2 gap-4`}>
              <div>
                <div className={studioTokens.metricLabel}>Best Score</div>
                <div className="mt-1 text-xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                  {stats.bestScoreOverall.toLocaleString()}
                </div>
              </div>
              <div>
                <div className={studioTokens.metricLabel}>Total Score</div>
                <div className="mt-1 text-xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                  {stats.totalScoreCumulative.toLocaleString()}
                </div>
              </div>
              <div>
                <div className={studioTokens.metricLabel}>Best Efficiency</div>
                <div className="mt-1 text-lg font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
                  {Math.max(overallEfficiency, stats.bestEfficiencyEver)}%
                </div>
              </div>
              <div>
                <div className={studioTokens.metricLabel}>Total Games</div>
                <div className="mt-1 text-lg font-bold font-mono-num text-slate-900 dark:text-white">
                  {stats.gamesPlayed.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* 4 Personal KPI Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className={`p-4 ${studioTokens.cardCompact}`}>
              <div className={studioTokens.metricLabel}>Merges / Moves</div>
              <div className="mt-1.5 text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
                {stats.totalMerges.toLocaleString()} / {stats.totalMoves.toLocaleString()}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Avg efficiency {overallEfficiency}%
              </div>
            </div>

            <div className={`p-4 ${studioTokens.cardCompact}`}>
              <div className="flex items-center gap-1.5">
                <Grid3X3 className="w-3.5 h-3.5 text-indigo-500" />
                <span className={studioTokens.metricLabel}>Best Grid Config</span>
              </div>
              <div className="mt-1.5 text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
                {bestGridConfig ? `${bestGridConfig.rows} × ${bestGridConfig.cols}` : '—'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                {bestGridConfig ? `${bestGridConfig.bestScore.toLocaleString()} pts` : 'Play to record'}
              </div>
            </div>

            <div className={`p-4 ${studioTokens.cardCompact}`}>
              <div className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                <span className={studioTokens.metricLabel}>Total Badges</span>
              </div>
              <div className="mt-1.5 text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
                {badges.unlockedIds.length} / 50
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {Math.round((badges.unlockedIds.length / 50) * 100)}% complete
              </div>
            </div>

            <div className={`p-4 ${studioTokens.cardCompact}`}>
              <div className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span className={studioTokens.metricLabel}>Streak Record</span>
              </div>
              <div className="mt-1.5 text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
                {streaks.bestStreak} days
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                Current: {streaks.currentStreak}d · {streaks.activeDates.length} active
              </div>
            </div>
          </div>

          {/* Games by Difficulty */}
          <section className={`p-5 ${studioTokens.card} space-y-3.5`}>
            <h2 className={studioTokens.sectionTitle}>Games by Difficulty</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DIFFICULTY_LIST.map((d) => {
                const count = stats.difficultyPlays[d.id] ?? 0;
                const pct = Math.round((count / totalDifficultyPlays) * 100);
                return (
                  <div key={d.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {d.label}
                      </span>
                      <span className="font-mono-num text-slate-500 dark:text-slate-400">
                        {count} runs ({pct}%)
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
            </div>
          </section>

          {/* Discovered Shapes Vault */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <Layers className="w-4 h-4 text-indigo-500" />
              <span>Discovered Geometric Forms ({stats.discoveredShapes.length})</span>
            </div>
            <div className={`p-5 ${studioTokens.card}`}>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-3">
                {stats.discoveredShapes.map((lvl) => {
                  const def = getShapeDefinition(lvl, style);
                  return (
                    <div
                      key={lvl}
                      className={`flex flex-col items-center p-2.5 ${studioTokens.inset} text-center`}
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
        </div>
      )}

      {/* RECORDS TAB */}
      {tab === 'records' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>Personal Mode Records</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {modeCards.map(({ key, label }) => {
                const rec = stats.modesPlayed[key];
                const def = getShapeDefinition(rec.highestShape, style);
                return (
                  <div key={key} className={`p-4 ${studioTokens.cardCompact} space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-950 dark:text-white">
                        {label}
                      </span>
                      <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                        {rec.gamesPlayed} runs
                      </span>
                    </div>
                    <div className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                      {rec.bestScore.toLocaleString()}
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                      <div className="w-6 h-6 shrink-0">
                        <ShapeGlyph
                          level={rec.highestShape}
                          style={style}
                          scaleInsideCell={false}
                          animated={false}
                        />
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {def.name} · {rec.totalMerges.toLocaleString()} merges
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <Grid3X3 className="w-4 h-4 text-indigo-500" />
              <span>Per-Grid Dimension High Scores</span>
            </div>
            {gridConfigEntries.length === 0 ? (
              <div className={`p-8 ${studioTokens.card} text-center text-sm text-slate-500 dark:text-slate-400`}>
                Play any board dimension to start tracking per-grid high scores.
              </div>
            ) : (
              <div className={`${studioTokens.card} overflow-hidden`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Grid</th>
                        <th className="py-3 px-4 font-semibold">Best Score</th>
                        <th className="py-3 px-4 font-semibold">Highest Form</th>
                        <th className="py-3 px-4 font-semibold">Games Played</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                      {gridConfigEntries.map((entry) => {
                        const def = getShapeDefinition(entry.highestShape, style);
                        return (
                          <tr key={entry.key} className="text-slate-700 dark:text-slate-300">
                            <td className="py-3 px-4 font-mono-num font-bold text-slate-950 dark:text-white">
                              {entry.rows} × {entry.cols}
                            </td>
                            <td className="py-3 px-4 font-mono-num font-semibold text-indigo-600 dark:text-indigo-400">
                              {entry.bestScore.toLocaleString()}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <div className="w-5 h-5 shrink-0">
                                  <ShapeGlyph
                                    level={entry.highestShape}
                                    style={style}
                                    scaleInsideCell={false}
                                    animated={false}
                                  />
                                </div>
                                <span>{def.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono-num">{entry.gamesPlayed}</td>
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
      )}

      {/* HISTORY TAB */}
      {tab === 'history' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
            <History className="w-4 h-4 text-indigo-500" />
            <span>Recent Completed Games</span>
          </div>
          {history.length === 0 ? (
            <div className={`p-8 ${studioTokens.card} text-center text-sm text-slate-500 dark:text-slate-400`}>
              Completed runs will be archived locally here once you finish a board.
            </div>
          ) : (
            <div className={`${studioTokens.card} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Mode</th>
                      <th className="py-3 px-4 font-semibold">Grid</th>
                      <th className="py-3 px-4 font-semibold">Highest Form</th>
                      <th className="py-3 px-4 font-semibold">Score</th>
                      <th className="py-3 px-4 font-semibold">Efficiency</th>
                      <th className="py-3 px-4 font-semibold">XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {history.slice(0, 25).map((rec) => {
                      const def = getShapeDefinition(rec.highestShape, style);
                      return (
                        <tr key={rec.id} className="text-slate-700 dark:text-slate-300">
                          <td className="py-3 px-4 font-semibold capitalize">{rec.mode}</td>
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
                          <td className="py-3 px-4 font-mono-num font-bold text-slate-950 dark:text-white">
                            {rec.score.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-mono-num">{rec.efficiency}%</td>
                          <td className="py-3 px-4 font-mono-num font-semibold text-indigo-600 dark:text-indigo-400">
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
      )}
    </div>
  );
};
