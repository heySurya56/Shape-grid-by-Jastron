import React, { useMemo, useState } from 'react';
import type {
  BoardThemeId,
  DifficultyLevel,
  GameConfig,
  ProgressionStyle,
  ShapeGridSettings,
} from '../types';
import { DIFFICULTY_LIST, generateInitialBoard } from '../engine/boardEngine';
import { BOARD_THEME_LIST } from '../themes/themes';
import { ShapeBoard } from '../components/ShapeBoard';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition } from '../shapes/shapeEngine';
import { ArrowLeft, Play, RefreshCw, Sliders } from 'lucide-react';

interface YourWishScreenProps {
  settings: ShapeGridSettings;
  isDark: boolean;
  onBack: () => void;
  onLaunch: (config: GameConfig) => void;
}

const PRESETS: Array<{ label: string; rows: number; cols: number }> = [
  { label: '4 × 4', rows: 4, cols: 4 },
  { label: '5 × 5', rows: 5, cols: 5 },
  { label: '6 × 6', rows: 6, cols: 6 },
  { label: '7 × 7', rows: 7, cols: 7 },
  { label: '6 × 4', rows: 6, cols: 4 },
  { label: '8 × 5', rows: 8, cols: 5 },
];

const STYLES: Array<{ id: ProgressionStyle; label: string; desc: string }> = [
  { id: 'classic', label: 'Classic', desc: 'Circle → Square → Triangle → Diamond...' },
  { id: 'crystalline', label: 'Crystalline', desc: 'Gemstone facets & polyhedra lead' },
  { id: 'botanical', label: 'Botanical', desc: 'Organic petals, lotus & rosettes lead' },
  { id: 'celestial', label: 'Celestial', desc: 'Crescent, stars & astrolabes lead' },
];

