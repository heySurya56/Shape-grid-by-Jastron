import React, { useEffect, useState } from 'react';
import type {
  Direction,
  PlayerProgress,
  SavedSession,
  ShapeGridSettings,
  ShapeGridStats,
} from '../types';
import { DIFFICULTY_PROFILES } from '../engine/boardEngine';
import { ShapeBoard } from '../components/ShapeBoard';
import { EvolutionStrip } from '../components/EvolutionStrip';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition, getTierLabel } from '../shapes/shapeEngine';
import { StudioConfirmDialog, StudioModal } from '../../../shared/ui/StudioComponents';
import { getPrimaryBtnClass, studioTokens } from '../../../shared/ui/tokens';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Dices,
  Gamepad2,
  Home,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface GameplayScreenProps {
  session: SavedSession;
  settings: ShapeGridSettings;
  isDark: boolean;
  stats: ShapeGridStats;
  progress: PlayerProgress;
  isPaused: boolean;
  showVictoryModal: boolean;
  hasPendingBadgeReward: boolean;
  lastXpEarned: number;
  onMove: (dir: Direction) => void;
  onUndo: () => void;
  onTogglePause: (paused: boolean) => void;
  onToggleSound: () => void;
  onToggleControlsPad: () => void;
  onOpenSettings: () => void;
  onVolumeChange: (volume: number) => void;
  onContinuePastVictory: () => void;
  onRestart: () => void;
  onRerollRandom: () => void;
  onExitHome: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  session,
  settings,
  isDark,
  stats,
  progress,
  isPaused,
  showVictoryModal,
  hasPendingBadgeReward,
  lastXpEarned,
  onMove,
  onUndo,
  onTogglePause,
  onToggleSound,
  onToggleControlsPad,
  onOpenSettings,
  onVolumeChange,
  onContinuePastVictory,
  onRestart,
  onRerollRandom,
  onExitHome,
}) => {
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const inputBlocked =
    isPaused ||
    session.isGameOver ||
    showVictoryModal ||
    hasPendingBadgeReward ||
    confirmRestartOpen;

  // Keyboard controls: Arrows, WASD, Z Undo, Esc Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (hasPendingBadgeReward) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmRestartOpen) {
          setConfirmRestartOpen(false);
          return;
        }
        if (!session.isGameOver && !showVictoryModal) {
          onTogglePause(!isPaused);
        }
        return;
      }

      if (inputBlocked) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          onMove('up');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          onMove('down');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          onMove('left');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          onMove('right');
          break;
        case 'z':
        case 'Z':
          if (session.config.allowUndo && session.undoStack.length > 0) {
            e.preventDefault();
            onUndo();
          }
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inputBlocked,
    hasPendingBadgeReward,
    confirmRestartOpen,
    isPaused,
    session.isGameOver,
    showVictoryModal,
    session.config.allowUndo,
    session.undoStack.length,
    onMove,
    onUndo,
    onTogglePause,
  ]);

  const { config } = session;
  const modeLabel =
    config.mode === 'quick'
      ? 'Quick Play'
      : config.mode === 'unlimited'
        ? 'Unlimited'
        : config.mode === 'wish'
          ? 'Your Wish'
          : 'Random';

  const modeBest = Math.max(session.score, stats.modesPlayed[config.mode].bestScore);
  const highestDef = getShapeDefinition(session.highestShape, config.progressionStyle);
  const diffLabel = DIFFICULTY_PROFILES[config.difficulty].label;
  const efficiency =
    session.moves > 0 ? Math.round((session.merges / session.moves) * 100) : 0;

  const effectiveReducedMotion = settings.reducedMotion || settings.animationSpeed === 'off';
  const showStrip = config.showEvolutionStrip && settings.showEvolutionStrip;
  const reservedVertical = (showStrip ? 215 : 155) + (settings.showControlsPad ? 112 : 0);
  const maxBoardW = Math.min(540, Math.max(260, viewport.w - 32));
  const maxBoardH = Math.min(560, Math.max(240, viewport.h - reservedVertical));

  const requestRestart = () => {
    if (session.moves === 0 || session.isGameOver) {
      onRestart();
      return;
    }
    setConfirmRestartOpen(true);
  };

  const confirmRestartNow = () => {
    setConfirmRestartOpen(false);
    onRestart();
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between px-3 sm:px-6 py-3 sm:py-4 max-w-4xl mx-auto select-none studio-screen-enter">
      {/* Unified Compact Perimeter HUD */}
      <header className="w-full max-w-[540px] mx-auto space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="font-semibold text-slate-950 dark:text-white">{modeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {config.rows}×{config.cols}
              </span>
              <span aria-hidden="true">·</span>
              <span>{diffLabel}</span>
              {config.mergeCount > 2 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{config.mergeCount}× Merge</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleControlsPad}
              aria-label="Toggle directional controls"
              title="Toggle directional controls"
              className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 ${
                settings.showControlsPad
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900/[0.06] dark:bg-white/[0.07] hover:bg-slate-900/[0.11] dark:hover:bg-white/[0.13] text-slate-700 dark:text-slate-200'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              title={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className={studioTokens.hudIconBtn}
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            {config.allowUndo && (
              <button
                type="button"
                onClick={onUndo}
                disabled={session.undoStack.length === 0 || inputBlocked}
                aria-label="Undo last move"
                title="Undo (Z)"
                className={studioTokens.hudIconBtn}
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={requestRestart}
              disabled={hasPendingBadgeReward}
              aria-label="Restart board"
              title="Restart board"
              className={studioTokens.hudIconBtn}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onTogglePause(true)}
              aria-label="Pause game"
              title="Pause (Esc)"
              className={studioTokens.hudIconBtn}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Unified 4-Column HUD Metric Strip (Score · Best · Highest Form · Level) */}
        <div className="grid grid-cols-4 gap-2">
          <div className={`px-2.5 sm:px-3 py-2 ${studioTokens.cardCompact}`}>
            <div className={studioTokens.metricLabel}>Score</div>
            <div className="font-mono-num text-sm sm:text-lg font-extrabold text-slate-950 dark:text-white leading-tight truncate">
              {session.score.toLocaleString()}
            </div>
          </div>

          <div className={`px-2.5 sm:px-3 py-2 ${studioTokens.cardCompact}`}>
            <div className={studioTokens.metricLabel}>Best</div>
            <div className="font-mono-num text-sm sm:text-lg font-extrabold text-slate-950 dark:text-white leading-tight truncate">
              {modeBest.toLocaleString()}
            </div>
          </div>

          <div className={`px-2 sm:px-2.5 py-1.5 ${studioTokens.cardCompact} flex items-center gap-1.5 sm:gap-2 min-w-0`}>
            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 flex items-center justify-center">
              <ShapeGlyph
                level={session.highestShape}
                style={config.progressionStyle}
                scaleInsideCell={false}
                animated={!effectiveReducedMotion}
              />
            </div>
            <div className="min-w-0">
              <div className={studioTokens.metricLabel}>Peak</div>
              <div className="text-[11px] sm:text-xs font-bold text-slate-950 dark:text-white truncate">
                {highestDef.name}
              </div>
            </div>
          </div>

          <div className={`px-2.5 sm:px-3 py-2 ${studioTokens.cardCompact}`}>
            <div className={studioTokens.metricLabel}>Level</div>
            <div className="font-mono-num text-sm sm:text-lg font-extrabold text-indigo-600 dark:text-indigo-400 leading-tight truncate">
              Lv.{progress.level}
            </div>
          </div>
        </div>
      </header>

      {/* Main Unobstructed Playfield */}
      <main className="flex-1 flex flex-col items-center justify-center py-3 gap-3.5">
        <ShapeBoard
          rows={config.rows}
          cols={config.cols}
          tiles={session.tiles}
          themeId={config.boardTheme}
          progressionStyle={config.progressionStyle}
          isDark={isDark}
          reducedMotion={effectiveReducedMotion}
          interactive={!inputBlocked}
          swipeSensitivity={settings.swipeSensitivity}
          onSwipe={onMove}
          maxWidthPx={maxBoardW}
          maxHeightPx={maxBoardH}
        />

        {showStrip && (
          <EvolutionStrip
            highestShape={session.highestShape}
            targetShapeLevel={session.continuedPastTarget ? null : config.targetShapeLevel}
            progressionStyle={config.progressionStyle}
            reducedMotion={effectiveReducedMotion}
          />
        )}

        {settings.showControlsPad && (
          <div className="grid grid-cols-3 gap-2 w-44 pt-1">
            <div />
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('up')}
              aria-label="Move up"
              className={`h-11 ${studioTokens.cardCompact} flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer disabled:opacity-40`}
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('left')}
              aria-label="Move left"
              className={`h-11 ${studioTokens.cardCompact} flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer disabled:opacity-40`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('down')}
              aria-label="Move down"
              className={`h-11 ${studioTokens.cardCompact} flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer disabled:opacity-40`}
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('right')}
              aria-label="Move right"
              className={`h-11 ${studioTokens.cardCompact} flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition-transform cursor-pointer disabled:opacity-40`}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </main>

      {/* Quiet Bottom Telemetry Line */}
      <footer className="text-center text-xs text-slate-500 dark:text-slate-400">
        Moves <span className="font-mono-num">{session.moves}</span> · Merges{' '}
        <span className="font-mono-num">{session.merges}</span> · Efficiency{' '}
        <span className="font-mono-num">{efficiency}%</span>
      </footer>

      {/* UNIFIED RESTART CONFIRMATION MODAL */}
      <StudioConfirmDialog
        open={confirmRestartOpen}
        title="Restart This Board?"
        description={
          <>
            Your current run (
            <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
              {session.score.toLocaleString()}
            </span>{' '}
            pts, <span className="font-mono-num">{session.moves}</span> moves) will be replaced by a
            fresh starting board.
          </>
        }
        confirmLabel="Yes, Restart"
        cancelLabel="Cancel"
        destructive
        onConfirm={confirmRestartNow}
        onCancel={() => setConfirmRestartOpen(false)}
      />

      {/* UNIFIED PAUSE OVERLAY SCREEN */}
      <StudioModal
        open={isPaused && !session.isGameOver && !showVictoryModal && !confirmRestartOpen}
        onClose={() => onTogglePause(false)}
        ariaLabel="Game Paused"
        maxWidthClass="max-w-md"
        reducedMotion={effectiveReducedMotion}
      >
        <div className="p-6 sm:p-7 space-y-5">
          <div className="text-center">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {modeLabel} · {config.rows}×{config.cols} · Auto-Saved
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              Paused
            </h2>
          </div>

          <div className={`p-4 ${studioTokens.inset} space-y-2.5`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Master Volume
              </span>
              <button
                type="button"
                onClick={onToggleSound}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
              >
                {settings.soundEnabled ? 'On' : 'Muted'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.masterVolume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              disabled={!settings.soundEnabled}
              className="w-full accent-indigo-600 disabled:opacity-40"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Shapes Forged This Run
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: Math.min(12, session.highestShape) }, (_, i) => i + 1).map(
                (lvl) => (
                  <div
                    key={lvl}
                    title={getShapeDefinition(lvl, config.progressionStyle).name}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center p-1.5"
                  >
                    <ShapeGlyph
                      level={lvl}
                      style={config.progressionStyle}
                      scaleInsideCell={false}
                      animated={false}
                    />
                  </div>
                )
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => onTogglePause(false)}
              className={`w-full py-3.5 ${getPrimaryBtnClass('shape')}`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Game</span>
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onTogglePause(false);
                  onOpenSettings();
                }}
                className={`${studioTokens.secondaryBtn} py-3 px-2`}
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={requestRestart}
                className={`${studioTokens.secondaryBtn} py-3 px-2`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={onExitHome}
                className={`${studioTokens.secondaryBtn} py-3 px-2`}
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      </StudioModal>

      {/* UNIFIED VICTORY MILESTONE OVERLAY */}
      <StudioModal
        open={showVictoryModal && !session.isGameOver && !hasPendingBadgeReward}
        ariaLabel="Milestone Achieved"
        maxWidthClass="max-w-md"
        borderClass="border-amber-400/40"
        reducedMotion={effectiveReducedMotion}
      >
        <div className="p-6 sm:p-7 text-center space-y-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
            <Trophy className="w-4 h-4" />
            <span>Challenge Milestone Forged</span>
          </div>

          <div className="mx-auto w-24 h-24 flex items-center justify-center">
            <ShapeGlyph
              level={session.highestShape}
              style={config.progressionStyle}
              scaleInsideCell={false}
              animated={!effectiveReducedMotion}
            />
          </div>

          <div>
            <h2 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
              {highestDef.name} Achieved
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Score{' '}
              <strong className="font-mono-num text-slate-900 dark:text-white">
                {session.score.toLocaleString()}
              </strong>{' '}
              · {getTierLabel(highestDef.tier)} Tier Form
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onContinuePastVictory}
              className={`w-full py-3.5 ${getPrimaryBtnClass('shape')}`}
            >
              Continue Merging Beyond
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={config.mode === 'random' ? onRerollRandom : onRestart}
                className={`${studioTokens.secondaryBtn} py-3`}
              >
                {config.mode === 'random' ? 'New Random' : 'Play Again'}
              </button>
              <button
                type="button"
                onClick={onExitHome}
                className={`${studioTokens.secondaryBtn} py-3`}
              >
                Home
              </button>
            </div>
          </div>
        </div>
      </StudioModal>

      {/* UNIFIED GAME OVER SCREEN OVERLAY */}
      <StudioModal
        open={session.isGameOver && !hasPendingBadgeReward}
        ariaLabel="Game Over"
        maxWidthClass="max-w-md"
        reducedMotion={effectiveReducedMotion}
      >
        <div className="p-6 sm:p-7 text-center space-y-5">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              No Valid Merges Remaining · {modeLabel}
            </div>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
              Board Complete
            </h2>
          </div>

          <div className={`mx-auto w-24 h-24 ${studioTokens.inset} flex items-center justify-center p-3`}>
            <ShapeGlyph
              level={session.highestShape}
              style={config.progressionStyle}
              scaleInsideCell={false}
              animated={!effectiveReducedMotion}
            />
          </div>

          <div>
            <div className={studioTokens.metricLabel}>Highest Form Forged</div>
            <div className="text-lg font-bold text-slate-950 dark:text-white mt-0.5">
              {highestDef.name}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-left">
            <div className={`p-3.5 ${studioTokens.inset}`}>
              <div className={studioTokens.metricLabel}>Final Score</div>
              <div className="text-xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                {session.score.toLocaleString()}
              </div>
            </div>
            <div className={`p-3.5 ${studioTokens.inset}`}>
              <div className={studioTokens.metricLabel}>Player XP Gained</div>
              <div className="text-xl font-extrabold font-mono-num text-indigo-600 dark:text-indigo-400">
                +{lastXpEarned} XP
              </div>
            </div>
            <div className={`p-3.5 ${studioTokens.inset}`}>
              <div className={studioTokens.metricLabel}>Merges / Moves</div>
              <div className="text-sm font-bold font-mono-num text-slate-900 dark:text-white">
                {session.merges} / {session.moves}
              </div>
            </div>
            <div className={`p-3.5 ${studioTokens.inset}`}>
              <div className={studioTokens.metricLabel}>Merge Efficiency</div>
              <div className="text-sm font-bold font-mono-num text-slate-900 dark:text-white">
                {efficiency}%
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={config.mode === 'random' ? onRerollRandom : onRestart}
              className={`w-full py-3.5 ${getPrimaryBtnClass('shape')}`}
            >
              {config.mode === 'random' ? (
                <Dices className="w-4 h-4" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              <span>{config.mode === 'random' ? 'Generate New Random' : 'Play Again'}</span>
            </button>
            <button
              type="button"
              onClick={onExitHome}
              className={`w-full py-3 ${studioTokens.secondaryBtn}`}
            >
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </button>
          </div>
        </div>
      </StudioModal>
    </div>
  );
};
