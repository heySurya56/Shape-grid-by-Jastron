import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type {
  CompletedPowerRun,
  ConfigHighScoreRecord,
  PowerBadgeState,
  PowerCelebrationItem,
  PowerConfig,
  PowerDirection,
  PowerGridScreen,
  PowerPlayerProgress,
  PowerSession,
  PowerSettings,
  PowerStats,
  PowerStreakData,
} from './types';
import { powerSoundEngine } from './audio/soundEngine';
import { AchievementOverlay } from './components/AchievementOverlay';
import { createInitialBadgeState, evaluatePowerBadges } from './engine/badges';
import { compareBigIntStr, maxBigIntStr } from './engine/bigIntMath';
import {
  applyMoveToSession,
  createDefaultQuickConfig,
  createPowerSession,
  isValidCompletedSession,
  undoSessionMove,
} from './engine/powerEngine';
import {
  awardPlayerXp,
  calculateMoveXp,
  createInitialPlayerProgress,
} from './engine/progression';
import {
  createInitialStreakData,
  getEffectiveCurrentStreak,
  recordCompletedValidGameDay,
} from './engine/streaks';
import {
  appendPowerHistory,
  buildBackupPayload,
  createInitialSettings,
  createInitialStats,
  hydratePowerStore,
  importBackupPayload,
  loadPowerSettings,
  persistActiveSession,
  persistConfigRecords,
  persistPowerBadges,
  persistPowerProgress,
  persistPowerStats,
  persistPowerStreaks,
  resetOnlyPowerGridData,
  savePowerSettings,
  savePowerSummaryCache,
} from './storage/storageService';
import { PowerGameplayScreen } from './screens/PowerGameplayScreen';
import { PowerHomeScreen } from './screens/PowerHomeScreen';
import { PowerSetupScreen } from './screens/PowerSetupScreen';
import { studioTokens, syncStudioThemeMeta } from '../../shared/ui/tokens';

const PowerBadgesScreen = lazy(() =>
  import('./screens/PowerBadgesScreen').then((m) => ({ default: m.PowerBadgesScreen }))
);
const PowerStreaksScreen = lazy(() =>
  import('./screens/PowerStreaksScreen').then((m) => ({ default: m.PowerStreaksScreen }))
);
const PowerStatsScreen = lazy(() =>
  import('./screens/PowerStatsScreen').then((m) => ({ default: m.PowerStatsScreen }))
);
const PowerSettingsScreen = lazy(() =>
  import('./screens/PowerSettingsScreen').then((m) => ({ default: m.PowerSettingsScreen }))
);
const PowerHowToPlayScreen = lazy(() =>
  import('./screens/PowerHowToPlayScreen').then((m) => ({ default: m.PowerHowToPlayScreen }))
);

interface PowerGridAppProps {
  onSwitchToShapeGrid: () => void;
  onReturnToCollection?: () => void;
}

