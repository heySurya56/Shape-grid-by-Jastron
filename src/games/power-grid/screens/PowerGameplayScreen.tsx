import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Gamepad2,
  Home,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sliders,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ConfigHighScoreRecord,
  PowerDirection,
  PowerPlayerProgress,
  PowerSession,
} from '../types';
import { formatScoreValue, formatTileValue, maxBigIntStr } from '../engine/bigIntMath';
import { POWER_DIFFICULTY_PROFILES } from '../engine/powerEngine';
import { PowerBoard } from '../components/PowerBoard';

interface PowerGameplayScreenProps {
  session: PowerSession;
  configRecord?: ConfigHighScoreRecord;
  progress: PowerPlayerProgress;
  soundEnabled: boolean;
  reducedMotion: boolean;
  showTouchControls: boolean;
  isOverlayBlocking: boolean;
  onMove: (dir: PowerDirection) => void;
  onUndo: () => void;
  onRestart: () => void;
  onContinuePastTarget: () => void;
  onToggleSound: () => void;
  onToggleTouchControls: () => void;
  onOpenSettings: () => void;
  onOpenSetup: () => void;
  onExitHome: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PowerGameplayScreen: React.FC<PowerGameplayScreenProps> = ({
  session,
  configRecord,
  progress,
  soundEnabled,
  reducedMotion,
  showTouchControls,
  isOverlayBlocking,
  onMove,
  onUndo,
  onRestart,
  onContinuePastTarget,
  onToggleSound,
  onToggleTouchControls,
  onOpenSettings,
  onOpenSetup,
  onExitHome,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);

  const showingVictory = session.reachedTarget && !session.continuedPastTarget && !session.isGameOver;
  const inputBlocked = isPaused || confirmRestart || session.isGameOver || showingVictory || isOverlayBlocking;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isOverlayBlocking) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmRestart) setConfirmRestart(false);
        else if (!session.isGameOver && !showingVictory) setIsPaused((p) => !p);
        return;
      }

      if (inputBlocked) return;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        onMove('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        onMove('down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        onMove('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        onMove('right');
      } else if (e.key === 'z' || e.key === 'Z' || e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        onUndo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmRestart, inputBlocked, isOverlayBlocking, onMove, onUndo, session.isGameOver, showingVictory]);

  const bestForConfigStr = maxBigIntStr(configRecord?.bestScoreStr ?? '0', session.scoreStr);
  const scoreFmt = formatScoreValue(session.scoreStr);
  const bestFmt = formatScoreValue(bestForConfigStr);
  const maxTileFmt = formatTileValue(
    session.maxTileValueStr,
    session.config.base,
    session.maxExponent
  );

  return (
    <div className="min-h-[100dvh] max-w-3xl mx-auto px-4 py-3.5 sm:py-5 flex flex-col justify-between gap-3 select-none">
      {/* Top HUD & Action Strip */}
      <div className="w-full max-w-[460px] mx-auto space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 truncate">
              <strong className="font-display text-slate-950 dark:text-white">POWER GRID</strong>
              <span>·</span>
              <span className="font-mono-num">Base {session.config.base}</span>
              <span>·</span>
              <span className="font-mono-num">
                {session.config.rows}×{session.config.cols}
              </span>
              <span>·</span>
              <span className="font-mono-num">{session.config.mergeCount}×</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {POWER_DIFFICULTY_PROFILES[session.config.difficulty].label} ·{' '}
              <span className="font-mono-num">{formatDuration(session.durationSeconds)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleTouchControls}
              aria-label="Toggle on-screen direction controls"
              title="On-screen D-pad"
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                showTouchControls
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900/[0.06] dark:bg-white/[0.07] text-slate-700 dark:text-slate-300'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="p-2 rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.07] text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              disabled={session.undoStack.length === 0 || inputBlocked}
              onClick={onUndo}
              aria-label="Undo last move"
              title="Undo (Z)"
              className="p-2 rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.07] text-slate-700 dark:text-slate-300 disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmRestart(true)}
              aria-label="Restart board"
              title="Restart"
              className="p-2 rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.07] text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsPaused(true)}
              aria-label="Pause game"
              title="Pause (Esc)"
              className="p-2 rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.07] text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-metric Score & Level Bar */}
        <div className="grid grid-cols-4 gap-2">
          <div
            title={`Exact score: ${scoreFmt.exact}`}
            className="px-2.5 py-2 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08]"
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Score
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-slate-950 dark:text-white truncate">
              {scoreFmt.label}
            </div>
          </div>

          <div
            title={`Config Best: ${bestFmt.exact}`}
            className="px-2.5 py-2 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08]"
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Best
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-slate-950 dark:text-white truncate">
              {bestFmt.label}
            </div>
          </div>

          <div
            title={`Exact peak tile: ${maxTileFmt.exact} (${session.config.base}^${session.maxExponent})`}
            className="px-2.5 py-2 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08]"
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Peak
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-amber-600 dark:text-amber-400 truncate">
              {maxTileFmt.label}
            </div>
          </div>

          <div className="px-2.5 py-2 rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08]">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Level
            </div>
            <div className="font-mono-num text-sm sm:text-base font-extrabold text-sky-600 dark:text-sky-400 truncate">
              Lv.{progress.level}
            </div>
          </div>
        </div>
      </div>

      {/* Center Interactive Board */}
      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-1">
        <PowerBoard
          rows={session.config.rows}
          cols={session.config.cols}
          base={session.config.base}
          startingExponent={session.config.startingExponent}
          tiles={session.tiles}
          disabled={inputBlocked}
          reducedMotion={reducedMotion}
          onMove={onMove}
        />

        {/* Optional Accessible On-Screen D-Pad */}
        {showTouchControls && (
          <div className="grid grid-cols-3 gap-1.5 w-36 pt-1" role="group" aria-label="Directional controls">
            <div />
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('up')}
              aria-label="Move up"
              className="h-10 rounded-xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 flex items-center justify-center active:scale-95 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('left')}
              aria-label="Move left"
              className="h-10 rounded-xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 flex items-center justify-center active:scale-95 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('down')}
              aria-label="Move down"
              className="h-10 rounded-xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 flex items-center justify-center active:scale-95 cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={inputBlocked}
              onClick={() => onMove('right')}
              aria-label="Move right"
              className="h-10 rounded-xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 flex items-center justify-center active:scale-95 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Live Session Telemetry */}
      <div className="text-center text-xs text-slate-500 dark:text-slate-400">
        Moves <strong className="font-mono-num text-slate-800 dark:text-slate-200">{session.moves}</strong> · Merges{' '}
        <strong className="font-mono-num text-slate-800 dark:text-slate-200">{session.merges}</strong> · Step{' '}
        <strong className="font-mono-num text-slate-800 dark:text-slate-200">
          {session.config.base}^{session.maxExponent}
        </strong>
      </div>

      {/* Restart Confirmation Modal */}
      {confirmRestart && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
              Restart This Board?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Start a fresh Base {session.config.base} ({session.config.rows}×{session.config.cols}) game? Any valid progress so far will be saved to your stats.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRestart(false);
                  setIsPaused(false);
                  onRestart();
                }}
                className="py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Yes, Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Menu Modal */}
      {isPaused && !confirmRestart && !session.isGameOver && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 p-6 space-y-3 text-center">
            <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
              Game Paused
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your board is automatically saved. Resume anytime.
            </p>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Game</span>
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsPaused(false);
                  setConfirmRestart(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPaused(false);
                  onOpenSetup();
                }}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                <Sliders className="w-4 h-4" />
                <span>Setup</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsPaused(false);
                  onOpenSettings();
                }}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPaused(false);
                  onExitHome();
                }}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Milestone Modal */}
      {showingVictory && !isOverlayBlocking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-amber-500/35 p-6 text-center space-y-4">
            <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                Target Milestone Reached
              </div>
              <h2 className="font-display text-3xl font-extrabold font-mono-num text-slate-950 dark:text-white mt-1">
                {maxTileFmt.label}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Exact value: {maxTileFmt.exact} ({session.config.base}^{session.maxExponent})
              </p>
            </div>
            <button
              type="button"
              onClick={onContinuePastTarget}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Continue Endless Climb
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExitHome}
                className="py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {session.isGameOver && !isOverlayBlocking && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 p-6 text-center space-y-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                No Valid Moves Remaining
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white mt-1">
                Board Complete
              </h2>
            </div>

            <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.05] p-4 space-y-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">Final Score</div>
              <div className="font-mono-num text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                {scoreFmt.label}
              </div>
              <div className="flex justify-center gap-3 text-xs text-slate-600 dark:text-slate-300 pt-1">
                <span>
                  Peak <strong className="font-mono-num">{maxTileFmt.label}</strong>
                </span>
                <span>·</span>
                <span>
                  Moves <strong className="font-mono-num">{session.moves}</strong>
                </span>
                <span>·</span>
                <span>
                  Time <strong className="font-mono-num">{formatDuration(session.durationSeconds)}</strong>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onRestart}
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onOpenSetup}
                className="py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                Change Setup
              </button>
              <button
                type="button"
                onClick={onExitHome}
                className="py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
