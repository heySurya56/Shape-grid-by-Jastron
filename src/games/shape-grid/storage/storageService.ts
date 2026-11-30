import type {
  BadgeProgressState,
  CompletedGameRecord,
  ExportPayload,
  GameMode,
  PlayerProgress,
  SavedSession,
  ShapeGridSettings,
  ShapeGridStats,
  StreakData,
} from '../types';
import { createInitialBadgeState } from '../engine/badges';
import { DEFAULT_RANDOM_BOUNDS } from '../engine/randomGenerator';
import { computePlayerProgressFromXp } from '../engine/scoring';
import { createInitialStreakData, evaluateCurrentStreak } from '../engine/streaks';

/**
 * STRICT ISOLATED NAMESPACE FOR SHAPE GRID (Schema Version 2)
 * Never touches, reads, or modifies any keys belonging to POWER GRID (`power_grid_*`).
 */
export const SHAPE_GRID_SCHEMA_VERSION = 2;

const LS_PREFIX = 'shape_grid_v1_';
const KEYS = {
  settings: `${LS_PREFIX}settings`,
  stats: `${LS_PREFIX}stats`,
  progress: `${LS_PREFIX}progress`,
  badges: `${LS_PREFIX}badges`,
  streaks: `${LS_PREFIX}streaks`,
} as const;

const IDB_NAME = 'shape_grid_db_v1';
const IDB_VERSION = 1;
const STORE_SESSIONS = 'active_sessions';
const STORE_HISTORY = 'game_history';

export function createDefaultSettings(): ShapeGridSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    schemaVersion: SHAPE_GRID_SCHEMA_VERSION,
    locale: 'en',
    appearance: 'dark',
    defaultBoardTheme: 'atelier',
    defaultProgressionStyle: 'classic',
    soundEnabled: true,
    masterVolume: 0.75,
    sfxVolume: 0.85,
    musicVolume: 0.35,
    musicEnabled: false,
    moveSound: true,
    mergeSound: true,
    transformSound: true,
    badgeSound: true,
    achievementSound: true,
    victorySound: true,
    vibrationEnabled: true,
    soundVolume: 0.75,
    gameplaySounds: true,
    celebrationSounds: true,
    animationSpeed: prefersReduced ? 'off' : 'normal',
    reducedMotion: Boolean(prefersReduced),
    showControlsPad: false,
    showEvolutionStrip: true,
    swipeSensitivity: 'medium',
    randomBounds: { ...DEFAULT_RANDOM_BOUNDS },
  };
}

export function createDefaultStats(): ShapeGridStats {
  return {
    bestScoreOverall: 0,
    highestShapeEver: 1,
    totalMerges: 0,
    totalMoves: 0,
    totalScoreCumulative: 0,
    gamesPlayed: 0,
    maxMergesInSingleMove: 0,
    bestEfficiencyEver: 0,
    bestEfficiencyInLongGame: 0,
    legendMaxMoves: 0,
    tripleMergeHighestShape: 0,
    tallRandomBestScore: 0,
    discoveredShapes: [1],
    modesPlayed: {
      quick: { bestScore: 0, highestShape: 1, gamesPlayed: 0, totalMerges: 0 },
      unlimited: { bestScore: 0, highestShape: 1, gamesPlayed: 0, totalMerges: 0 },
      wish: { bestScore: 0, highestShape: 1, gamesPlayed: 0, totalMerges: 0 },
      random: { bestScore: 0, highestShape: 1, gamesPlayed: 0, totalMerges: 0 },
    },
    difficultyPlays: {
      explorer: 0,
      strategist: 0,
      mastermind: 0,
      legend: 0,
    },
    preferredMergeCounts: {},
    gridConfigRecords: {},
  };
}

function clamp01(val: unknown, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(0, Math.min(1, n));
}

/**
 * Safely migrates v1 settings -> v2 schema without losing user preferences.
 */
function migrateSettings(raw: Partial<ShapeGridSettings>): ShapeGridSettings {
  const def = createDefaultSettings();
  const master = clamp01(raw.masterVolume ?? raw.soundVolume, def.masterVolume);
  const gameplayCompat = typeof raw.gameplaySounds === 'boolean' ? raw.gameplaySounds : true;
  const celebCompat = typeof raw.celebrationSounds === 'boolean' ? raw.celebrationSounds : true;

  return {
    ...def,
    ...raw,
    schemaVersion: SHAPE_GRID_SCHEMA_VERSION,
    masterVolume: master,
    soundVolume: master,
    sfxVolume: clamp01(raw.sfxVolume, def.sfxVolume),
    musicVolume: clamp01(raw.musicVolume, def.musicVolume),
    moveSound: typeof raw.moveSound === 'boolean' ? raw.moveSound : gameplayCompat,
    mergeSound: typeof raw.mergeSound === 'boolean' ? raw.mergeSound : gameplayCompat,
    transformSound: typeof raw.transformSound === 'boolean' ? raw.transformSound : celebCompat,
    badgeSound: typeof raw.badgeSound === 'boolean' ? raw.badgeSound : celebCompat,
    achievementSound: typeof raw.achievementSound === 'boolean' ? raw.achievementSound : celebCompat,
    victorySound: typeof raw.victorySound === 'boolean' ? raw.victorySound : celebCompat,
    vibrationEnabled: typeof raw.vibrationEnabled === 'boolean' ? raw.vibrationEnabled : true,
    animationSpeed:
      raw.animationSpeed === 'fast' || raw.animationSpeed === 'off' || raw.animationSpeed === 'normal'
        ? raw.animationSpeed
        : raw.reducedMotion
          ? 'off'
          : 'normal',
    randomBounds: { ...def.randomBounds, ...(raw.randomBounds ?? {}) },
  };
}