export const PowerGridApp: React.FC<PowerGridAppProps> = ({
  onSwitchToShapeGrid,
  onReturnToCollection,
}) => {
  const [screen, setScreen] = useState<PowerGridScreen>('home');
  const [returnScreen, setReturnScreen] = useState<PowerGridScreen>('home');
  const [hydrated, setHydrated] = useState(false);

  const [settings, setSettings] = useState<PowerSettings>(() => loadPowerSettings());
  const [stats, setStats] = useState<PowerStats>(() => createInitialStats());
  const [progress, setProgress] = useState<PowerPlayerProgress>(() => createInitialPlayerProgress());
  const [badges, setBadges] = useState<PowerBadgeState>(() => createInitialBadgeState());
  const [streaks, setStreaks] = useState<PowerStreakData>(() => createInitialStreakData());
  const [configRecords, setConfigRecords] = useState<Record<string, ConfigHighScoreRecord>>({});
  const [activeSession, setActiveSession] = useState<PowerSession | null>(null);
  const [history, setHistory] = useState<CompletedPowerRun[]>([]);
  const [celebrationQueue, setCelebrationQueue] = useState<PowerCelebrationItem[]>([]);

  // Refs for latest state during rapid keyboard/swipe bursts
  const stateRef = useRef({
    stats,
    progress,
    badges,
    streaks,
    configRecords,
    activeSession,
  });
  stateRef.current = { stats, progress, badges, streaks, configRecords, activeSession };

  // Hydrate isolated IndexedDB store on mount
  useEffect(() => {
    let active = true;
    hydratePowerStore().then((store) => {
      if (!active) return;
      setStats(store.stats);
      setProgress(store.progress);
      setBadges(store.badges);
      setStreaks(store.streaks);
      setConfigRecords(store.configRecords);
      setActiveSession(store.activeSession);
      setHistory(store.history);
      setHydrated(true);
    });
    return () => {
      active = false;
      powerSoundEngine.stopMusicLoop();
    };
  }, []);

  // Sync theme (light / dark / system) & reduced motion
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);

  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion);
    syncStudioThemeMeta(isDark);
  }, [isDark, settings.reducedMotion]);

  // Configure audio engine whenever settings change
  useEffect(() => {
    powerSoundEngine.configure({
      soundEnabled: settings.soundEnabled,
      sfxVolume: settings.sfxVolume,
      musicEnabled: settings.musicEnabled,
      musicVolume: settings.musicVolume,
      vibrationEnabled: settings.vibrationEnabled,
    });
  }, [
    settings.soundEnabled,
    settings.sfxVolume,
    settings.musicEnabled,
    settings.musicVolume,
    settings.vibrationEnabled,
  ]);

  // Keep lightweight collection summary cache fresh
  useEffect(() => {
    if (!hydrated) return;
    savePowerSummaryCache({
      level: progress.level,
      title: progress.title,
      highestScoreStr: stats.highestScoreStr,
      badgesEarned: badges.unlockedIds.length,
      currentStreak: getEffectiveCurrentStreak(streaks),
      hasActiveSession: Boolean(activeSession && !activeSession.isGameOver && activeSession.moves > 0),
    });
  }, [hydrated, progress, stats.highestScoreStr, badges.unlockedIds.length, streaks, activeSession]);

  // Android / browser hardware back navigation support
  const navigateTo = useCallback(
    (next: PowerGridScreen, from?: PowerGridScreen) => {
      if (from) setReturnScreen(from);
      else if (screen !== next && next === 'settings') setReturnScreen(screen);
      else if (next !== 'settings') setReturnScreen('home');

      setScreen(next);
      if (typeof window !== 'undefined' && next !== 'home') {
        try {
          window.history.pushState({ pgScreen: next }, '');
        } catch {
          // ignore in restricted iframes
        }
      }
    },
    [screen]
  );

  useEffect(() => {
    const onPopState = () => {
      if (celebrationQueue.length > 0) {
        setCelebrationQueue((q) => q.slice(1));
        return;
      }
      if (screen !== 'home') {
        setScreen(screen === 'settings' ? returnScreen : 'home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [screen, returnScreen, celebrationQueue.length]);

  // Live 1-second session duration timer during active gameplay
  useEffect(() => {
    if (screen !== 'gameplay' || !activeSession || activeSession.isGameOver || celebrationQueue.length > 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSession((prev) => {
        if (!prev || prev.isGameOver) return prev;
        return { ...prev, durationSeconds: prev.durationSeconds + 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [screen, activeSession?.id, activeSession?.isGameOver, celebrationQueue.length]);

  const updateSettings = useCallback((patch: Partial<PowerSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      savePowerSettings(next);
      return next;
    });
  }, []);

  /**
   * Finalizes a completed (or restarted valid) game session:
   * records IndexedDB game history, updates completed game counters, updates daily streak
   * strictly for valid completed runs, and checks streak/completion badges.
   */
  const finalizeSessionIfValid = useCallback(
    (
      sessionToFinish: PowerSession,
      currentStats: PowerStats,
      currentProgress: PowerPlayerProgress,
      currentStreaks: PowerStreakData,
      currentBadges: PowerBadgeState
    ): {
      nextStats: PowerStats;
      nextProgress: PowerPlayerProgress;
      nextStreaks: PowerStreakData;
      nextBadges: PowerBadgeState;
      queued: PowerCelebrationItem[];
    } => {
      const queued: PowerCelebrationItem[] = [];
      if (sessionToFinish.validSessionCounted || !isValidCompletedSession(sessionToFinish)) {
        return {
          nextStats: currentStats,
          nextProgress: currentProgress,
          nextStreaks: currentStreaks,
          nextBadges: currentBadges,
          queued,
        };
      }

      const runRecord: CompletedPowerRun = {
        id: sessionToFinish.id,
        configKey: sessionToFinish.configKey,
        config: sessionToFinish.config,
        scoreStr: sessionToFinish.scoreStr,
        highestExponent: sessionToFinish.maxExponent,
        highestTileValueStr: sessionToFinish.maxTileValueStr,
        moves: sessionToFinish.moves,
        merges: sessionToFinish.merges,
        durationSeconds: sessionToFinish.durationSeconds,
        reachedTarget: sessionToFinish.reachedTarget,
        usedUndo: sessionToFinish.hasUsedUndo,
        completedAt: Date.now(),
      };
      appendPowerHistory(runRecord).catch(() => {});
      setHistory((prev) => [runRecord, ...prev.filter((r) => r.id !== runRecord.id)].slice(0, 60));

      const diffKey = sessionToFinish.config.difficulty;
      const baseKey = String(sessionToFinish.config.base);
      const nextStats: PowerStats = {
        ...currentStats,
        totalCompletedValidGames: currentStats.totalCompletedValidGames + 1,
        totalPlaySeconds: currentStats.totalPlaySeconds + sessionToFinish.durationSeconds,
        bestByDifficulty: {
          ...currentStats.bestByDifficulty,
          [diffKey]: {
            ...currentStats.bestByDifficulty[diffKey],
            completedGames: currentStats.bestByDifficulty[diffKey].completedGames + 1,
          },
        },
        bestByBase: currentStats.bestByBase[baseKey]
          ? {
              ...currentStats.bestByBase,
              [baseKey]: {
                ...currentStats.bestByBase[baseKey],
                completedGames: currentStats.bestByBase[baseKey].completedGames + 1,
              },
            }
          : currentStats.bestByBase,
      };

      // Daily streak (counts ONLY on completed valid game sessions, 1 per local calendar day)
      const streakOutcome = recordCompletedValidGameDay(currentStreaks);
      const nextStreaks = streakOutcome.next;

      // Completion + streak XP
      let xpBonus = 25;
      for (const m of streakOutcome.newlyReachedMilestones) {
        xpBonus += m.bonusXp;
        queued.push({
          id: `streak_${m.days}_${Date.now()}`,
          kind: 'streak',
          days: m.days,
          bonusXp: m.bonusXp,
        });
      }

      const xpRes = awardPlayerXp(currentProgress, xpBonus);
      let nextProgress = xpRes.next;
      if (xpRes.leveledUp) {
        queued.push({
          id: `lvl_${nextProgress.level}_${Date.now()}`,
          kind: 'level',
          newLevel: nextProgress.level,
          title: nextProgress.title,
        });
      }

      // Evaluate badges after completion + streak update
      const badgeEval = evaluatePowerBadges(currentBadges, {
        stats: nextStats,
        streak: nextStreaks,
        progress: nextProgress,
        session: sessionToFinish,
        justCompletedValidGame: true,
      });

      const nextBadges = badgeEval.nextState;
      if (badgeEval.totalRewardXp > 0) {
        const badgeXpRes = awardPlayerXp(nextProgress, badgeEval.totalRewardXp);
        nextProgress = badgeXpRes.next;
        if (badgeXpRes.leveledUp) {
          queued.push({
            id: `lvl_b_${nextProgress.level}_${Date.now()}`,
            kind: 'level',
            newLevel: nextProgress.level,
            title: nextProgress.title,
          });
        }
      }

      let runningCount = currentBadges.unlockedIds.length;
      for (const b of badgeEval.newlyUnlocked) {
        runningCount += 1;
        queued.push({
          id: `badge_${b.id}_${Date.now()}`,
          kind: 'badge',
          badge: b,
          totalEarned: runningCount,
        });
      }
      if (badgeEval.batchUnlockedEvent) {
        queued.push({
          id: `batch_${badgeEval.batchUnlockedEvent.batchNumber}_${Date.now()}`,
          kind: 'batch',
          batchNumber: badgeEval.batchUnlockedEvent.batchNumber,
          newlyRevealedCount: badgeEval.batchUnlockedEvent.newlyRevealedCount,
          totalRevealed: badgeEval.batchUnlockedEvent.totalRevealed,
          totalBadges: 50,
        });
      }

      return { nextStats, nextProgress, nextStreaks, nextBadges, queued };
    },
    []
  );

  const startNewGame = useCallback(
    (config: PowerConfig) => {
      powerSoundEngine.unlockOnGesture();

      const cur = stateRef.current;
      let workingStats = cur.stats;
      let workingProgress = cur.progress;
      let workingStreaks = cur.streaks;
      let workingBadges = cur.badges;
      const queued: PowerCelebrationItem[] = [];

      // If replacing an unfinished valid game, credit it cleanly once
      if (cur.activeSession && !cur.activeSession.isGameOver && !cur.activeSession.validSessionCounted) {
        const fin = finalizeSessionIfValid(
          cur.activeSession,
          workingStats,
          workingProgress,
          workingStreaks,
          workingBadges
        );
        workingStats = fin.nextStats;
        workingProgress = fin.nextProgress;
        workingStreaks = fin.nextStreaks;
        workingBadges = fin.nextBadges;
        queued.push(...fin.queued);
      }

      const fresh = createPowerSession(config);
      const gridKey = `${fresh.config.rows}x${fresh.config.cols}`;
      const baseKey = String(fresh.config.base);
      const diffKey = fresh.config.difficulty;

      const distinctGrids = workingStats.distinctGridSizesPlayed.includes(gridKey)
        ? workingStats.distinctGridSizesPlayed
        : [...workingStats.distinctGridSizesPlayed, gridKey];

      const prevGridStat = workingStats.bestByGridSize[gridKey] ?? {
        gridKey,
        rows: fresh.config.rows,
        cols: fresh.config.cols,
        gamesPlayed: 0,
        bestScoreStr: '0',
        highestExponent: 0,
      };
      const prevBaseStat = workingStats.bestByBase[baseKey] ?? {
        base: fresh.config.base,
        gamesPlayed: 0,
        completedGames: 0,
        bestScoreStr: '0',
        highestExponent: 0,
        highestTileValueStr: '0',
        totalMerges: 0,
      };

      const nextStats: PowerStats = {
        ...workingStats,
        totalGamesPlayed: workingStats.totalGamesPlayed + 1,
        distinctGridSizesPlayed: distinctGrids,
        rectangularGamesPlayed:
          workingStats.rectangularGamesPlayed + (fresh.config.rows !== fresh.config.cols ? 1 : 0),
        bestByDifficulty: {
          ...workingStats.bestByDifficulty,
          [diffKey]: {
            ...workingStats.bestByDifficulty[diffKey],
            gamesPlayed: workingStats.bestByDifficulty[diffKey].gamesPlayed + 1,
          },
        },
        bestByGridSize: {
          ...workingStats.bestByGridSize,
          [gridKey]: {
            ...prevGridStat,
            gamesPlayed: prevGridStat.gamesPlayed + 1,
          },
        },
        bestByBase: {
          ...workingStats.bestByBase,
          [baseKey]: {
            ...prevBaseStat,
            gamesPlayed: prevBaseStat.gamesPlayed + 1,
          },
        },
      };

      // Update per-config games played counter
      const prevRec = cur.configRecords[fresh.configKey];
      const nextRecords: Record<string, ConfigHighScoreRecord> = {
        ...cur.configRecords,
        [fresh.configKey]: prevRec
          ? { ...prevRec, gamesPlayed: prevRec.gamesPlayed + 1, updatedAt: Date.now() }
          : {
              configKey: fresh.configKey,
              base: fresh.config.base,
              rows: fresh.config.rows,
              cols: fresh.config.cols,
              mergeCount: fresh.config.mergeCount,
              difficulty: fresh.config.difficulty,
              bestScoreStr: '0',
              highestExponent: fresh.maxExponent,
              highestTileValueStr: fresh.maxTileValueStr,
              bestMoves: 0,
              gamesPlayed: 1,
              updatedAt: Date.now(),
            },
      };

      // Evaluate discovery badges (e.g., Grid Explorer, Puzzle Explorer)
      const badgeEval = evaluatePowerBadges(workingBadges, {
        stats: nextStats,
        streak: workingStreaks,
        progress: workingProgress,
        session: fresh,
      });
      workingBadges = badgeEval.nextState;
      if (badgeEval.totalRewardXp > 0) {
        const xpRes = awardPlayerXp(workingProgress, badgeEval.totalRewardXp);
        workingProgress = xpRes.next;
        if (xpRes.leveledUp) {
          queued.push({
            id: `lvl_s_${workingProgress.level}_${Date.now()}`,
            kind: 'level',
            newLevel: workingProgress.level,
            title: workingProgress.title,
          });
        }
      }
      let countSoFar = cur.badges.unlockedIds.length;
      for (const b of badgeEval.newlyUnlocked) {
        countSoFar += 1;
        queued.push({ id: `badge_${b.id}_${Date.now()}`, kind: 'badge', badge: b, totalEarned: countSoFar });
      }
      if (badgeEval.batchUnlockedEvent) {
        queued.push({
          id: `batch_${badgeEval.batchUnlockedEvent.batchNumber}_${Date.now()}`,
          kind: 'batch',
          batchNumber: badgeEval.batchUnlockedEvent.batchNumber,
          newlyRevealedCount: badgeEval.batchUnlockedEvent.newlyRevealedCount,
          totalRevealed: badgeEval.batchUnlockedEvent.totalRevealed,
          totalBadges: 50,
        });
      }

      setActiveSession(fresh);
      setStats(nextStats);
      setProgress(workingProgress);
      setStreaks(workingStreaks);
      setBadges(workingBadges);
      setConfigRecords(nextRecords);
      if (queued.length > 0) {
        setCelebrationQueue((prev) => [...prev, ...queued]);
      }

      updateSettings({ lastCustomConfig: fresh.config });
      persistActiveSession(fresh).catch(() => {});
      persistPowerStats(nextStats).catch(() => {});
      persistPowerProgress(workingProgress).catch(() => {});
      persistPowerStreaks(workingStreaks).catch(() => {});
      persistPowerBadges(workingBadges).catch(() => {});
      persistConfigRecords(nextRecords).catch(() => {});

      navigateTo('gameplay');
    },
    [finalizeSessionIfValid, navigateTo, updateSettings]
  );

  const handleMove = useCallback(
    (dir: PowerDirection) => {
      powerSoundEngine.unlockOnGesture();

      const cur = stateRef.current;
      const session = cur.activeSession;
      if (!session || session.isGameOver) return;
      if (session.reachedTarget && !session.continuedPastTarget) return;

      const applied = applyMoveToSession(session, dir);
      if (!applied) return;

      const { session: movedSession, outcome } = applied;
      let nextSession = movedSession;

      // Play tactile audio cue
      if (outcome.mergesInMove > 0) {
        powerSoundEngine.playMerge(outcome.highestMergedExponent, outcome.mergesInMove);
      } else {
        powerSoundEngine.playMove();
      }
      if (outcome.reachedTarget && !session.reachedTarget) {
        powerSoundEngine.playVictory();
      }
      if (outcome.isGameOver) {
        powerSoundEngine.playGameOver();
      }

      // Check per-configuration record break
      const prevConfigRec = cur.configRecords[nextSession.configKey];
      const prevHadBest = prevConfigRec && compareBigIntStr(prevConfigRec.bestScoreStr, '0') > 0;
      const justBrokeRecord =
        Boolean(prevHadBest) &&
        compareBigIntStr(nextSession.scoreStr, prevConfigRec.bestScoreStr) > 0 &&
        compareBigIntStr(session.scoreStr, prevConfigRec.bestScoreStr) <= 0;

      const nextConfigRec: ConfigHighScoreRecord = {
        configKey: nextSession.configKey,
        base: nextSession.config.base,
        rows: nextSession.config.rows,
        cols: nextSession.config.cols,
        mergeCount: nextSession.config.mergeCount,
        difficulty: nextSession.config.difficulty,
        bestScoreStr: maxBigIntStr(prevConfigRec?.bestScoreStr ?? '0', nextSession.scoreStr),
        highestExponent: Math.max(prevConfigRec?.highestExponent ?? 0, nextSession.maxExponent),
        highestTileValueStr: maxBigIntStr(
          prevConfigRec?.highestTileValueStr ?? '0',
          nextSession.maxTileValueStr
        ),
        bestMoves:
          compareBigIntStr(nextSession.scoreStr, prevConfigRec?.bestScoreStr ?? '0') >= 0
            ? nextSession.moves
            : (prevConfigRec?.bestMoves ?? nextSession.moves),
        gamesPlayed: prevConfigRec?.gamesPlayed ?? 1,
        updatedAt: Date.now(),
      };
      const nextRecords = {
        ...cur.configRecords,
        [nextSession.configKey]: nextConfigRec,
      };

      // Update lifetime stats
      const diffKey = nextSession.config.difficulty;
      const gridKey = `${nextSession.config.rows}x${nextSession.config.cols}`;
      const baseKey = String(nextSession.config.base);
      const prevDiff = cur.stats.bestByDifficulty[diffKey];
      const prevGrid = cur.stats.bestByGridSize[gridKey] ?? {
        gridKey,
        rows: nextSession.config.rows,
        cols: nextSession.config.cols,
        gamesPlayed: 1,
        bestScoreStr: '0',
        highestExponent: 0,
      };
      const prevBase = cur.stats.bestByBase[baseKey] ?? {
        base: nextSession.config.base,
        gamesPlayed: 1,
        completedGames: 0,
        bestScoreStr: '0',
        highestExponent: 0,
        highestTileValueStr: '0',
        totalMerges: 0,
      };

      let nextStats: PowerStats = {
        ...cur.stats,
        totalMoves: cur.stats.totalMoves + 1,
        totalMerges: cur.stats.totalMerges + outcome.mergesInMove,
        highestScoreStr: maxBigIntStr(cur.stats.highestScoreStr, nextSession.scoreStr),
        highestExponent: Math.max(cur.stats.highestExponent, nextSession.maxExponent),
        highestTileValueStr: maxBigIntStr(
          cur.stats.highestTileValueStr,
          nextSession.maxTileValueStr
        ),
        highestSingleMoveMerges: Math.max(
          cur.stats.highestSingleMoveMerges,
          outcome.mergesInMove
        ),
        totalChainMoves: cur.stats.totalChainMoves + (outcome.mergesInMove >= 2 ? 1 : 0),
        recordsBrokenCount: cur.stats.recordsBrokenCount + (justBrokeRecord ? 1 : 0),
        noUndoHighExponent: !nextSession.hasUsedUndo
          ? Math.max(cur.stats.noUndoHighExponent, nextSession.maxExponent)
          : cur.stats.noUndoHighExponent,
        bestByDifficulty: {
          ...cur.stats.bestByDifficulty,
          [diffKey]: {
            ...prevDiff,
            bestScoreStr: maxBigIntStr(prevDiff.bestScoreStr, nextSession.scoreStr),
            highestExponent: Math.max(prevDiff.highestExponent, nextSession.maxExponent),
            highestTileValueStr: maxBigIntStr(
              prevDiff.highestTileValueStr,
              nextSession.maxTileValueStr
            ),
          },
        },
        bestByGridSize: {
          ...cur.stats.bestByGridSize,
          [gridKey]: {
            ...prevGrid,
            bestScoreStr: maxBigIntStr(prevGrid.bestScoreStr, nextSession.scoreStr),
            highestExponent: Math.max(prevGrid.highestExponent, nextSession.maxExponent),
          },
        },
        bestByBase: {
          ...cur.stats.bestByBase,
          [baseKey]: {
            ...prevBase,
            bestScoreStr: maxBigIntStr(prevBase.bestScoreStr, nextSession.scoreStr),
            highestExponent: Math.max(prevBase.highestExponent, nextSession.maxExponent),
            highestTileValueStr: maxBigIntStr(
              prevBase.highestTileValueStr,
              nextSession.maxTileValueStr
            ),
            totalMerges: prevBase.totalMerges + outcome.mergesInMove,
          },
        },
      };

      // Award base-normalized move XP
      const moveXp = calculateMoveXp(outcome.mergedExponents, nextSession.config);
      const xpRes = awardPlayerXp(cur.progress, moveXp);
      let nextProgress = xpRes.next;
      let nextStreaks = cur.streaks;
      let nextBadges = cur.badges;
      const queued: PowerCelebrationItem[] = [];

      if (xpRes.leveledUp) {
        queued.push({
          id: `lvl_m_${nextProgress.level}_${Date.now()}`,
          kind: 'level',
          newLevel: nextProgress.level,
          title: nextProgress.title,
        });
      }

      // Evaluate achievements after move & state update
      const badgeEval = evaluatePowerBadges(nextBadges, {
        stats: nextStats,
        streak: nextStreaks,
        progress: nextProgress,
        session: nextSession,
        lastMoveMerges: outcome.mergesInMove,
        justBrokeRecord,
      });

      if (badgeEval.newlyUnlocked.length > 0 || badgeEval.batchUnlockedEvent) {
        let countSoFar = nextBadges.unlockedIds.length;
        nextBadges = badgeEval.nextState;

        if (badgeEval.totalRewardXp > 0) {
          const bXp = awardPlayerXp(nextProgress, badgeEval.totalRewardXp);
          nextProgress = bXp.next;
          if (bXp.leveledUp) {
            queued.push({
              id: `lvl_bm_${nextProgress.level}_${Date.now()}`,
              kind: 'level',
              newLevel: nextProgress.level,
              title: nextProgress.title,
            });
          }
        }

        for (const b of badgeEval.newlyUnlocked) {
          countSoFar += 1;
          queued.push({
            id: `badge_${b.id}_${Date.now()}`,
            kind: 'badge',
            badge: b,
            totalEarned: countSoFar,
          });
        }
        if (badgeEval.batchUnlockedEvent) {
          queued.push({
            id: `batch_${badgeEval.batchUnlockedEvent.batchNumber}_${Date.now()}`,
            kind: 'batch',
            batchNumber: badgeEval.batchUnlockedEvent.batchNumber,
            newlyRevealedCount: badgeEval.batchUnlockedEvent.newlyRevealedCount,
            totalRevealed: badgeEval.batchUnlockedEvent.totalRevealed,
            totalBadges: 50,
          });
        }
      }

      // If game just ended, finalize valid session & daily streak
      if (nextSession.isGameOver && !nextSession.validSessionCounted) {
        const fin = finalizeSessionIfValid(
          nextSession,
          nextStats,
          nextProgress,
          nextStreaks,
          nextBadges
        );
        nextStats = fin.nextStats;
        nextProgress = fin.nextProgress;
        nextStreaks = fin.nextStreaks;
        nextBadges = fin.nextBadges;
        queued.push(...fin.queued);
        nextSession = { ...nextSession, validSessionCounted: true };
      }

      // Play celebration audio if queued
      if (queued.length > 0) {
        const first = queued[0];
        if (first.kind === 'badge') powerSoundEngine.playBadge(first.badge.isMajor);
        else if (first.kind === 'level') powerSoundEngine.playLevelUp();
        else powerSoundEngine.playBadge(true);
      }

      // Commit state & persist asynchronously
      setActiveSession(nextSession);
      setStats(nextStats);
      setProgress(nextProgress);
      setStreaks(nextStreaks);
      setBadges(nextBadges);
      setConfigRecords(nextRecords);
      if (queued.length > 0) {
        setCelebrationQueue((prev) => [...prev, ...queued]);
      }

      persistActiveSession(nextSession.isGameOver ? null : nextSession).catch(() => {});
      persistPowerStats(nextStats).catch(() => {});
      persistPowerProgress(nextProgress).catch(() => {});
      persistPowerStreaks(nextStreaks).catch(() => {});
      persistPowerBadges(nextBadges).catch(() => {});
      persistConfigRecords(nextRecords).catch(() => {});
    },
    [finalizeSessionIfValid]
  );

  const handleUndo = useCallback(() => {
    const session = stateRef.current.activeSession;
    if (!session) return;
    const restored = undoSessionMove(session);
    if (!restored) return;
    setActiveSession(restored);
    persistActiveSession(restored).catch(() => {});
  }, []);

  const handleContinueCelebration = useCallback(() => {
    setCelebrationQueue((prev) => {
      const next = prev.slice(1);
      if (next.length > 0) {
        const head = next[0];
        if (head.kind === 'badge') powerSoundEngine.playBadge(head.badge.isMajor);
        else if (head.kind === 'level') powerSoundEngine.playLevelUp();
        else powerSoundEngine.playBadge(true);
      }
      return next;
    });
  }, []);

  const handleExportBackup = useCallback(() => {
    const payload = buildBackupPayload(settings, {
      stats,
      progress,
      badges,
      streaks,
      configRecords,
      activeSession,
      history,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `power-grid-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [settings, stats, progress, badges, streaks, configRecords, activeSession, history]);

  const handleImportBackup = useCallback(async (jsonText: string) => {
    const res = await importBackupPayload(jsonText);
    if (!res.ok) {
      return { ok: false, message: res.error };
    }
    setSettings(res.settings);
    setStats(res.store.stats);
    setProgress(res.store.progress);
    setBadges(res.store.badges);
    setStreaks(res.store.streaks);
    setConfigRecords(res.store.configRecords);
    setActiveSession(res.store.activeSession);
    setHistory(res.store.history);
    return { ok: true, message: 'POWER GRID backup imported and restored successfully.' };
  }, []);

  const handleResetPowerData = useCallback(async () => {
    await resetOnlyPowerGridData();
    const freshSettings = createInitialSettings();
    const freshStats = createInitialStats();
    const freshProgress = createInitialPlayerProgress();
    const freshBadges = createInitialBadgeState();
    const freshStreaks = createInitialStreakData();
    savePowerSettings(freshSettings);
    setSettings(freshSettings);
    setStats(freshStats);
    setProgress(freshProgress);
    setBadges(freshBadges);
    setStreaks(freshStreaks);
    setConfigRecords({});
    setActiveSession(null);
    setHistory([]);
    setCelebrationQueue([]);
  }, []);

  const fallbackLoader = (
    <div className="min-h-[100dvh] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
      Loading POWER GRID...
    </div>
  );

  return (
    <div className={studioTokens.shell}>
      {screen === 'home' && (
        <PowerHomeScreen
          isDark={isDark}
          onToggleTheme={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
          stats={stats}
          progress={progress}
          badges={badges}
          streaks={streaks}
          activeSession={activeSession}
          onResumeSession={() => navigateTo('gameplay')}
          onStartQuickPlay={() => startNewGame(createDefaultQuickConfig())}
          onStartEndless={() =>
            startNewGame({
              base: 3,
              rows: 5,
              cols: 5,
              mergeCount: 2,
              startingExponent: 1,
              initialTileCount: 5,
              difficulty: 'strategist',
              targetExponent: null,
              modeLabel: 'endless',
            })
          }
          onNavigate={(next) => navigateTo(next)}
          onSwitchToShapeGrid={onSwitchToShapeGrid}
          onReturnToCollection={onReturnToCollection}
        />
      )}

      {screen === 'setup' && (
        <PowerSetupScreen
          initialConfig={settings.lastCustomConfig}
          configRecords={configRecords}
          onStart={startNewGame}
          onBack={() => navigateTo('home')}
        />
      )}

      {screen === 'gameplay' && activeSession && (
        <PowerGameplayScreen
          session={activeSession}
          configRecord={configRecords[activeSession.configKey]}
          progress={progress}
          soundEnabled={settings.soundEnabled}
          reducedMotion={settings.reducedMotion}
          showTouchControls={settings.showTouchControls}
          isOverlayBlocking={celebrationQueue.length > 0}
          onMove={handleMove}
          onUndo={handleUndo}
          onRestart={() => startNewGame(activeSession.config)}
          onContinuePastTarget={() => {
            const updated = { ...activeSession, continuedPastTarget: true };
            setActiveSession(updated);
            persistActiveSession(updated).catch(() => {});
          }}
          onToggleSound={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
          onToggleTouchControls={() =>
            updateSettings({ showTouchControls: !settings.showTouchControls })
          }
          onOpenSettings={() => navigateTo('settings', 'gameplay')}
          onOpenSetup={() => navigateTo('setup')}
          onExitHome={() => navigateTo('home')}
        />
      )}

      {screen === 'badges' && (
        <Suspense fallback={fallbackLoader}>
          <PowerBadgesScreen
            badgeState={badges}
            stats={stats}
            streak={streaks}
            progress={progress}
            onBack={() => navigateTo('home')}
          />
        </Suspense>
      )}

      {screen === 'streaks' && (
        <Suspense fallback={fallbackLoader}>
          <PowerStreaksScreen streaks={streaks} onBack={() => navigateTo('home')} />
        </Suspense>
      )}

      {screen === 'statistics' && (
        <Suspense fallback={fallbackLoader}>
          <PowerStatsScreen
            stats={stats}
            progress={progress}
            badges={badges}
            streaks={streaks}
            configRecords={configRecords}
            history={history}
            onBack={() => navigateTo('home')}
          />
        </Suspense>
      )}

      {screen === 'settings' && (
        <Suspense fallback={fallbackLoader}>
          <PowerSettingsScreen
            settings={settings}
            onUpdateSettings={updateSettings}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetPowerData={handleResetPowerData}
            onBack={() => navigateTo(returnScreen)}
          />
        </Suspense>
      )}

      {screen === 'how-to-play' && (
        <Suspense fallback={fallbackLoader}>
          <PowerHowToPlayScreen onBack={() => navigateTo('home')} />
        </Suspense>
      )}

      {/* Queued Achievement, Batch Discovery, Level-Up & Streak Celebration Overlay */}
      <AchievementOverlay queue={celebrationQueue} onContinue={handleContinueCelebration} />
    </div>
  );
};

export default PowerGridApp;
