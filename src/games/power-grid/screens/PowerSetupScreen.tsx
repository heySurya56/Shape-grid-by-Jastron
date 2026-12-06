import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Infinity as InfinityIcon, Play, Sparkles, Trophy } from 'lucide-react';
import type { ConfigHighScoreRecord, PowerConfig, PowerDifficulty } from '../types';
import {
  formatScoreValue,
  getDefaultTargetExponent,
  getProgressionPreview,
} from '../engine/bigIntMath';
import {
  BASE_PRESETS,
  buildConfigKey,
  getRecommendedInitialCount,
  GRID_PRESETS,
  POWER_DIFFICULTY_LIST,
  validatePowerConfig,
} from '../engine/powerEngine';

interface PowerSetupScreenProps {
  initialConfig: PowerConfig;
  configRecords: Record<string, ConfigHighScoreRecord>;
  onStart: (config: PowerConfig) => void;
  onBack: () => void;
}

const RECTANGULAR_PRESETS = [
  { rows: 3, cols: 5, label: '3 × 5' },
  { rows: 4, cols: 6, label: '4 × 6' },
  { rows: 5, cols: 7, label: '5 × 7' },
  { rows: 3, cols: 8, label: '3 × 8' },
  { rows: 6, cols: 7, label: '6 × 7' },
];

