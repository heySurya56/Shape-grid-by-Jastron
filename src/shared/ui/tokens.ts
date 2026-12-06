/**
 * GRID STUDIO — Unified Design System Tokens
 * Single source of truth shared by Collection Home, SHAPE GRID, and POWER GRID.
 *
 * - Canvas: Light #F5F6F8 / Dark #0B0F17
 * - Card Surface: Light #FFFFFF / Dark #111723
 * - Hairline Border: Light slate-200 / Dark white/[0.08]
 * - Inset Surface: Light slate-100 / Dark white/[0.05]
 * - Game Identity Accents:
 *   - SHAPE GRID: Indigo (`indigo-600` / `indigo-500`)
 *   - POWER GRID: Amber (`amber-500` / `amber-400`)
 */

export type StudioAccent = 'shape' | 'power';

export const STUDIO_THEME_SYNC_KEY = 'grid_studio_active_theme';

export const STUDIO_CANVAS_COLORS = {
  light: '#F5F6F8',
  dark: '#0B0F17',
} as const;

export const studioTokens = {
  // Root shell background & base typography
  shell:
    'min-h-[100dvh] bg-[#F5F6F8] dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 transition-colors duration-200',

  // Primary elevated container card
  card:
    'rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08]',

  // Secondary compact card / tile
  cardCompact:
    'rounded-2xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08]',

  // Subtle recessed inner container
  inset:
    'rounded-2xl bg-slate-100 dark:bg-white/[0.05]',

  // Recessed inner container with hairline border
  insetBordered:
    'rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]',

  // Interactive utility icon button (40x40 minimum touch target)
  iconBtn:
    'p-2.5 rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.07] hover:bg-slate-900/[0.11] dark:hover:bg-white/[0.13] active:scale-95 text-slate-700 dark:text-slate-200 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-500 dark:focus-visible:ring-offset-[#0B0F17]',

  // Compact HUD icon button during gameplay
  hudIconBtn:
    'p-2 rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.07] hover:bg-slate-900/[0.11] dark:hover:bg-white/[0.13] active:scale-95 text-slate-700 dark:text-slate-200 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500',

  // Sub-screen back navigation link button
  backBtn:
    'inline-flex items-center gap-2 py-1.5 pr-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500',

  // Segmented track (switcher / tabs)
  segmentedTrack:
    'inline-flex items-center p-1 rounded-2xl bg-slate-900/[0.06] dark:bg-white/[0.06] border border-slate-900/[0.08] dark:border-white/[0.08]',

  segmentedTrackCompact:
    'inline-flex items-center p-1 rounded-xl bg-slate-200/75 dark:bg-white/[0.06]',

  // Secondary neutral button
  secondaryBtn:
    'inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.13] active:scale-[0.99] text-slate-900 dark:text-white font-semibold text-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',

  // Destructive confirmation button
  dangerBtn:
    'inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-[0.99] text-white font-semibold text-sm transition-all cursor-pointer',

  // Modal backdrop & card
  modalBackdrop:
    'fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm',

  modalCard:
    'w-full rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/10 shadow-2xl',

  // Typography hierarchy
  pageTitle:
    'font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white',
  sectionTitle:
    'font-display text-base font-bold text-slate-950 dark:text-white',
  metricLabel:
    'text-[10px] sm:text-[11px] uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400',
  metricValue:
    'font-mono-num text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white leading-tight',
} as const;

export function getPrimaryBtnClass(accent: StudioAccent): string {
  if (accent === 'power') {
    return 'inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-bold text-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
  }
  return 'inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white font-semibold text-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
}

export function getAccentTextClass(accent: StudioAccent): string {
  return accent === 'power'
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-indigo-600 dark:text-indigo-400';
}

export function syncStudioThemeMeta(isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      isDark ? STUDIO_CANVAS_COLORS.dark : STUDIO_CANVAS_COLORS.light
    );
  }
  try {
    window.localStorage.setItem(STUDIO_THEME_SYNC_KEY, isDark ? 'dark' : 'light');
  } catch {
    // ignore
  }
}

export function readSyncedStudioTheme(): 'light' | 'dark' | null {
  try {
    const val = window.localStorage.getItem(STUDIO_THEME_SYNC_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore
  }
  return null;
}
