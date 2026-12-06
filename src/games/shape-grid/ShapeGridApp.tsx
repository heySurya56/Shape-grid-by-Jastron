import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type {
  BadgeDefinition,
  BadgeProgressState,
  CompletedGameRecord,
  DifficultyLevel,
  Direction,
  GameConfig,
  GameMode,
  PlayerProgress,
  RandomBounds,
  SavedSession,
  ShapeGridScreen,
  ShapeGridSettings,
  ShapeGridStats,
  StreakData,
  Tile,
} from './types';
import {
  createQuickPlayConfig,
  createUnlimitedConfig,
  executeMove,
  generateInitialBoard,
} from './engine/boardEngine';
import { generateRandomGame, type GeneratedRandomSetup } from './engine/randomGenerator';
import { calculateSessionXp, computePlayerProgressFromXp } from './engine/scoring';
import { evaluateBadges } from './engine/badges';
import { recordDailyActivity } from './engine/streaks';
import { getShapeDefinition } from './shapes/shapeEngine';
import { soundEngine } from './audio/soundEngine';
import {
  appendGameHistory,
  clearActiveSession,
  createDefaultSettings,
  createDefaultStats,
  exportShapeGridData,
  importShapeGridData,
  loadAllActiveSessions,
  loadBadges,
  loadGameHistory,
  loadPlayerProgress,
  loadSettings,
  loadStats,
  loadStreaks,
  resetAllShapeGridData,
  saveActiveSession,
  saveBadges,
  savePlayerProgress,
  saveSettings,
  saveStats,
  saveStreaks,
} from './storage/storageService';
import {
  CelebrationQueue,
  type CelebrationItem,
} from './components/CelebrationQueue';
import { BadgeRewardModal } from './components/BadgeRewardModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HomeScreen } from './screens/HomeScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { studioTokens, syncStudioThemeMeta } from '../../shared/ui/tokens';

// Lazy-load nonessential screens to keep initial payload ultra-lightweight
const QuickPlayScreen = lazy(() =>
  import('./screens/QuickPlayScreen').then((m) => ({ default: m.QuickPlayScreen }))
);
const UnlimitedScreen = lazy(() =>
  import('./screens/UnlimitedScreen').then((m) => ({ default: m.UnlimitedScreen }))
);
const YourWishScreen = lazy(() =>
  import('./screens/YourWishScreen').then((m) => ({ default: m.YourWishScreen }))
);
const RandomScreen = lazy(() =>
  import('./screens/RandomScreen').then((m) => ({ default: m.RandomScreen }))
);
const BadgesScreen = lazy(() =>
  import('./screens/BadgesScreen').then((m) => ({ default: m.BadgesScreen }))
);
const StreaksScreen = lazy(() =>
  import('./screens/StreaksScreen').then((m) => ({ default: m.StreaksScreen }))
);
const StatisticsScreen = lazy(() =>
  import('./screens/StatisticsScreen').then((m) => ({ default: m.StatisticsScreen }))
);
const SettingsScreen = lazy(() =>
  import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen }))
);

