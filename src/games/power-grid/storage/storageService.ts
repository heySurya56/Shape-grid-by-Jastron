/**
 * POWER GRID — Isolated LocalStorage + IndexedDB Persistence Layer
 *
 * Strictly isolated from SHAPE GRID:
 * - localStorage keys: `power_grid_v2_*` (safely migrates legacy prototype `power_grid_v1_*` once)
 * - IndexedDB database: `power_grid_db_v1` (NEVER touches `shape_grid_db_v1` or `shape_grid_v1_*`)
 * - Full schema versioning, corruption recovery, and JSON backup export/import.
 */

import type {
  CompletedPowerRun,
  ConfigHighScoreRecord,
  PowerBackupPayload,
  PowerBadgeState,
  PowerDifficulty,
  PowerPlayerProgress,
  PowerSession,
  PowerSettings,
  PowerStats,
  PowerStreakData,
} from '../types';
import { createInitialBadgeState, POWER_BADGES } from '../engine/badges';
import { parseSafeBigInt } from '../engine/bigIntMath';
import { createDefaultQuickConfig, validatePowerConfig } from '../engine/powerEngine';
import { computeLevelFromTotalXp, createInitialPlayerProgress } from '../engine/progression';
import { createInitialStreakData } from '../engine/streaks';

export const POWER_SCHEMA_VERSION = 2;

const LS_KEYS = {
  settings: 'power_grid_v2_settings',
  summaryCache: 'power_grid_v2_summary',
  legacyStats: 'power_grid_v1_stats',
  legacyTheme: 'power_grid_v1_theme',
  legacySession: 'power_grid_v1_session',
} as const;

const DB_NAME = 'power_grid_db_v1';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';
const STORE_HISTORY = 'game_history';

const KV_KEYS = {
  stats: 'stats',
  progress: 'progress',
  badges: 'badges',
  streaks: 'streaks',
  configRecords: 'config_records',
  activeSession: 'active_session',
  schemaVersion: 'schema_version',
} as const;

export function createInitialStats(): PowerStats {
  const emptyDiff = () => ({
    gamesPlayed: 0,
    completedGames: 0,
    bestScoreStr: '0',
    highestExponent: 0,
    highestTileValueStr: '0',
  });
  return {
    totalGamesPlayed: 0,
    totalCompletedValidGames: 0,
    totalMoves: 0,
    totalMerges: 0,
    totalPlaySeconds: 0,
    highestScoreStr: '0',
    highestExponent: 0,
    highestTileValueStr: '0',
    highestSingleMoveMerges: 0,
    totalChainMoves: 0,
    recordsBrokenCount: 0,
    distinctGridSizesPlayed: [],
    rectangularGamesPlayed: 0,
    noUndoHighExponent: 0,
    bestByDifficulty: {
      explorer: emptyDiff(),
      strategist: emptyDiff(),
      mastermind: emptyDiff(),
      legend: emptyDiff(),
    },
    bestByGridSize: {},
    bestByBase: {},
  };
}

export function createInitialSettings(): PowerSettings {
  let theme: 'light' | 'dark' | 'system' = 'dark';
  try {
    const legacy = window.localStorage.getItem(LS_KEYS.legacyTheme);
    if (legacy === 'light' || legacy === 'dark') theme = legacy;
  } catch {
    // ignore
  }
  return {
    theme,
    soundEnabled: true,
    sfxVolume: 0.72,
    musicEnabled: false,
    musicVolume: 0.25,
    vibrationEnabled: true,
    reducedMotion: false,
    showTouchControls: false,
    lastCustomConfig: createDefaultQuickConfig(),
  };
}

export function loadPowerSettings(): PowerSettings {
  const defaults = createInitialSettings();
  try {
    const raw = window.localStorage.getItem(LS_KEYS.settings);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PowerSettings>;
    const validCustom = validatePowerConfig(parsed.lastCustomConfig ?? defaults.lastCustomConfig).sanitized;
    return {
      ...defaults,
      ...parsed,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : defaults.sfxVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : defaults.musicVolume,
      lastCustomConfig: validCustom,
    };
  } catch {
    return defaults;
  }
}