export const PowerSetupScreen: React.FC<PowerSetupScreenProps> = ({
  initialConfig,
  configRecords,
  onStart,
  onBack,
}) => {
  const [baseInput, setBaseInput] = useState<string>(String(initialConfig.base));
  const [rows, setRows] = useState<number>(initialConfig.rows);
  const [cols, setCols] = useState<number>(initialConfig.cols);
  const [mergeCount, setMergeCount] = useState<number>(initialConfig.mergeCount);
  const [startingExponent, setStartingExponent] = useState<number>(initialConfig.startingExponent);
  const [difficulty, setDifficulty] = useState<PowerDifficulty>(initialConfig.difficulty);
  const [initialTileCount, setInitialTileCount] = useState<number>(initialConfig.initialTileCount);
  const [endlessMode, setEndlessMode] = useState<boolean>(initialConfig.targetExponent === null);

  const parsedBase = Number(baseInput);
  const maxAllowedMerge = Math.max(2, Math.min(6, Math.max(rows, cols)));
  const maxInitialTiles = Math.max(2, rows * cols - 1);

  const validation = useMemo(() => {
    const targetExp = endlessMode
      ? null
      : getDefaultTargetExponent(
          Number.isInteger(parsedBase) && parsedBase >= 2 ? parsedBase : 2,
          startingExponent
        );
    return validatePowerConfig({
      base: parsedBase,
      rows,
      cols,
      mergeCount,
      startingExponent,
      initialTileCount,
      difficulty,
      targetExponent: targetExp,
      modeLabel: endlessMode ? 'endless' : 'custom',
    });
  }, [parsedBase, rows, cols, mergeCount, startingExponent, initialTileCount, difficulty, endlessMode]);

  const previewSequence = useMemo(
    () => getProgressionPreview(validation.sanitized.base, validation.sanitized.startingExponent, 6),
    [validation.sanitized.base, validation.sanitized.startingExponent]
  );

  const startingOptions = useMemo(
    () => getProgressionPreview(validation.sanitized.base, 1, 5),
    [validation.sanitized.base]
  );

  const activeConfigKey = buildConfigKey(validation.sanitized);
  const existingRecord = configRecords[activeConfigKey];

  const handleGridChange = (nextRows: number, nextCols: number) => {
    setRows(nextRows);
    setCols(nextCols);
    const nextMaxMerge = Math.max(2, Math.min(6, Math.max(nextRows, nextCols)));
    if (mergeCount > nextMaxMerge) setMergeCount(nextMaxMerge);
    const nextMaxInit = Math.max(2, nextRows * nextCols - 1);
    const recommended = getRecommendedInitialCount(nextRows, nextCols, difficulty);
    setInitialTileCount(Math.min(nextMaxInit, recommended));
  };

  const handleDifficultyChange = (nextDiff: PowerDifficulty) => {
    setDifficulty(nextDiff);
    setInitialTileCount(getRecommendedInitialCount(rows, cols, nextDiff));
  };

  const handleLaunch = () => {
    if (!validation.valid) return;
    onStart(validation.sanitized);
  };

  return (
    <div className="min-h-[100dvh] max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-14">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>POWER GRID Home</span>
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
          Base {validation.sanitized.base} · {rows}×{cols} · {mergeCount}× Merge
        </div>
      </div>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
          Custom Game Setup
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure any positive integer base, rectangular dimensions, merge count, starting value, and tactical difficulty.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Number Base */}
          <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                1. Power Base (B &gt; 1)
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Each merge multiplies by <strong className="font-mono-num">B</strong>
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {BASE_PRESETS.map((b) => {
                const selected = baseInput === String(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBaseInput(String(b))}
                    className={`py-2.5 rounded-xl text-sm font-bold font-mono-num transition-colors cursor-pointer ${
                      selected
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
              <input
                type="number"
                min={2}
                max={9999}
                step={1}
                aria-label="Custom integer base"
                value={baseInput}
                onChange={(e) => setBaseInput(e.target.value)}
                placeholder="Custom"
                className="px-3 py-2 rounded-xl text-sm font-mono-num font-bold text-center bg-slate-100 dark:bg-[#0B0F17] border border-slate-300 dark:border-white/15 text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Live Progression Preview */}
            <div className="pt-1">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                Live Tile Progression (Base {validation.sanitized.base})
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {previewSequence.map((item, idx) => (
                  <React.Fragment key={item.exponent}>
                    <div
                      title={`Exact: ${item.exact}`}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.06] font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100"
                    >
                      {item.label}
                    </div>
                    {idx < previewSequence.length - 1 && (
                      <span className="text-xs text-slate-400">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Grid Dimensions */}
          <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
                2. Board Dimensions
              </h2>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {rows} × {cols} ({rows * cols} cells{rows !== cols ? ' · Rectangular' : ''})
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {GRID_PRESETS.map((g) => {
                const active = rows === g.rows && cols === g.cols;
                return (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => handleGridChange(g.rows, g.cols)}
                    className={`py-2.5 rounded-xl text-xs font-bold font-mono-num cursor-pointer transition-colors ${
                      active
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>

            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                Rectangular Layouts
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {RECTANGULAR_PRESETS.map((g) => {
                  const active = rows === g.rows && cols === g.cols;
                  return (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => handleGridChange(g.rows, g.cols)}
                      className={`py-2 rounded-xl text-xs font-semibold font-mono-num cursor-pointer transition-colors ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-400">Rows (2–10)</span>
                  <span className="font-mono-num font-bold text-slate-950 dark:text-white">{rows}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  value={rows}
                  onChange={(e) => handleGridChange(Number(e.target.value), cols)}
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-400">Columns (2–10)</span>
                  <span className="font-mono-num font-bold text-slate-950 dark:text-white">{cols}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  value={cols}
                  onChange={(e) => handleGridChange(rows, Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>
          </section>

          {/* 3. Merge Count & Starting Tiles */}
          <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
              3. Merge Count & Starting Board
            </h2>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-slate-600 dark:text-slate-400">
                  Identical tiles required to merge (K)
                </span>
                <span className="font-mono-num text-amber-600 dark:text-amber-400 font-semibold">
                  {mergeCount}× V → V × {validation.sanitized.base}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[2, 3, 4, 5, 6].map((k) => {
                  const disabled = k > maxAllowedMerge;
                  return (
                    <button
                      key={k}
                      type="button"
                      disabled={disabled}
                      onClick={() => setMergeCount(k)}
                      className={`py-2.5 rounded-xl text-xs font-bold font-mono-num transition-colors ${
                        disabled
                          ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-white/[0.04]'
                          : mergeCount === k
                            ? 'bg-amber-500 text-slate-950 cursor-pointer'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10 cursor-pointer'
                      }`}
                    >
                      {k}×
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                  Starting Tile Value
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {startingOptions.map((opt) => (
                    <button
                      key={opt.exponent}
                      type="button"
                      title={`Exact: ${opt.exact}`}
                      onClick={() => setStartingExponent(opt.exponent)}
                      className={`py-2 rounded-xl text-[11px] font-bold font-mono-num truncate px-1 cursor-pointer ${
                        startingExponent === opt.exponent
                          ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-slate-600 dark:text-slate-400">Initial Tile Count</span>
                  <span className="font-mono-num font-bold text-slate-950 dark:text-white">
                    {initialTileCount} / {maxInitialTiles}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={maxInitialTiles}
                  value={Math.min(maxInitialTiles, initialTileCount)}
                  onChange={(e) => setInitialTileCount(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            {/* Target Milestone Toggle */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
              <div className="text-xs">
                <div className="font-semibold text-slate-900 dark:text-white">Victory Milestone</div>
                <div className="text-slate-500 dark:text-slate-400">
                  {endlessMode
                    ? 'Endless mode — play until no moves remain.'
                    : `Celebrates at step ${validation.sanitized.targetExponent}, with Continue Endless option.`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEndlessMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0 ${
                  endlessMode
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-100 dark:bg-white/[0.08] text-slate-800 dark:text-slate-200'
                }`}
              >
                <InfinityIcon className="w-3.5 h-3.5" />
                <span>{endlessMode ? 'Endless' : 'Milestone'}</span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Difficulty + Live Summary & Launch */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
              4. Difficulty Level
            </h2>
            <div className="space-y-2.5">
              {POWER_DIFFICULTY_LIST.map((d) => {
                const selected = difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleDifficultyChange(d.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 border-transparent shadow-md'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/[0.08] hover:border-amber-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold">{d.label}</span>
                      <span className="text-[11px] font-mono-num font-semibold opacity-80">
                        {d.xpMultiplier.toFixed(2).replace(/\.00$/, '')}× Score & XP
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        selected ? 'text-slate-300 dark:text-slate-700' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {d.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Config Personal Best + Validation + Launch CTA */}
          <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Personal Best for This Exact Setup</span>
              </div>
            </div>

            {existingRecord ? (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.05] p-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Score</div>
                  <div className="font-mono-num text-base font-bold text-slate-950 dark:text-white mt-0.5">
                    {formatScoreValue(existingRecord.bestScoreStr).label}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.05] p-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Peak Step</div>
                  <div className="font-mono-num text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    {existingRecord.base}^{existingRecord.highestExponent}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.04] p-3 text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-2 w-full">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Uncharted configuration — set the very first record!</span>
              </div>
            )}

            {!validation.valid && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-3 space-y-1">
                {validation.errors.map((err) => (
                  <div key={err} className="flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleLaunch}
              className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start POWER GRID</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
