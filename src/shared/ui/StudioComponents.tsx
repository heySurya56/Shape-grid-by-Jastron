import React, { useEffect } from 'react';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { studioTokens, type StudioAccent } from './tokens';

interface StudioTopNavProps {
  activeGame: 'shape-grid' | 'power-grid';
  onSelectShapeGrid?: () => void;
  onSelectPowerGrid?: () => void;
  onReturnToCollection?: () => void;
  rightSlot?: React.ReactNode;
}

/**
 * Unified top collection header bar shared by SHAPE GRID and POWER GRID Home screens.
 * Guarantees identical navigation placement, switcher styling, and Collection Home access.
 */
export const StudioTopNav: React.FC<StudioTopNavProps> = ({
  activeGame,
  onSelectShapeGrid,
  onSelectPowerGrid,
  onReturnToCollection,
  rightSlot,
}) => {
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        {onReturnToCollection && (
          <button
            type="button"
            onClick={onReturnToCollection}
            aria-label="All Games Collection"
            title="All Games Collection"
            className={`${studioTokens.iconBtn} shrink-0`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        )}
        <div className={studioTokens.segmentedTrack} role="tablist" aria-label="Game Switcher">
          <button
            type="button"
            role="tab"
            aria-selected={activeGame === 'power-grid'}
            onClick={activeGame === 'power-grid' ? undefined : onSelectPowerGrid}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeGame === 'power-grid'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            POWER GRID
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeGame === 'shape-grid'}
            onClick={activeGame === 'shape-grid' ? undefined : onSelectShapeGrid}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeGame === 'shape-grid'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            SHAPE GRID
          </button>
        </div>
      </div>

      {rightSlot && <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">{rightSlot}</div>}
    </header>
  );
};

interface StudioSubHeaderProps {
  backLabel: string;
  onBack: () => void;
  rightContent?: React.ReactNode;
}

/**
 * Unified sub-screen top bar with identical back navigation and right-side context.
 */
export const StudioSubHeader: React.FC<StudioSubHeaderProps> = ({
  backLabel,
  onBack,
  rightContent,
}) => {
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" onClick={onBack} className={studioTokens.backBtn}>
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span>{backLabel}</span>
      </button>
      {rightContent && (
        <div className="text-xs text-slate-500 dark:text-slate-400 text-right truncate">
          {rightContent}
        </div>
      )}
    </div>
  );
};

interface StudioModalProps {
  open: boolean;
  onClose?: () => void;
  ariaLabel: string;
  maxWidthClass?: string;
  borderClass?: string;
  reducedMotion?: boolean;
  children: React.ReactNode;
}

/**
 * Unified accessible modal dialog shared across both games (Pause, Confirm, Detail, Victory, Game Over).
 */
export const StudioModal: React.FC<StudioModalProps> = ({
  open,
  onClose,
  ariaLabel,
  maxWidthClass = 'max-w-sm',
  borderClass = '',
  reducedMotion = false,
  children,
}) => {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className={studioTokens.modalBackdrop}
      onClick={(e) => {
        if (onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${studioTokens.modalCard} ${maxWidthClass} ${borderClass} ${
          reducedMotion ? '' : 'sg-anim-spawn'
        }`}
      >
        {children}
      </div>
    </div>
  );
};

interface StudioConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  accent?: StudioAccent;
  icon?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export const StudioConfirmDialog: React.FC<StudioConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = true,
  accent = 'shape',
  icon,
  onConfirm,
  onCancel,
}) => {
  return (
    <StudioModal
      open={open}
      onClose={onCancel}
      ariaLabel={title}
      borderClass={destructive ? 'border-rose-500/35' : ''}
    >
      <div className="p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          {icon}
          <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">
            {title}
          </h2>
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {description}
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className={`${studioTokens.secondaryBtn} py-3`}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              destructive
                ? `${studioTokens.dangerBtn} py-3`
                : `py-3 rounded-2xl font-semibold text-sm cursor-pointer ${
                    accent === 'power'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </StudioModal>
  );
};