export function savePowerSettings(settings: PowerSettings): void {
  try {
    window.localStorage.setItem(LS_KEYS.settings, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export interface PowerQuickSummary {
  level: number;
  title: string;
  highestScoreStr: string;
  badgesEarned: number;
  currentStreak: number;
  hasActiveSession: boolean;
}

export function savePowerSummaryCache(summary: PowerQuickSummary): void {
  try {
    window.localStorage.setItem(LS_KEYS.summaryCache, JSON.stringify(summary));
  } catch {
    // ignore
  }
}

export function loadPowerSummaryCache(): PowerQuickSummary | null {
  try {
    const raw = window.localStorage.getItem(LS_KEYS.summaryCache);
    if (!raw) return null;
    return JSON.parse(raw) as PowerQuickSummary;
  } catch {
    return null;
  }
}

function openPowerDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
        if (!db.objectStoreNames.contains(STORE_HISTORY)) {
          const hist = db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
          hist.createIndex('completedAt', 'completedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openPowerDb();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(`power_grid_v2_fb_${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openPowerDb();
  if (!db) {
    try {
      window.localStorage.setItem(`power_grid_v2_fb_${key}`, JSON.stringify(value));
    } catch {
      // ignore
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openPowerDb();
  if (!db) {
    try {
      window.localStorage.removeItem(`power_grid_v2_fb_${key}`);
    } catch {
      // ignore
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadPowerHistory(limit = 60): Promise<CompletedPowerRun[]> {
  const db = await openPowerDb();
  if (!db) {
    try {
      const raw = window.localStorage.getItem('power_grid_v2_fb_history');
      const arr = raw ? (JSON.parse(raw) as CompletedPowerRun[]) : [];
      return arr.sort((a, b) => b.completedAt - a.completedAt).slice(0, limit);
    } catch {
      return [];
    }
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_HISTORY, 'readonly');
      const req = tx.objectStore(STORE_HISTORY).getAll();
      req.onsuccess = () => {
        const list = Array.isArray(req.result) ? (req.result as CompletedPowerRun[]) : [];
        list.sort((a, b) => b.completedAt - a.completedAt);
        resolve(list.slice(0, limit));
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function appendPowerHistory(run: CompletedPowerRun): Promise<void> {
  const db = await openPowerDb();
  if (!db) {
    try {
      const existing = await loadPowerHistory(100);
      const next = [run, ...existing.filter((r) => r.id !== run.id)].slice(0, 100);
      window.localStorage.setItem('power_grid_v2_fb_history', JSON.stringify(next));
    } catch {
      // ignore
    }
    return;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      tx.objectStore(STORE_HISTORY).put(run);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function sanitizeStats(raw: Partial<PowerStats> | null): PowerStats {
  const base = createInitialStats();
  if (!raw || typeof raw !== 'object') return base;
  const diffs: PowerDifficulty[] = ['explorer', 'strategist', 'mastermind', 'legend'];
  const bestByDifficulty = { ...base.bestByDifficulty };
  for (const d of diffs) {
    if (raw.bestByDifficulty?.[d]) {
      bestByDifficulty[d] = {
        ...base.bestByDifficulty[d],
        ...raw.bestByDifficulty[d],
        bestScoreStr: parseSafeBigInt(raw.bestByDifficulty[d].bestScoreStr).toString(),
        highestTileValueStr: parseSafeBigInt(raw.bestByDifficulty[d].highestTileValueStr).toString(),
      };
    }
  }
  return {
    ...base,
    ...raw,
    highestScoreStr: parseSafeBigInt(raw.highestScoreStr).toString(),
    highestTileValueStr: parseSafeBigInt(raw.highestTileValueStr).toString(),
    distinctGridSizesPlayed: Array.isArray(raw.distinctGridSizesPlayed) ? raw.distinctGridSizesPlayed : [],
    bestByDifficulty,
    bestByGridSize: raw.bestByGridSize && typeof raw.bestByGridSize === 'object' ? raw.bestByGridSize : {},
    bestByBase: raw.bestByBase && typeof raw.bestByBase === 'object' ? raw.bestByBase : {},
  };
}

function sanitizeBadgeState(raw: Partial<PowerBadgeState> | null): PowerBadgeState {
  const base = createInitialBadgeState();
  if (!raw || typeof raw !== 'object') return base;
  const validIds = new Set(POWER_BADGES.map((b) => b.id));
  const unlockedIds = Array.isArray(raw.unlockedIds)
    ? raw.unlockedIds.filter((id) => validIds.has(id))
    : [];
  const revealedSet = new Set(base.revealedIds);
  if (Array.isArray(raw.revealedIds)) {
    for (const id of raw.revealedIds) {
      if (validIds.has(id)) revealedSet.add(id);
    }
  }
  for (const id of unlockedIds) revealedSet.add(id);

  return {
    unlockedIds,
    unlockedAt: raw.unlockedAt && typeof raw.unlockedAt === 'object' ? raw.unlockedAt : {},
    revealedIds: Array.from(revealedSet),
    batchesUnlocked: Math.max(1, Number(raw.batchesUnlocked) || 1),
  };
}

function sanitizeStreakData(raw: Partial<PowerStreakData> | null): PowerStreakData {
  const base = createInitialStreakData();
  if (!raw || typeof raw !== 'object') return base;
  return {
    currentStreak: Math.max(0, Number(raw.currentStreak) || 0),
    bestStreak: Math.max(0, Number(raw.bestStreak) || 0),
    activeDates: Array.isArray(raw.activeDates)
      ? raw.activeDates.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [],
    lastActiveDate: typeof raw.lastActiveDate === 'string' ? raw.lastActiveDate : null,
    claimedMilestones: Array.isArray(raw.claimedMilestones)
      ? raw.claimedMilestones.filter((n) => typeof n === 'number')
      : [],
  };
}

function sanitizeSession(raw: PowerSession | null): PowerSession | null {
  if (!raw || typeof raw !== 'object' || !raw.config || !Array.isArray(raw.tiles)) return null;
  if (raw.isGameOver) return null;
  const { sanitized } = validatePowerConfig(raw.config);
  return {
    ...raw,
    config: sanitized,
    scoreStr: parseSafeBigInt(raw.scoreStr).toString(),
    maxTileValueStr: parseSafeBigInt(raw.maxTileValueStr).toString(),
    undoStack: Array.isArray(raw.undoStack) ? raw.undoStack : [],
  };
}

export interface HydratedPowerStore {
  stats: PowerStats;
  progress: PowerPlayerProgress;
  badges: PowerBadgeState;
  streaks: PowerStreakData;
  configRecords: Record<string, ConfigHighScoreRecord>;
  activeSession: PowerSession | null;
  history: CompletedPowerRun[];
}

export async function hydratePowerStore(): Promise<HydratedPowerStore> {
  const [rawStats, rawProgress, rawBadges, rawStreaks, rawRecords, rawSession, history] =
    await Promise.all([
      idbGet<Partial<PowerStats>>(KV_KEYS.stats),
      idbGet<Partial<PowerPlayerProgress>>(KV_KEYS.progress),
      idbGet<Partial<PowerBadgeState>>(KV_KEYS.badges),
      idbGet<Partial<PowerStreakData>>(KV_KEYS.streaks),
      idbGet<Record<string, ConfigHighScoreRecord>>(KV_KEYS.configRecords),
      idbGet<PowerSession>(KV_KEYS.activeSession),
      loadPowerHistory(60),
    ]);

  let stats = sanitizeStats(rawStats);

  // One-time safe migration from legacy prototype `power_grid_v1_stats` if new store is empty
  if (!rawStats) {
    try {
      const legacyRaw = window.localStorage.getItem(LS_KEYS.legacyStats);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as {
          bestScore?: number;
          highestTile?: number;
          gamesPlayed?: number;
          totalMerges?: number;
        };
        if (legacy && typeof legacy === 'object') {
          stats = {
            ...stats,
            highestScoreStr: parseSafeBigInt(legacy.bestScore ?? 0).toString(),
            highestTileValueStr: parseSafeBigInt(legacy.highestTile ?? 0).toString(),
            totalGamesPlayed: Math.max(0, Number(legacy.gamesPlayed) || 0),
            totalMerges: Math.max(0, Number(legacy.totalMerges) || 0),
          };
          await idbSet(KV_KEYS.stats, stats);
        }
      }
    } catch {
      // ignore corrupted legacy record
    }
    await idbSet(KV_KEYS.schemaVersion, POWER_SCHEMA_VERSION);
  }

  const progress =
    rawProgress && typeof rawProgress.totalXpEarned === 'number'
      ? computeLevelFromTotalXp(rawProgress.totalXpEarned)
      : createInitialPlayerProgress();

  const badges = sanitizeBadgeState(rawBadges);
  const streaks = sanitizeStreakData(rawStreaks);
  const configRecords = rawRecords && typeof rawRecords === 'object' ? rawRecords : {};
  const activeSession = sanitizeSession(rawSession);

  return {
    stats,
    progress,
    badges,
    streaks,
    configRecords,
    activeSession,
    history,
  };
}

export async function persistPowerStats(stats: PowerStats): Promise<void> {
  await idbSet(KV_KEYS.stats, stats);
}

export async function persistPowerProgress(progress: PowerPlayerProgress): Promise<void> {
  await idbSet(KV_KEYS.progress, progress);
}

export async function persistPowerBadges(badges: PowerBadgeState): Promise<void> {
  await idbSet(KV_KEYS.badges, badges);
}

export async function persistPowerStreaks(streaks: PowerStreakData): Promise<void> {
  await idbSet(KV_KEYS.streaks, streaks);
}

export async function persistConfigRecords(
  records: Record<string, ConfigHighScoreRecord>
): Promise<void> {
  await idbSet(KV_KEYS.configRecords, records);
}

export async function persistActiveSession(session: PowerSession | null): Promise<void> {
  if (!session) {
    await idbDelete(KV_KEYS.activeSession);
  } else {
    await idbSet(KV_KEYS.activeSession, session);
  }
}

export function buildBackupPayload(
  settings: PowerSettings,
  store: HydratedPowerStore
): PowerBackupPayload {
  return {
    schemaVersion: POWER_SCHEMA_VERSION,
    game: 'power-grid',
    exportedAt: Date.now(),
    settings,
    stats: store.stats,
    progress: store.progress,
    badges: store.badges,
    streaks: store.streaks,
    configRecords: store.configRecords,
    history: store.history,
    activeSession: store.activeSession,
  };
}

export async function importBackupPayload(
  jsonText: string
): Promise<{ ok: true; settings: PowerSettings; store: HydratedPowerStore } | { ok: false; error: string }> {
  try {
    const parsed = JSON.parse(jsonText) as Partial<PowerBackupPayload>;
    if (!parsed || parsed.game !== 'power-grid' || typeof parsed.schemaVersion !== 'number') {
      return { ok: false, error: 'Invalid POWER GRID backup file format.' };
    }

    const settings = parsed.settings
      ? { ...createInitialSettings(), ...parsed.settings }
      : loadPowerSettings();
    settings.lastCustomConfig = validatePowerConfig(settings.lastCustomConfig).sanitized;

    const stats = sanitizeStats(parsed.stats ?? null);
    const progress =
      parsed.progress && typeof parsed.progress.totalXpEarned === 'number'
        ? computeLevelFromTotalXp(parsed.progress.totalXpEarned)
        : createInitialPlayerProgress();
    const badges = sanitizeBadgeState(parsed.badges ?? null);
    const streaks = sanitizeStreakData(parsed.streaks ?? null);
    const configRecords =
      parsed.configRecords && typeof parsed.configRecords === 'object' ? parsed.configRecords : {};
    const activeSession = sanitizeSession(parsed.activeSession ?? null);
    const history = Array.isArray(parsed.history) ? parsed.history.slice(0, 100) : [];

    savePowerSettings(settings);
    await Promise.all([
      persistPowerStats(stats),
      persistPowerProgress(progress),
      persistPowerBadges(badges),
      persistPowerStreaks(streaks),
      persistConfigRecords(configRecords),
      persistActiveSession(activeSession),
    ]);

    for (const run of history) {
      if (run && run.id) {
        await appendPowerHistory(run);
      }
    }

    return {
      ok: true,
      settings,
      store: { stats, progress, badges, streaks, configRecords, activeSession, history },
    };
  } catch {
    return { ok: false, error: 'Could not parse backup JSON. Please check the file and try again.' };
  }
}

/**
 * Resets ONLY POWER GRID data (localStorage `power_grid_*` + IndexedDB `power_grid_db_v1`).
 * Never touches SHAPE GRID keys or `shape_grid_db_v1`.
 */
export async function resetOnlyPowerGridData(): Promise<void> {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith('power_grid_v1_') || k.startsWith('power_grid_v2_'))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }

  const db = await openPowerDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction([STORE_KV, STORE_HISTORY], 'readwrite');
        tx.objectStore(STORE_KV).clear();
        tx.objectStore(STORE_HISTORY).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}
