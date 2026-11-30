import React from 'react';
import type { SavedSession, ShapeGridSettings, ShapeGridStats } from '../types';
import { ShapeBoard } from '../components/ShapeBoard';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition } from '../shapes/shapeEngine';
import { ArrowLeft, Play, RotateCcw, Zap } from 'lucide-react';

interface QuickPlayScreenProps {
  settings: ShapeGridSettings;
  isDark: boolean;
  stats: ShapeGridStats;
  savedSession: SavedSession | null;
  onBack: () => void;
  onResume: () => void;
  onStartFresh: () => void;
}

export const QuickPlayScreen: React.FC<QuickPlayScreenProps> = ({
  settings,
  isDark,
  stats,
  savedSession,
  onBack,
  onResume,
  onStartFresh,
}) => {
  const canResume = Boolean(savedSession && !savedSession.isGameOver && savedSession.moves > 0);
  const record = stats.modesPlayed.quick;
  const highestDef = getShapeDefinition(record.highestShape, settings.defaultProgressionStyle);

  return (
    <div className="min-h-[100dvh] max-w-4xl mx-auto px-4 sm:px-8 py-6 flex flex-col">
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
          4 × 4 · Strategist · Pair Merge
        </span>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center flex-1">
        <div className="md:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400">
            <Zap className="w-4 h-4" />
            <span>Standard Classic Run</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
            Quick Play
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Balanced 4 × 4 board with pair merging and Strategist pacing. Reach the Crystal form to claim victory, or keep merging beyond.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Quick Play Best</div>
              <div className="mt-1 text-2xl font-bold font-mono-num text-slate-950 dark:text-white">
                {record.bestScore.toLocaleString()}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <div className="w-10 h-10 shrink-0">
                <ShapeGlyph
                  level={record.highestShape}
                  style={settings.defaultProgressionStyle}
                  scaleInsideCell={false}
                  animated={!settings.reducedMotion}
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">Highest Form</div>
                <div className="text-sm font-semibold text-slate-950 dark:text-white truncate">
                  {highestDef.name}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {canResume && (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Saved Run</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartFresh}
              className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-semibold text-sm transition-colors cursor-pointer ${
                canResume
                  ? 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
              }`}
            >
              {canResume ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{canResume ? 'Start Fresh' : 'Start Quick Play'}</span>
            </button>
          </div>
        </div>

        <div className="md:col-span-6 flex flex-col items-center">
          {canResume && savedSession ? (
            <div className="space-y-3 text-center">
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
                maxWidthPx={280}
                maxHeightPx={280}
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
                Saved Score {savedSession.score.toLocaleString()} · {savedSession.moves} moves
              </p>
            </div>
          ) : (
            <div className="w-56 h-56 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center p-6">
              <div className="w-28 h-28">
                <ShapeGlyph
                  level={10}
                  style={settings.defaultProgressionStyle}
                  scaleInsideCell={false}
                  animated={!settings.reducedMotion}
                />
              </div>
              <span className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Milestone · Crystal
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