function safeReadLS<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function safeWriteLS<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

// === localStorage API ===
export function loadSettings(): ShapeGridSettings {
  const def = createDefaultSettings();
  const loaded = safeReadLS<Partial<ShapeGridSettings>>(KEYS.settings, def);
  const migrated = migrateSettings(loaded);
  if ((loaded.schemaVersion ?? 1) < SHAPE_GRID_SCHEMA_VERSION) {
    safeWriteLS(KEYS.settings, migrated);
  }
  return migrated;
}

export function saveSettings(settings: ShapeGridSettings): void {
  const normalized = migrateSettings(settings);
  safeWriteLS(KEYS.settings, normalized);
}

export function loadStats(): ShapeGridStats {
  const def = createDefaultStats();
  const loaded = safeReadLS<Partial<ShapeGridStats>>(KEYS.stats, def);
  return {
    ...def,
    ...loaded,
    bestEfficiencyEver: Math.max(
      loaded.bestEfficiencyEver ?? 0,
      loaded.bestEfficiencyInLongGame ?? 0
    ),
    modesPlayed: {
      quick: { ...def.modesPlayed.quick, ...(loaded.modesPlayed?.quick ?? {}) },
      unlimited: { ...def.modesPlayed.unlimited, ...(loaded.modesPlayed?.unlimited ?? {}) },
      wish: { ...def.modesPlayed.wish, ...(loaded.modesPlayed?.wish ?? {}) },
      random: { ...def.modesPlayed.random, ...(loaded.modesPlayed?.random ?? {}) },
    },
    difficultyPlays: { ...def.difficultyPlays, ...(loaded.difficultyPlays ?? {}) },
    preferredMergeCounts: { ...(loaded.preferredMergeCounts ?? {}) },
    gridConfigRecords: { ...(loaded.gridConfigRecords ?? {}) },
    discoveredShapes: Array.isArray(loaded.discoveredShapes)
      ? Array.from(new Set(loaded.discoveredShapes)).sort((a, b) => a - b)
      : [1],
  };
}

export function saveStats(stats: ShapeGridStats): void {
  safeWriteLS(KEYS.stats, stats);
}

export function loadPlayerProgress(): PlayerProgress {
  const def = computePlayerProgressFromXp(0);
  const loaded = safeReadLS<PlayerProgress>(KEYS.progress, def);
  return computePlayerProgressFromXp(loaded.xp ?? 0);
}

export function savePlayerProgress(progress: PlayerProgress): void {
  safeWriteLS(KEYS.progress, progress);
}

export function loadBadges(): BadgeProgressState {
  const def = createInitialBadgeState();
  const loaded = safeReadLS<BadgeProgressState>(KEYS.badges, def);
  const revealed = new Set([...def.revealedIds, ...(loaded.revealedIds ?? [])]);
  return {
    unlockedIds: Array.isArray(loaded.unlockedIds) ? loaded.unlockedIds : [],
    unlockedAt: loaded.unlockedAt ?? {},
    revealedIds: Array.from(revealed),
  };
}

export function saveBadges(badges: BadgeProgressState): void {
  safeWriteLS(KEYS.badges, badges);
}

export function loadStreaks(): StreakData {
  const def = createInitialStreakData();
  const loaded = safeReadLS<StreakData>(KEYS.streaks, def);
  return evaluateCurrentStreak({
    ...def,
    ...loaded,
    activeDates: Array.isArray(loaded.activeDates) ? loaded.activeDates : [],
    claimedMilestones: Array.isArray(loaded.claimedMilestones) ? loaded.claimedMilestones : [],
  });
}

export function saveStreaks(streaks: StreakData): void {
  safeWriteLS(KEYS.streaks, streaks);
}

