import React, { useState } from 'react';
import type {
  DifficultyLevel,
  SavedSession,
  ShapeGridSettings,
  ShapeGridStats,
} from '../types';
import { DIFFICULTY_LIST } from '../engine/boardEngine';
import { ShapeBoard } from '../components/ShapeBoard';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition, getTierLabel } from '../shapes/shapeEngine';
import { StudioSubHeader } from '../../../shared/ui/StudioComponents';
import { getPrimaryBtnClass, studioTokens } from '../../../shared/ui/tokens';
import { Infinity as InfinityIcon, Play, RotateCcw } from 'lucide-react';

interface UnlimitedScreenProps {
  settings: ShapeGridSettings;
  isDark: boolean;
  stats: ShapeGridStats;
  savedSession: SavedSession | null;
  onBack: () => void;
  onContinue: () => void;
  onStartNew: (size: number, difficulty: DifficultyLevel) => void;
}

const GRID_OPTIONS = [4, 5, 6, 7];

export const UnlimitedScreen: React.FC<UnlimitedScreenProps> = ({
  settings,
  isDark,
  stats,
  savedSession,
  onBack,
  onContinue,
  onStartNew,
}) => {
  const [gridSize, setGridSize] = useState(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('strategist');

  const record = stats.modesPlayed.unlimited;
  const style = settings.defaultProgressionStyle;
  const highestDef = getShapeDefinition(record.highestShape, style);
  const canContinue = Boolean(savedSession && !savedSession.isGameOver && savedSession.moves > 0);
  const savedHighestDef = savedSession
    ? getShapeDefinition(savedSession.highestShape, savedSession.config.progressionStyle)
    : null;

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto px-4 sm:px-8 studio-safe-y studio-screen-enter flex flex-col">
      <StudioSubHeader
        backLabel="SHAPE GRID Home"
        onBack={onBack}
        rightContent="Endless Progression · Auto-Saved"
      />

      <div className="mt-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
          <InfinityIcon className="w-4 h-4" />
          <span>No Final Target</span>
        </div>
        <h1 className={`mt-1 ${studioTokens.pageTitle}`}>Unlimited Mode</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Merge endlessly through 54 curated forms and into infinite procedurally synthesized
          geometric artifacts. Your active run auto-saves on every move and keeps records strictly
          separate from other modes.
        </p>
      </div>

      {/* Independent Unlimited Records */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className={`p-5 ${studioTokens.cardCompact}`}>
          <div className={studioTokens.metricLabel}>Unlimited Best Score</div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
            {record.bestScore.toLocaleString()}
          </div>
        </div>
        <div className={`p-5 ${studioTokens.cardCompact} flex items-center gap-3.5`}>
          <div className="w-12 h-12 shrink-0">
            <ShapeGlyph
              level={record.highestShape}
              style={style}
              scaleInsideCell={false}
              animated={!settings.reducedMotion}
            />
          </div>
          <div className="min-w-0">
            <div className={studioTokens.metricLabel}>Highest Form Reached</div>
            <div className="text-base font-bold text-slate-950 dark:text-white truncate mt-0.5">
              {highestDef.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {getTierLabel(highestDef.tier)} Tier
            </div>
          </div>
        </div>
        <div className={`p-5 ${studioTokens.cardCompact}`}>
          <div className={studioTokens.metricLabel}>Unlimited Lifetime Merges</div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
            {record.totalMerges.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Continue Saved Run OR Launch New Endless Run */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {canContinue && savedSession && (
          <div
            className={`lg:col-span-5 p-6 ${studioTokens.card} border-indigo-400/50 dark:border-indigo-500/40 flex flex-col items-center text-center`}
          >
            <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Unfinished Endless Run
            </div>
            <div className="mt-4">
              <ShapeBoard
                rows={savedSession.config.rows}
                cols={savedSession.config.cols}
                tiles={savedSession.tiles}
                themeId={savedSession.config.boardTheme}
                progressionStyle={savedSession.config.progressionStyle}
                isDark={isDark}
                reducedMotion={settings.reducedMotion}
                interactive={false}
                compact
                maxWidthPx={230}
                maxHeightPx={230}
              />
            </div>
            <div className="mt-4 text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <div className="font-mono-num text-base font-extrabold text-slate-950 dark:text-white">
                {savedSession.score.toLocaleString()} pts
              </div>
              <div>
                {savedSession.config.rows} × {savedSession.config.cols} · {savedHighestDef?.name} ·{' '}
                <span className="font-mono-num">{savedSession.moves}</span> moves
              </div>
            </div>
            <button
              type="button"
              onClick={onContinue}
              className={`mt-5 w-full px-5 py-3.5 ${getPrimaryBtnClass('shape')}`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Continue Game</span>
            </button>
          </div>
        )}

        <div
          className={`${canContinue ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 ${studioTokens.card} space-y-6`}
        >
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              {canContinue ? 'Start a New Endless Board' : 'Configure Your Endless Board'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Larger boards provide more room to forge Mythic and Eternal shapes.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              Board Dimensions
            </label>
            <div className="grid grid-cols-4 gap-2">
              {GRID_OPTIONS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setGridSize(sz)}
                  className={`py-2.5 rounded-xl text-sm font-semibold font-mono-num transition-colors cursor-pointer ${
                    gridSize === sz
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.11]'
                  }`}
                >
                  {sz} × {sz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              Difficulty
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DIFFICULTY_LIST.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    difficulty === d.id
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-100 dark:bg-white/[0.05] border-transparent text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/15'
                  }`}
                >
                  <div className="text-sm font-semibold">{d.label}</div>
                  <div
                    className={`text-xs mt-0.5 ${
                      difficulty === d.id
                        ? 'text-indigo-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {d.tagline}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartNew(gridSize, difficulty)}
            className={`w-full sm:w-auto px-6 py-3.5 ${
              canContinue
                ? 'inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 dark:bg-white hover:opacity-90 text-white dark:text-slate-950 font-semibold text-sm transition-opacity cursor-pointer'
                : getPrimaryBtnClass('shape')
            }`}
          >
            {canContinue ? (
              <RotateCcw className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>{canContinue ? 'Start New Endless Run' : 'Launch Unlimited Mode'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
