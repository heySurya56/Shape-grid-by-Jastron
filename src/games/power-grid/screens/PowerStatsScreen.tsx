import React, { useMemo, useState } from 'react';
import { ArrowLeft, Clock, Grid2x2, History, Trophy } from 'lucide-react';
import type {
  CompletedPowerRun,
  ConfigHighScoreRecord,
  PowerBadgeState,
  PowerPlayerProgress,
  PowerStats,
  PowerStreakData,
} from '../types';
import { POWER_BADGES } from '../engine/badges';
import { compareBigIntStr, formatScoreValue, formatTileValue } from '../engine/bigIntMath';
import { POWER_DIFFICULTY_LIST, POWER_DIFFICULTY_PROFILES } from '../engine/powerEngine';
import { getEffectiveCurrentStreak } from '../engine/streaks';

interface PowerStatsScreenProps {
  stats: PowerStats;
  progress: PowerPlayerProgress;
  badges: PowerBadgeState;
  streaks: PowerStreakData;
  configRecords: Record<string, ConfigHighScoreRecord>;
  history: CompletedPowerRun[];
  onBack: () => void;
}

type StatsTab = 'overview' | 'configs' | 'history';

export const PowerStatsScreen: React.FC<PowerStatsScreenProps> = ({
  stats,
  progress,
  badges,
  streaks,
  configRecords,
  history,
  onBack,
}) => {
  const [tab, setTab] = useState<StatsTab>('overview');

  const liveStreak = getEffectiveCurrentStreak(streaks);
  const badgePct = Math.round((badges.unlockedIds.length / POWER_BADGES.length) * 100);

  const sortedConfigRecords = useMemo(() => {
    return Object.values(configRecords).sort((a, b) =>
      compareBigIntStr(b.bestScoreStr, a.bestScoreStr)
    );
  }, [configRecords]);

  const sortedBaseStats = useMemo(() => {
    return Object.values(stats.bestByBase).sort((a, b) => a.base - b.base);
  }, [stats.bestByBase]);

  const sortedGridStats = useMemo(() => {
    return Object.values(stats.bestByGridSize).sort((a, b) => b.gamesPlayed - a.gamesPlayed);
  }, [stats.bestByGridSize]);

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-14">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>POWER GRID Home</span>
        </button>

        <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-white/[0.06] p-1 text-xs">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'configs', label: `Records (${sortedConfigRecords.length})` },
              { id: 'history', label: `History (${history.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
          Statistics & Personal Records
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Every configuration combination — base, rows, columns, merge count, and difficulty — tracks its own independent high score.
        </p>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {/* Primary Lifetime KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Highest Score', val: formatScoreValue(stats.highestScoreStr).label, accent: true },
              {
                label: 'Highest Tile',
                val: stats.highestTileValueStr !== '0' ? formatTileValue(stats.highestTileValueStr).label : '—',
                accent: true,
              },
              { label: 'Player Level', val: `Lv. ${progress.level}`, sub: progress.title },
              { label: 'Badge Completion', val: `${badgePct}%`, sub: `${badges.unlockedIds.length} / 50` },
              { label: 'Games Played', val: stats.totalGamesPlayed.toLocaleString(), sub: `${stats.totalCompletedValidGames} valid completed` },
              { label: 'Total Merges', val: stats.totalMerges.toLocaleString() },
              { label: 'Total Moves', val: stats.totalMoves.toLocaleString() },
              { label: 'Active Days', val: `${streaks.activeDates.length}`, sub: `${liveStreak}d cur · ${streaks.bestStreak}d best` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-4"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                <div
                  className={`font-mono-num text-xl font-extrabold mt-1 truncate ${
                    item.accent ? 'text-amber-600 dark:text-amber-400' : 'text-slate-950 dark:text-white'
                  }`}
                >
                  {item.val}
                </div>
                {item.sub && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {item.sub}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Best by Difficulty */}
          <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
              Best by Difficulty
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {POWER_DIFFICULTY_LIST.map((d) => {
                const rec = stats.bestByDifficulty[d.id];
                return (
                  <div
                    key={d.id}
                    className="rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-slate-950 dark:text-white">
                        {d.label}
                      </span>
                      <span className="text-[11px] font-mono-num text-slate-500">{rec.gamesPlayed} runs</span>
                    </div>
                    <div className="font-mono-num text-lg font-extrabold text-amber-600 dark:text-amber-400">
                      {formatScoreValue(rec.bestScoreStr).label}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Peak Step <strong className="font-mono-num">{rec.highestExponent || '—'}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Best by Base & Best by Grid Size */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Best by Number Base
              </h2>
              {sortedBaseStats.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No base stats recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {sortedBaseStats.map((b) => (
                    <div
                      key={b.base}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04]"
                    >
                      <div>
                        <div className="font-mono-num text-sm font-bold text-slate-950 dark:text-white">
                          Base {b.base}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {b.gamesPlayed} games · Peak {b.base}^{b.highestExponent}
                        </div>
                      </div>
                      <div className="font-mono-num text-sm font-bold text-amber-600 dark:text-amber-400">
                        {formatScoreValue(b.bestScoreStr).label}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                Best by Grid Size
              </h2>
              {sortedGridStats.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No grid stats recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {sortedGridStats.map((g) => (
                    <div
                      key={g.gridKey}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.04]"
                    >
                      <div className="flex items-center gap-2.5">
                        <Grid2x2 className="w-4 h-4 text-slate-400" />
                        <div>
                          <div className="font-mono-num text-sm font-bold text-slate-950 dark:text-white">
                            {g.rows} × {g.cols}
                            {g.rows !== g.cols ? ' (Rect)' : ''}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {g.gamesPlayed} games · Peak Step {g.highestExponent}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-sm font-bold text-amber-600 dark:text-amber-400">
                        {formatScoreValue(g.bestScoreStr).label}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'configs' && (
        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Per-Configuration High Scores</span>
          </div>
          {sortedConfigRecords.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Play a game to record your first configuration high score.
            </p>
          ) : (
            <div className="space-y-2">
              {sortedConfigRecords.map((rec) => {
                const tileFmt = formatTileValue(rec.highestTileValueStr, rec.base, rec.highestExponent);
                return (
                  <div
                    key={rec.configKey}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.06]"
                  >
                    <div>
                      <div className="font-mono-num text-sm font-bold text-slate-950 dark:text-white">
                        Base {rec.base} · {rec.rows}×{rec.cols} · {rec.mergeCount}× Merge ·{' '}
                        {POWER_DIFFICULTY_PROFILES[rec.difficulty].label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Peak Tile <strong className="font-mono-num">{tileFmt.label}</strong> ({rec.base}^{rec.highestExponent}) ·{' '}
                        {rec.gamesPlayed} {rec.gamesPlayed === 1 ? 'run' : 'runs'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-lg font-extrabold text-amber-600 dark:text-amber-400">
                        {formatScoreValue(rec.bestScoreStr).label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(rec.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === 'history' && (
        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <History className="w-4 h-4 text-sky-500" />
            <span>Recent Completed Runs (IndexedDB)</span>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              Completed games appear here with full BigInt scores, duration, and configuration details.
            </p>
          ) : (
            <div className="space-y-2">
              {history.map((run) => {
                const tileFmt = formatTileValue(
                  run.highestTileValueStr,
                  run.config.base,
                  run.highestExponent
                );
                return (
                  <div
                    key={run.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-50 dark:bg-white/[0.04]"
                  >
                    <div>
                      <div className="font-mono-num text-sm font-bold text-slate-950 dark:text-white">
                        Base {run.config.base} · {run.config.rows}×{run.config.cols} · {run.config.mergeCount}× ·{' '}
                        {POWER_DIFFICULTY_PROFILES[run.config.difficulty].label}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span>Peak {tileFmt.label}</span>
                        <span>·</span>
                        <span>{run.moves} moves</span>
                        <span>·</span>
                        <span>{run.merges} merges</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {Math.floor(run.durationSeconds / 60)}m {run.durationSeconds % 60}s
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-base font-extrabold text-amber-600 dark:text-amber-400">
                        {formatScoreValue(run.scoreStr).label}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(run.completedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