// === IndexedDB API (Saved Games & History) ===
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
          db.createObjectStore(STORE_SESSIONS, { keyPath: 'mode' });
        }
        if (!db.objectStoreNames.contains(STORE_HISTORY)) {
          const store = db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
          store.createIndex('completedAt', 'completedAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export async function saveActiveSession(session: SavedSession): Promise<void> {
  const db = await openDb();
  if (!db) {
    safeWriteLS(`${LS_PREFIX}session_${session.mode}`, session);
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_SESSIONS, 'readwrite');
    tx.objectStore(STORE_SESSIONS).put(session);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadActiveSession(mode: GameMode): Promise<SavedSession | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(`${LS_PREFIX}session_${mode}`);
      return raw ? (JSON.parse(raw) as SavedSession) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SESSIONS, 'readonly');
    const req = tx.objectStore(STORE_SESSIONS).get(mode);
    req.onsuccess = () => resolve((req.result as SavedSession | undefined) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function loadAllActiveSessions(): Promise<SavedSession[]> {
  const db = await openDb();
  if (!db) {
    const modes: GameMode[] = ['quick', 'unlimited', 'wish', 'random'];
    const list: SavedSession[] = [];
    for (const m of modes) {
      const s = await loadActiveSession(m);
      if (s) list.push(s);
    }
    return list;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_SESSIONS, 'readonly');
    const req = tx.objectStore(STORE_SESSIONS).getAll();
    req.onsuccess = () => resolve((req.result as SavedSession[]) ?? []);
    req.onerror = () => resolve([]);
  });
}

export async function clearActiveSession(mode: GameMode): Promise<void> {
  const db = await openDb();
  if (!db) {
    try {
      window.localStorage.removeItem(`${LS_PREFIX}session_${mode}`);
    } catch {
      // ignore
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_SESSIONS, 'readwrite');
    tx.objectStore(STORE_SESSIONS).delete(mode);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function appendGameHistory(record: CompletedGameRecord): Promise<void> {
  const db = await openDb();
  if (!db) {
    const prev = await loadGameHistory();
    safeWriteLS(`${LS_PREFIX}history_fallback`, [record, ...prev].slice(0, 100));
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_HISTORY, 'readwrite');
    tx.objectStore(STORE_HISTORY).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadGameHistory(limit = 60): Promise<CompletedGameRecord[]> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = window.localStorage.getItem(`${LS_PREFIX}history_fallback`);
      const arr = raw ? (JSON.parse(raw) as CompletedGameRecord[]) : [];
      return arr.slice(0, limit);
    } catch {
      return [];
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_HISTORY, 'readonly');
    const req = tx.objectStore(STORE_HISTORY).getAll();
    req.onsuccess = () => {
      const items = ((req.result as CompletedGameRecord[]) ?? []).sort((a, b) =>
        b.completedAt.localeCompare(a.completedAt)
      );
      resolve(items.slice(0, limit));
    };
    req.onerror = () => resolve([]);
  });
}

// === Export & Import Player Data (Supports v1 & v2 backups with migration) ===
export async function exportShapeGridData(): Promise<ExportPayload> {
  const [activeSessions, gameHistory] = await Promise.all([
    loadAllActiveSessions(),
    loadGameHistory(200),
  ]);
  return {
    app: 'SHAPE_GRID',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    stats: loadStats(),
    progress: loadPlayerProgress(),
    badges: loadBadges(),
    streaks: loadStreaks(),
    activeSessions,
    gameHistory,
  };
}

export async function importShapeGridData(rawJson: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const version = Number(parsed?.schemaVersion);
    if (!parsed || parsed.app !== 'SHAPE_GRID' || (version !== 1 && version !== 2)) {
      return { ok: false, error: 'File is not a valid SHAPE GRID backup.' };
    }
    if (!parsed.settings || !parsed.stats || !parsed.badges || !parsed.streaks) {
      return { ok: false, error: 'Backup file is missing required player records.' };
    }

    saveSettings(migrateSettings(parsed.settings as Partial<ShapeGridSettings>));
    saveStats({ ...createDefaultStats(), ...(parsed.stats as Partial<ShapeGridStats>) });
    const progressObj = parsed.progress as Partial<PlayerProgress> | undefined;
    savePlayerProgress(computePlayerProgressFromXp(progressObj?.xp ?? 0));
    saveBadges({ ...createInitialBadgeState(), ...(parsed.badges as Partial<BadgeProgressState>) });
    saveStreaks(
      evaluateCurrentStreak({
        ...createInitialStreakData(),
        ...(parsed.streaks as Partial<StreakData>),
      })
    );

    if (Array.isArray(parsed.activeSessions)) {
      for (const session of parsed.activeSessions as SavedSession[]) {
        if (session && session.mode && Array.isArray(session.tiles)) {
          await saveActiveSession(session);
        }
      }
    }

    if (Array.isArray(parsed.gameHistory)) {
      for (const rec of (parsed.gameHistory as CompletedGameRecord[]).slice(0, 200)) {
        if (rec && rec.id) {
          await appendGameHistory(rec);
        }
      }
    }

    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}

/**
 * Resets ONLY SHAPE GRID storage namespaces (`shape_grid_v1_*` & `shape_grid_db_v1`).
 * Never touches POWER GRID (`power_grid_*`) or any unrelated storage.
 */
export async function resetAllShapeGridData(): Promise<void> {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LS_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore
  }

  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_SESSIONS, STORE_HISTORY], 'readwrite');
      tx.objectStore(STORE_SESSIONS).clear();
      tx.objectStore(STORE_HISTORY).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
}
