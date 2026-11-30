import React, { useState } from 'react';
import type { RandomBounds, ShapeGridSettings } from '../types';
import {
  generateRandomGame,
  normalizeRandomBounds,
  type GeneratedRandomSetup,
} from '../engine/randomGenerator';
import { DIFFICULTY_PROFILES } from '../engine/boardEngine';
import { BOARD_THEMES } from '../themes/themes';
import { ShapeBoard } from '../components/ShapeBoard';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition } from '../shapes/shapeEngine';
import { ArrowLeft, Dices, Play, RefreshCw, SlidersHorizontal } from 'lucide-react';

interface RandomScreenProps {
  settings: ShapeGridSettings;
  isDark: boolean;
  onBack: () => void;
  onUpdateBounds: (bounds: RandomBounds) => void;
  onRerollSound: () => void;
  onLaunch: (setup: GeneratedRandomSetup) => void;
}

export const RandomScreen: React.FC<RandomScreenProps> = ({
  settings,
  isDark,
  onBack,
  onUpdateBounds,
  onRerollSound,
  onLaunch,
}) => {
  const [bounds, setBounds] = useState<RandomBounds>(() =>
    normalizeRandomBounds(settings.randomBounds)
  );
  const [showBoundsPanel, setShowBoundsPanel] = useState(false);
  const [setup, setSetup] = useState<GeneratedRandomSetup>(() => generateRandomGame(bounds));

  const handleReroll = (nextBounds?: RandomBounds) => {
    const activeBounds = normalizeRandomBounds(nextBounds ?? bounds);
    setSetup(generateRandomGame(activeBounds));
    onRerollSound();
  };

  const updateBound = (patch: Partial<RandomBounds>) => {
    const next = normalizeRandomBounds({ ...bounds, ...patch });
    setBounds(next);
    onUpdateBounds(next);
    setSetup(generateRandomGame(next));
  };

  const { config, initialTiles } = setup;
  const diffProfile = DIFFICULTY_PROFILES[config.difficulty];
  const themeDef = BOARD_THEMES[config.boardTheme];
  const targetDef = config.targetShapeLevel
    ? getShapeDefinition(config.targetShapeLevel, config.progressionStyle)
    : null;

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-8 py-6 flex flex-col">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => setShowBoundsPanel((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900/[0.04] dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Dimension Bounds</span>
        </button>
      </div>

      {/* Optional Dimension Range Configuration Panel */}
      {showBoundsPanel && (
        <div className="mt-4 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Random Grid Dimension Range (Always enforces Rows &gt; Columns)
            </span>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
              Rows {bounds.minRows}–{bounds.maxRows} · Cols {bounds.minCols}–{bounds.maxCols}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Min Rows ({bounds.minRows})
              </label>
              <input
                type="range"
                min={4}
                max={9}
                value={bounds.minRows}
                onChange={(e) => updateBound({ minRows: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Max Rows ({bounds.maxRows})
              </label>
              <input
                type="range"
                min={5}
                max={10}
                value={bounds.maxRows}
                onChange={(e) => updateBound({ maxRows: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Min Cols ({bounds.minCols})
              </label>
              <input
                type="range"
                min={3}
                max={7}
                value={bounds.minCols}
                onChange={(e) => updateBound({ minCols: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Max Cols ({bounds.maxCols})
              </label>
              <input
                type="range"
                min={3}
                max={8}
                value={bounds.maxCols}
                onChange={(e) => updateBound({ maxCols: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
          </div>
        </div>
      )}

      <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center flex-1">
        {/* Left: Generated Configuration Details */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400">
              <Dices className="w-4 h-4" />
              <span>Tall Rectangular Generator · Rows &gt; Columns</span>
            </div>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
              Random Challenge
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Every generated board is guaranteed playable with randomized tall dimensions, merge rules, palette, and starting arrangement.
            </p>
          </div>

          {/* Generated Spec Sheet */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Board Dimensions</div>
              <div className="mt-1 text-xl font-bold font-mono-num text-slate-950 dark:text-white">
                {config.rows} × {config.cols}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {config.rows} rows &gt; {config.cols} cols
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Difficulty</div>
              <div className="mt-1 text-xl font-bold text-slate-950 dark:text-white">
                {diffProfile.label}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {diffProfile.tagline}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Merge Rule</div>
              <div className="mt-1 text-lg font-bold text-slate-950 dark:text-white">
                {config.mergeCount} Identical
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {initialTiles.length} initial tiles placed
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Theme & Style</div>
              <div className="mt-1 text-base font-bold text-slate-950 dark:text-white truncate">
                {themeDef.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                {config.progressionStyle} progression
              </div>
            </div>
          </div>

          {/* Starting Shapes & Target Challenge Row */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">Starting Shapes</div>
              <div className="flex items-center gap-2">
                {config.startingShapes.map((lvl) => (
                  <div
                    key={lvl}
                    title={getShapeDefinition(lvl, config.progressionStyle).name}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-1.5"
                  >
                    <ShapeGlyph
                      level={lvl}
                      style={config.progressionStyle}
                      scaleInsideCell={false}
                      animated={false}
                    />
                  </div>
                ))}
              </div>
            </div>

            {targetDef && config.targetShapeLevel && (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Challenge Target</div>
                  <div className="text-sm font-semibold text-slate-950 dark:text-white">
                    {targetDef.name}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center p-1.5">
                  <ShapeGlyph
                    level={config.targetShapeLevel}
                    style={config.progressionStyle}
                    scaleInsideCell={false}
                    animated={!settings.reducedMotion}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions: Reroll + Play */}
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleReroll()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reroll</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunch(setup)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Play Generated Board</span>
            </button>
          </div>
        </div>

        {/* Right: Exact Generated Board Preview */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Starting Board Layout Preview
            </div>
            <ShapeBoard
              key={setup.seedId}
              rows={config.rows}
              cols={config.cols}
              tiles={initialTiles}
              themeId={config.boardTheme}
              progressionStyle={config.progressionStyle}
              isDark={isDark}
              reducedMotion={settings.reducedMotion}
              interactive={false}
              compact
              maxWidthPx={310}
              maxHeightPx={420}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