export const YourWishScreen: React.FC<YourWishScreenProps> = ({
  settings,
  isDark,
  onBack,
  onLaunch,
}) => {
  const [rows, setRows] = useState(5);
  const [cols, setCols] = useState(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('strategist');
  const [mergeCount, setMergeCount] = useState(2);
  const [startingShapes, setStartingShapes] = useState<number[]>([1, 2]);
  const [initialTileCount, setInitialTileCount] = useState(5);
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>(settings.defaultBoardTheme);
  const [progressionStyle, setProgressionStyle] = useState<ProgressionStyle>(
    settings.defaultProgressionStyle
  );
  const [endlessGoal, setEndlessGoal] = useState(false);
  const [targetShapeLevel, setTargetShapeLevel] = useState(10);
  const [allowUndo, setAllowUndo] = useState(true);
  const [showEvolutionStrip, setShowEvolutionStrip] = useState(settings.showEvolutionStrip);
  const [previewSalt, setPreviewSalt] = useState(0);

  const maxInitialTiles = Math.max(2, rows * cols - Math.max(3, mergeCount));
  const clampedInitialTiles = Math.min(maxInitialTiles, Math.max(2, initialTileCount));

  const maxSupportedMerge = Math.min(5, Math.max(2, Math.max(rows, cols)));
  const safeMergeCount = Math.min(maxSupportedMerge, mergeCount);

  const config: GameConfig = useMemo(
    () => ({
      mode: 'wish',
      rows,
      cols,
      difficulty,
      mergeCount: safeMergeCount,
      startingShapes: startingShapes.length > 0 ? [...startingShapes].sort((a, b) => a - b) : [1],
      initialTileCount: clampedInitialTiles,
      boardTheme,
      progressionStyle,
      targetShapeLevel: endlessGoal ? null : targetShapeLevel,
      allowUndo,
      showEvolutionStrip,
      challengeLabel: endlessGoal
        ? 'Custom Endless'
        : `Forge ${getShapeDefinition(targetShapeLevel, progressionStyle).name}`,
    }),
    [
      rows,
      cols,
      difficulty,
      safeMergeCount,
      startingShapes,
      clampedInitialTiles,
      boardTheme,
      progressionStyle,
      endlessGoal,
      targetShapeLevel,
      allowUndo,
      showEvolutionStrip,
    ]
  );

  const previewTiles = useMemo(() => {
    void previewSalt;
    return generateInitialBoard(config);
  }, [config, previewSalt]);

  const toggleStartingShape = (lvl: number) => {
    setStartingShapes((prev) => {
      if (prev.includes(lvl)) {
        if (prev.length === 1) return prev; // Keep at least one starting shape
        return prev.filter((x) => x !== lvl);
      }
      return [...prev, lvl].sort((a, b) => a - b);
    });
  };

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
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Sliders className="w-3.5 h-3.5" />
          <span>Custom Studio</span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Full Customizer Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
              Your Wish
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Design every dimension, merge rule, starting shape pool, and visual theme.
            </p>
          </div>

          {/* Dimensions */}
          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Board Dimensions
              </h2>
              <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                {rows} rows × {cols} cols ({rows * cols} cells)
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const active = rows === p.rows && cols === p.cols;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setRows(p.rows);
                      setCols(p.cols);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono-num transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-400">Rows</span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">{rows}</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={rows}
                  onChange={(e) => setRows(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-400">Columns</span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">{cols}</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={cols}
                  onChange={(e) => setCols(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          </section>

          {/* Rules: Difficulty, Merge Count, Initial Tiles */}
          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                Difficulty
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DIFFICULTY_LIST.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      difficulty === d.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{d.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        difficulty === d.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {d.tagline}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <h3 className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                  Merge Count (Identical Shapes to Evolve)
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 3, 4, 5].map((cnt) => {
                    const disabled = cnt > maxSupportedMerge;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        disabled={disabled}
                        onClick={() => setMergeCount(cnt)}
                        className={`py-2 rounded-xl text-sm font-semibold font-mono-num transition-colors ${
                          disabled
                            ? 'opacity-35 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400'
                            : safeMergeCount === cnt
                              ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950 cursor-pointer'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer'
                        }`}
                      >
                        {cnt}×
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-slate-600 dark:text-slate-400">Initial Tile Count</span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {clampedInitialTiles}
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={maxInitialTiles}
                  value={clampedInitialTiles}
                  onChange={(e) => setInitialTileCount(Number(e.target.value))}
                  className="w-full accent-indigo-600 mt-1"
                />
              </div>
            </div>

            {/* Visual Starting Shapes Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Starting Shapes Pool
                </span>
                <span className="text-xs text-slate-400">Select one or more</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((lvl) => {
                  const def = getShapeDefinition(lvl, progressionStyle);
                  const selected = startingShapes.includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => toggleStartingShape(lvl)}
                      className={`p-2.5 rounded-xl flex flex-col items-center gap-1.5 border transition-all cursor-pointer ${
                        selected
                          ? 'bg-indigo-500/10 border-indigo-500 text-slate-950 dark:text-white'
                          : 'bg-slate-100/70 dark:bg-slate-800/70 border-transparent text-slate-500 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div className="w-8 h-8">
                        <ShapeGlyph
                          level={lvl}
                          style={progressionStyle}
                          scaleInsideCell={false}
                          animated={false}
                        />
                      </div>
                      <span className="text-[11px] font-medium truncate max-w-full">{def.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Visual Identity: Theme, Style & Preferences */}
          <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                Board Theme
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {BOARD_THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBoardTheme(t.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      boardTheme === t.id
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex gap-1 mb-2">
                      {t.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full border border-black/10"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {t.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                Shape Progression Style
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setProgressionStyle(st.id)}
                    className={`p-3 rounded-xl text-left transition-colors cursor-pointer ${
                      progressionStyle === st.id
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{st.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 line-clamp-1 ${
                        progressionStyle === st.id
                          ? 'text-slate-300 dark:text-slate-600'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {st.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Gameplay Preferences */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 cursor-pointer">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Allow Undo
                </span>
                <input
                  type="checkbox"
                  checked={allowUndo}
                  onChange={(e) => setAllowUndo(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 cursor-pointer">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Evolution Strip
                </span>
                <input
                  type="checkbox"
                  checked={showEvolutionStrip}
                  onChange={(e) => setShowEvolutionStrip(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 cursor-pointer">
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Endless Goal
                </span>
                <input
                  type="checkbox"
                  checked={endlessGoal}
                  onChange={(e) => setEndlessGoal(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>
            </div>

            {!endlessGoal && (
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-400">Victory Milestone Form</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {getShapeDefinition(targetShapeLevel, progressionStyle).name}
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={20}
                  value={targetShapeLevel}
                  onChange={(e) => setTargetShapeLevel(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            )}
          </section>
        </div>

        {/* Right: Sticky Live Preview & Launch CTA */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-4">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Live Board Preview
            </span>
            <button
              type="button"
              onClick={() => setPreviewSalt((s) => s + 1)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Shuffle Preview</span>
            </button>
          </div>

          <ShapeBoard
            rows={rows}
            cols={cols}
            tiles={previewTiles}
            themeId={boardTheme}
            progressionStyle={progressionStyle}
            isDark={isDark}
            reducedMotion={settings.reducedMotion}
            interactive={false}
            compact
            maxWidthPx={320}
            maxHeightPx={340}
          />

          <div className="mt-5 w-full space-y-1.5 text-xs text-slate-500 dark:text-slate-400 text-center">
            <div className="font-semibold text-slate-900 dark:text-white text-sm">
              {rows} × {cols} · {safeMergeCount}-Shape Merge · {DIFFICULTY_LIST.find((d) => d.id === difficulty)?.label}
            </div>
            <div>{config.challengeLabel}</div>
          </div>

          <button
            type="button"
            onClick={() => onLaunch(config)}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Custom Game</span>
          </button>
        </div>
      </div>
    </div>
  );
};