function makeSessionId(): string {
  return `sg_run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function createFreshSession(config: GameConfig, prebuiltTiles?: Tile[]): SavedSession {
  const tiles =
    prebuiltTiles && prebuiltTiles.length > 0 ? prebuiltTiles : generateInitialBoard(config);
  const highest = tiles.reduce((m, t) => Math.max(m, t.level), 1);
  const nowIso = new Date().toISOString();
  return {
    id: makeSessionId(),
    mode: config.mode,
    config,
    tiles,
    score: 0,
    moves: 0,
    merges: 0,
    highestShape: highest,
    comboStreak: 0,
    targetReached: false,
    continuedPastTarget: false,
    isGameOver: false,
    undoStack: [],
    startedAt: nowIso,
    updatedAt: nowIso,
    validSessionCountedForStreak: false,
  };
}

interface ShapeGridAppProps {
  onSwitchToPowerGrid?: () => void;
  onReturnToCollection?: () => void;
}

export const ShapeGridApp: React.FC<ShapeGridAppProps> = ({
  onSwitchToPowerGrid,
  onReturnToCollection,
}) => {
  const [screen, setScreen] = useState<ShapeGridScreen>('home');
  const [returnScreen, setReturnScreen] = useState<ShapeGridScreen>('home');
  const [settings, setSettings] = useState<ShapeGridSettings>(() => loadSettings());
  const [stats, setStats] = useState<ShapeGridStats>(() => loadStats());
  const [progress, setProgress] = useState<PlayerProgress>(() => loadPlayerProgress());
  const [badges, setBadges] = useState<BadgeProgressState>(() => loadBadges());
  const [streaks, setStreaks] = useState<StreakData>(() => loadStreaks());

  const [savedSessions, setSavedSessions] = useState<Partial<Record<GameMode, SavedSession>>>({});
  const [activeSession, setActiveSession] = useState<SavedSession | null>(null);
  const [history, setHistory] = useState<CompletedGameRecord[]>([]);

  const [isPaused, setIsPaused] = useState(false);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [lastXpEarned, setLastXpEarned] = useState(0);
  const [celebrations, setCelebrations] = useState<CelebrationItem[]>([]);
  const [badgeRewardQueue, setBadgeRewardQueue] = useState<BadgeDefinition[]>([]);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
      : true
  );

  // Hydrate IndexedDB active sessions & game history on mount
  const hydrateIndexedDb = useCallback(async () => {
    const [sessions, hist] = await Promise.all([
      loadAllActiveSessions(),
      loadGameHistory(60),
    ]);
    const map: Partial<Record<GameMode, SavedSession>> = {};
    for (const s of sessions) {
      if (s && s.mode && !s.isGameOver) {
        map[s.mode] = s;
      }
    }
    setSavedSessions(map);
    setHistory(hist);
  }, []);

  useEffect(() => {
    hydrateIndexedDb();
  }, [hydrateIndexedDb]);

  // Watch system color scheme changes
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const isDark =
    settings.appearance === 'dark' ||
    (settings.appearance === 'system' && systemPrefersDark);

  // Sync Tailwind dark, reduced-motion, fast-motion, and unified studio theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle(
      'reduced-motion',
      settings.reducedMotion || settings.animationSpeed === 'off'
    );
    root.classList.toggle(
      'fast-motion',
      !settings.reducedMotion && settings.animationSpeed === 'fast'
    );
    syncStudioThemeMeta(isDark);
  }, [isDark, settings.reducedMotion, settings.animationSpeed]);

  // Unified screen navigation + Android / browser hardware back support
  const navigateTo = useCallback(
    (next: ShapeGridScreen, from?: ShapeGridScreen) => {
      if (from) setReturnScreen(from);
      else if (screen !== next && next === 'settings') setReturnScreen(screen);
      else if (next !== 'settings') setReturnScreen('home');

      setScreen(next);
      if (typeof window !== 'undefined' && next !== 'home') {
        try {
          window.history.pushState({ sgScreen: next }, '');
        } catch {
          // ignore in restricted iframes
        }
      }
    },
    [screen]
  );

  useEffect(() => {
    const onPopState = () => {
      if (badgeRewardQueue.length > 0) {
        setBadgeRewardQueue((prev) => prev.slice(1));
        return;
      }
      if (screen !== 'home') {
        if (screen === 'gameplay' && !isPaused && activeSession && !activeSession.isGameOver) {
          setIsPaused(true);
          return;
        }
        setIsPaused(false);
        setScreen(screen === 'settings' ? returnScreen : 'home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [screen, returnScreen, isPaused, activeSession, badgeRewardQueue.length]);

  // Sync sound, music & haptics engine
  useEffect(() => {
    soundEngine.configure(settings);
  }, [settings]);

  const enqueueCelebrations = useCallback((items: CelebrationItem[]) => {
    if (items.length === 0) return;
    setCelebrations((prev) => [...prev, ...items]);
  }, []);

  const dismissCurrentCelebration = useCallback(() => {
    setCelebrations((prev) => prev.slice(1));
  }, []);

  const enqueueBadgeRewards = useCallback((unlocked: BadgeDefinition[]) => {
    if (unlocked.length === 0) return;
    setBadgeRewardQueue((prev) => [...prev, ...unlocked]);
  }, []);

  const dismissCurrentBadgeReward = useCallback(() => {
    setBadgeRewardQueue((prev) => prev.slice(1));
    soundEngine.play('click');
  }, []);

  const updateSettings = useCallback((patch: Partial<ShapeGridSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveSettings(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const currentlyDark =
        prev.appearance === 'dark' || (prev.appearance === 'system' && systemPrefersDark);
      const next: ShapeGridSettings = {
        ...prev,
        appearance: currentlyDark ? 'light' : 'dark',
      };
      saveSettings(next);
      return next;
    });
  }, [systemPrefersDark]);

  // Record a new game start into stats & badges
  const registerGameStart = useCallback(
    (session: SavedSession) => {
      const { config, tiles } = session;
      const gridKey = `${config.rows}x${config.cols}`;
      const existingGrid = stats.gridConfigRecords[gridKey];
      const nextStats: ShapeGridStats = {
        ...stats,
        gamesPlayed: stats.gamesPlayed + 1,
        discoveredShapes: Array.from(
          new Set([...stats.discoveredShapes, ...tiles.map((t) => t.level)])
        ).sort((a, b) => a - b),
        modesPlayed: {
          ...stats.modesPlayed,
          [config.mode]: {
            ...stats.modesPlayed[config.mode],
            gamesPlayed: stats.modesPlayed[config.mode].gamesPlayed + 1,
          },
        },
        difficultyPlays: {
          ...stats.difficultyPlays,
          [config.difficulty]: (stats.difficultyPlays[config.difficulty] ?? 0) + 1,
        },
        preferredMergeCounts: {
          ...stats.preferredMergeCounts,
          [config.mergeCount]: (stats.preferredMergeCounts[config.mergeCount] ?? 0) + 1,
        },
        gridConfigRecords: {
          ...stats.gridConfigRecords,
          [gridKey]: {
            key: gridKey,
            rows: config.rows,
            cols: config.cols,
            bestScore: existingGrid?.bestScore ?? 0,
            highestShape: Math.max(existingGrid?.highestShape ?? 1, session.highestShape),
            gamesPlayed: (existingGrid?.gamesPlayed ?? 0) + 1,
          },
        },
      };
      setStats(nextStats);
      saveStats(nextStats);

      const { updated: nextBadges, newlyUnlocked } = evaluateBadges(
        badges,
        nextStats,
        progress,
        streaks
      );
      if (newlyUnlocked.length > 0 || nextBadges.revealedIds.length !== badges.revealedIds.length) {
        setBadges(nextBadges);
        saveBadges(nextBadges);
      }
      if (newlyUnlocked.length > 0) {
        soundEngine.play('badge');
        enqueueBadgeRewards(newlyUnlocked);
      }
    },
    [stats, badges, progress, streaks, enqueueBadgeRewards]
  );

  // Launch a brand-new game session
  const launchSession = useCallback(
    (config: GameConfig, prebuiltTiles?: Tile[]) => {
      const fresh = createFreshSession(config, prebuiltTiles);
      setActiveSession(fresh);
      setSavedSessions((prev) => ({ ...prev, [config.mode]: fresh }));
      saveActiveSession(fresh);
      registerGameStart(fresh);
      setIsPaused(false);
      setShowVictoryModal(false);
      setLastXpEarned(0);
      setScreen('gameplay');
      soundEngine.play('click');
    },
    [registerGameStart]
  );

  const resumeSavedMode = useCallback(
    (mode: GameMode) => {
      const existing = savedSessions[mode];
      if (!existing || existing.isGameOver) return;
      setActiveSession(existing);
      setIsPaused(false);
      setShowVictoryModal(false);
      setScreen('gameplay');
      soundEngine.play('click');
    },
    [savedSessions]
  );

  const handleQuickPlayNow = useCallback(() => {
    const existing = savedSessions.quick;
    if (existing && !existing.isGameOver && existing.moves > 0) {
      resumeSavedMode('quick');
      return;
    }
    const cfg = createQuickPlayConfig(settings.defaultBoardTheme, settings.defaultProgressionStyle);
    launchSession(cfg);
  }, [
    savedSessions.quick,
    resumeSavedMode,
    settings.defaultBoardTheme,
    settings.defaultProgressionStyle,
    launchSession,
  ]);

  const handleStartUnlimited = useCallback(
    (size: number, difficulty: DifficultyLevel) => {
      const cfg = createUnlimitedConfig(
        size,
        size,
        difficulty,
        settings.defaultBoardTheme,
        settings.defaultProgressionStyle
      );
      launchSession(cfg);
    },
    [settings.defaultBoardTheme, settings.defaultProgressionStyle, launchSession]
  );

  const handleLaunchRandom = useCallback(
    (setup: GeneratedRandomSetup) => {
      launchSession(setup.config, setup.initialTiles);
    },
    [launchSession]
  );

  // Core Move Handler
  const handleMove = useCallback(
    (direction: Direction) => {
      if (
        !activeSession ||
        isPaused ||
        activeSession.isGameOver ||
        showVictoryModal ||
        badgeRewardQueue.length > 0
      ) {
        return;
      }

      const result = executeMove(
        activeSession.tiles,
        direction,
        activeSession.config,
        activeSession.highestShape,
        activeSession.comboStreak
      );

      if (!result.moved) return;

      const snapshot = {
        tiles: activeSession.tiles,
        score: activeSession.score,
        moves: activeSession.moves,
        merges: activeSession.merges,
        highestShape: activeSession.highestShape,
        comboStreak: activeSession.comboStreak,
      };

      const nextScore = activeSession.score + result.scoreGained;
      const nextMoves = activeSession.moves + 1;
      const nextMerges = activeSession.merges + result.merges.length;
      const nextHighest = Math.max(activeSession.highestShape, result.highestLevelInBoard);
      const nextCombo = result.merges.length > 0 ? activeSession.comboStreak + 1 : 0;
      const justReachedTarget =
        result.reachedTarget && !activeSession.targetReached && !activeSession.continuedPastTarget;

      // Determine sound feedback
      if (result.isGameOver) {
        soundEngine.play('gameOver');
      } else if (justReachedTarget) {
        soundEngine.play('victory');
      } else if (result.newDiscoveryLevel !== null) {
        soundEngine.play(result.newDiscoveryLevel >= 10 ? 'highShape' : 'transform', {
          shapeLevel: result.newDiscoveryLevel,
        });
      } else if (result.merges.length > 0) {
        const peakMerge = result.merges.reduce((m, x) => Math.max(m, x.level), 2);
        soundEngine.play('merge', { shapeLevel: peakMerge, mergeCount: result.merges.length });
      } else {
        soundEngine.play('move');
      }

      const queuedToasts: CelebrationItem[] = [];

      if (result.newDiscoveryLevel !== null && result.newDiscoveryLevel >= 4) {
        const def = getShapeDefinition(
          result.newDiscoveryLevel,
          activeSession.config.progressionStyle
        );
        queuedToasts.push({
          id: `disc_${result.newDiscoveryLevel}_${Date.now()}`,
          kind: 'discovery',
          title: def.name,
          subtitle: 'Forged a higher geometric form',
          shapeLevel: result.newDiscoveryLevel,
        });
      }

      // 1. Daily Streak (1 active day per local calendar date after valid session)
      let nextStreaks = streaks;
      let countedForStreak = activeSession.validSessionCountedForStreak;
      if (!countedForStreak && (nextMoves >= 3 || nextMerges >= 1)) {
        const streakRes = recordDailyActivity(streaks);
        nextStreaks = streakRes.updated;
        countedForStreak = true;
        if (streakRes.countedNewDay) {
          setStreaks(nextStreaks);
          saveStreaks(nextStreaks);
          if (streakRes.newlyReachedMilestones.length > 0) {
            soundEngine.play('streak');
            for (const m of streakRes.newlyReachedMilestones) {
              queuedToasts.push({
                id: `stk_${m}_${Date.now()}`,
                kind: 'streak',
                title: `${m}-Day Streak Milestone`,
                subtitle: 'Consistent daily mastery recorded.',
                shapeLevel: Math.min(20, m + 4),
              });
            }
          }
        }
      }

      // 2. Build updated session
      const nextSession: SavedSession = {
        ...activeSession,
        tiles: result.tiles,
        score: nextScore,
        moves: nextMoves,
        merges: nextMerges,
        highestShape: nextHighest,
        comboStreak: nextCombo,
        targetReached: activeSession.targetReached || result.reachedTarget,
        isGameOver: result.isGameOver,
        undoStack: activeSession.config.allowUndo
          ? [...activeSession.undoStack.slice(-14), snapshot]
          : [],
        updatedAt: new Date().toISOString(),
        validSessionCountedForStreak: countedForStreak,
      };

      // 3. Update independent stats + grid config records
      const mode = activeSession.config.mode;
      const prevModeRec = stats.modesPlayed[mode];
      const efficiencyPct = nextMoves > 0 ? Math.round((nextMerges / nextMoves) * 100) : 0;
      const mergedLevels = result.merges.map((m) => m.level);
      const discoveredSet = new Set([...stats.discoveredShapes, ...mergedLevels, nextHighest]);
      const gridKey = `${activeSession.config.rows}x${activeSession.config.cols}`;
      const prevGrid = stats.gridConfigRecords[gridKey];

      const nextStats: ShapeGridStats = {
        ...stats,
        bestScoreOverall: Math.max(stats.bestScoreOverall, nextScore),
        highestShapeEver: Math.max(stats.highestShapeEver, nextHighest),
        totalMerges: stats.totalMerges + result.merges.length,
        totalMoves: stats.totalMoves + 1,
        totalScoreCumulative: stats.totalScoreCumulative + result.scoreGained,
        maxMergesInSingleMove: Math.max(stats.maxMergesInSingleMove, result.merges.length),
        bestEfficiencyEver:
          nextMoves >= 10
            ? Math.max(stats.bestEfficiencyEver, efficiencyPct)
            : stats.bestEfficiencyEver,
        bestEfficiencyInLongGame:
          result.isGameOver && nextMoves >= 50
            ? Math.max(stats.bestEfficiencyInLongGame, efficiencyPct)
            : stats.bestEfficiencyInLongGame,
        legendMaxMoves:
          activeSession.config.difficulty === 'legend'
            ? Math.max(stats.legendMaxMoves, nextMoves)
            : stats.legendMaxMoves,
        tripleMergeHighestShape:
          activeSession.config.mergeCount >= 3
            ? Math.max(stats.tripleMergeHighestShape, nextHighest)
            : stats.tripleMergeHighestShape,
        tallRandomBestScore:
          mode === 'random' && activeSession.config.rows >= 8
            ? Math.max(stats.tallRandomBestScore, nextScore)
            : stats.tallRandomBestScore,
        discoveredShapes: Array.from(discoveredSet).sort((a, b) => a - b),
        modesPlayed: {
          ...stats.modesPlayed,
          [mode]: {
            ...prevModeRec,
            bestScore: Math.max(prevModeRec.bestScore, nextScore),
            highestShape: Math.max(prevModeRec.highestShape, nextHighest),
            totalMerges: prevModeRec.totalMerges + result.merges.length,
          },
        },
        gridConfigRecords: {
          ...stats.gridConfigRecords,
          [gridKey]: {
            key: gridKey,
            rows: activeSession.config.rows,
            cols: activeSession.config.cols,
            bestScore: Math.max(prevGrid?.bestScore ?? 0, nextScore),
            highestShape: Math.max(prevGrid?.highestShape ?? 1, nextHighest),
            gamesPlayed: prevGrid?.gamesPlayed ?? 1,
          },
        },
      };

      // 4. Independent Player Level XP
      let nextProgress = progress;
      let earnedXpNow = 0;

      if (result.newDiscoveryLevel !== null) {
        earnedXpNow += Math.round(6 + result.newDiscoveryLevel * 2.5);
      }

      if (result.isGameOver) {
        const endXp = calculateSessionXp({
          config: activeSession.config,
          highestShape: nextHighest,
          merges: nextMerges,
          moves: nextMoves,
          reachedTarget: nextSession.targetReached,
        });
        earnedXpNow += endXp;
        setLastXpEarned(endXp);
      }

      if (earnedXpNow > 0) {
        nextProgress = computePlayerProgressFromXp(progress.xp + earnedXpNow);
        if (nextProgress.level > progress.level) {
          soundEngine.play('levelUp');
          queuedToasts.push({
            id: `lvl_${nextProgress.level}_${Date.now()}`,
            kind: 'levelUp',
            title: `Level ${nextProgress.level} · ${nextProgress.title}`,
            subtitle: 'Geometric mastery increased.',
          });
        }
        setProgress(nextProgress);
        savePlayerProgress(nextProgress);
      }

      // 5. Evaluate all 50 Badges live — blocking reward modal queue!
      const { updated: nextBadges, newlyUnlocked } = evaluateBadges(
        badges,
        nextStats,
        nextProgress,
        nextStreaks
      );
      if (newlyUnlocked.length > 0 || nextBadges.revealedIds.length !== badges.revealedIds.length) {
        setBadges(nextBadges);
        saveBadges(nextBadges);
      }
      if (newlyUnlocked.length > 0) {
        soundEngine.play('badge');
        enqueueBadgeRewards(newlyUnlocked);
      }

      setStats(nextStats);
      saveStats(nextStats);
      setActiveSession(nextSession);

      if (justReachedTarget) {
        setShowVictoryModal(true);
      }

      if (result.isGameOver) {
        const record: CompletedGameRecord = {
          id: nextSession.id,
          mode,
          rows: activeSession.config.rows,
          cols: activeSession.config.cols,
          difficulty: activeSession.config.difficulty,
          mergeCount: activeSession.config.mergeCount,
          score: nextScore,
          highestShape: nextHighest,
          moves: nextMoves,
          merges: nextMerges,
          efficiency: efficiencyPct,
          xpEarned: earnedXpNow,
          reachedTarget: nextSession.targetReached,
          completedAt: new Date().toISOString(),
        };
        appendGameHistory(record);
        setHistory((prev) => [record, ...prev].slice(0, 60));
        clearActiveSession(mode);
        setSavedSessions((prev) => {
          const copy = { ...prev };
          delete copy[mode];
          return copy;
        });
      } else {
        saveActiveSession(nextSession);
        setSavedSessions((prev) => ({ ...prev, [mode]: nextSession }));
      }

      if (queuedToasts.length > 0) {
        enqueueCelebrations(queuedToasts);
      }
    },
    [
      activeSession,
      isPaused,
      showVictoryModal,
      badgeRewardQueue.length,
      streaks,
      stats,
      progress,
      badges,
      enqueueBadgeRewards,
      enqueueCelebrations,
    ]
  );

  const handleUndo = useCallback(() => {
    if (!activeSession || !activeSession.config.allowUndo || activeSession.undoStack.length === 0) {
      return;
    }
    const prev = activeSession.undoStack[activeSession.undoStack.length - 1];
    const restored: SavedSession = {
      ...activeSession,
      tiles: prev.tiles,
      score: prev.score,
      moves: prev.moves,
      merges: prev.merges,
      highestShape: prev.highestShape,
      comboStreak: prev.comboStreak,
      isGameOver: false,
      undoStack: activeSession.undoStack.slice(0, -1),
      updatedAt: new Date().toISOString(),
    };
    setActiveSession(restored);
    saveActiveSession(restored);
    setSavedSessions((map) => ({ ...map, [restored.mode]: restored }));
    soundEngine.play('click');
  }, [activeSession]);

  const handleContinuePastVictory = useCallback(() => {
    if (!activeSession) return;
    const updated: SavedSession = {
      ...activeSession,
      continuedPastTarget: true,
    };
    setActiveSession(updated);
    saveActiveSession(updated);
    setSavedSessions((map) => ({ ...map, [updated.mode]: updated }));
    setShowVictoryModal(false);
    soundEngine.play('click');
  }, [activeSession]);

  const handleRestartActive = useCallback(() => {
    if (!activeSession) return;
    launchSession(activeSession.config);
  }, [activeSession, launchSession]);

  const handleRerollRandomFromGame = useCallback(() => {
    const setup = generateRandomGame(settings.randomBounds);
    soundEngine.play('reroll');
    launchSession(setup.config, setup.initialTiles);
  }, [settings.randomBounds, launchSession]);

  const handleExitHome = useCallback(() => {
    if (activeSession && !activeSession.isGameOver) {
      saveActiveSession(activeSession);
      setSavedSessions((map) => ({ ...map, [activeSession.mode]: activeSession }));
    }
    setIsPaused(false);
    setShowVictoryModal(false);
    setScreen('home');
  }, [activeSession]);

  const handleExportData = useCallback(async () => {
    const payload = await exportShapeGridData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shape-grid-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, []);

  const handleImportData = useCallback(
    async (jsonText: string) => {
      const res = await importShapeGridData(jsonText);
      if (res.ok) {
        setSettings(loadSettings());
        setStats(loadStats());
        setProgress(loadPlayerProgress());
        setBadges(loadBadges());
        setStreaks(loadStreaks());
        await hydrateIndexedDb();
      }
      return res;
    },
    [hydrateIndexedDb]
  );

  const handleResetAllData = useCallback(async () => {
    await resetAllShapeGridData();
    const defSettings = createDefaultSettings();
    const defStats = createDefaultStats();
    setSettings(defSettings);
    setStats(defStats);
    setProgress(computePlayerProgressFromXp(0));
    setBadges(loadBadges());
    setStreaks(loadStreaks());
    setSavedSessions({});
    setActiveSession(null);
    setHistory([]);
  }, []);

  const handleUpdateRandomBounds = useCallback(
    (bounds: RandomBounds) => {
      updateSettings({ randomBounds: bounds });
    },
    [updateSettings]
  );

  const activeStyle = activeSession?.config.progressionStyle ?? settings.defaultProgressionStyle;
  const effectiveReducedMotion = settings.reducedMotion || settings.animationSpeed === 'off';

  return (
    <div className={studioTokens.shell}>
      {/* Blocking Badge Reward Modal Queue (pauses gameplay input until player continues) */}
      <BadgeRewardModal
        queue={badgeRewardQueue}
        totalEarnedCount={badges.unlockedIds.length}
        progressionStyle={activeStyle}
        reducedMotion={effectiveReducedMotion}
        onContinue={dismissCurrentBadgeReward}
      />

      {/* Non-blocking notifications for shape discoveries, level ups, and streak milestones */}
      <CelebrationQueue
        queue={celebrations}
        progressionStyle={activeStyle}
        reducedMotion={effectiveReducedMotion}
        onDismissCurrent={dismissCurrentCelebration}
      />

      <OfflineIndicator />

      {screen === 'home' && (
        <HomeScreen
          settings={settings}
          isDark={isDark}
          stats={stats}
          progress={progress}
          badges={badges}
          streaks={streaks}
          unlimitedSession={savedSessions.unlimited ?? null}
          quickSession={savedSessions.quick ?? null}
          onQuickPlayNow={handleQuickPlayNow}
          onNavigate={(next) => navigateTo(next)}
          onToggleSound={toggleSound}
          onToggleTheme={toggleTheme}
          onSwitchToPowerGrid={onSwitchToPowerGrid}
          onReturnToCollection={onReturnToCollection}
        />
      )}

      {screen === 'gameplay' && activeSession && (
        <GameplayScreen
          session={activeSession}
          settings={settings}
          isDark={isDark}
          stats={stats}
          progress={progress}
          isPaused={isPaused}
          showVictoryModal={showVictoryModal}
          hasPendingBadgeReward={badgeRewardQueue.length > 0}
          lastXpEarned={lastXpEarned}
          onMove={handleMove}
          onUndo={handleUndo}
          onTogglePause={setIsPaused}
          onToggleSound={toggleSound}
          onToggleControlsPad={() => updateSettings({ showControlsPad: !settings.showControlsPad })}
          onOpenSettings={() => navigateTo('settings', 'gameplay')}
          onVolumeChange={(v) => updateSettings({ masterVolume: v, soundVolume: v })}
          onContinuePastVictory={handleContinuePastVictory}
          onRestart={handleRestartActive}
          onRerollRandom={handleRerollRandomFromGame}
          onExitHome={handleExitHome}
        />
      )}

      <Suspense
        fallback={
          <div className="min-h-[100dvh] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Loading SHAPE GRID...
          </div>
        }
      >
        {screen === 'quick-play' && (
          <QuickPlayScreen
            settings={settings}
            isDark={isDark}
            stats={stats}
            savedSession={savedSessions.quick ?? null}
            onBack={() => setScreen('home')}
            onResume={() => resumeSavedMode('quick')}
            onStartFresh={() =>
              launchSession(
                createQuickPlayConfig(settings.defaultBoardTheme, settings.defaultProgressionStyle)
              )
            }
          />
        )}

        {screen === 'unlimited' && (
          <UnlimitedScreen
            settings={settings}
            isDark={isDark}
            stats={stats}
            savedSession={savedSessions.unlimited ?? null}
            onBack={() => setScreen('home')}
            onContinue={() => resumeSavedMode('unlimited')}
            onStartNew={handleStartUnlimited}
          />
        )}

        {screen === 'your-wish' && (
          <YourWishScreen
            settings={settings}
            isDark={isDark}
            onBack={() => setScreen('home')}
            onLaunch={(cfg) => launchSession(cfg)}
          />
        )}

        {screen === 'random' && (
          <RandomScreen
            settings={settings}
            isDark={isDark}
            onBack={() => setScreen('home')}
            onUpdateBounds={handleUpdateRandomBounds}
            onRerollSound={() => soundEngine.play('reroll')}
            onLaunch={handleLaunchRandom}
          />
        )}

        {screen === 'badges' && (
          <BadgesScreen
            settings={settings}
            badges={badges}
            stats={stats}
            progress={progress}
            streaks={streaks}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'streaks' && (
          <StreaksScreen
            settings={settings}
            streaks={streaks}
            badges={badges}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'statistics' && (
          <StatisticsScreen
            settings={settings}
            stats={stats}
            progress={progress}
            badges={badges}
            streaks={streaks}
            history={history}
            onBack={() => setScreen('home')}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onBack={() => navigateTo(returnScreen)}
            onUpdateSettings={updateSettings}
            onTestSound={() => soundEngine.play('badge')}
            onExportData={handleExportData}
            onImportData={handleImportData}
            onResetAllData={handleResetAllData}
          />
        )}
      </Suspense>
    </div>
  );
};
