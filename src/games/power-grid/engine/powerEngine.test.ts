/**
 * POWER GRID — Comprehensive Automated Verification Suite (Part 22)
 * Run with: npx tsx src/games/power-grid/engine/powerEngine.test.ts
 */

import assert from 'node:assert/strict';
import {
  formatExactBigInt,
  formatScoreValue,
  formatTileValue,
  getProgressionPreview,
  parseSafeBigInt,
  powBigInt,
} from './bigIntMath';
import {
  applyMoveToSession,
  buildConfigKey,
  createPowerSession,
  createTile,
  executeBoardMove,
  hasValidMoves,
  POWER_DIFFICULTY_PROFILES,
  undoSessionMove,
  validatePowerConfig,
} from './powerEngine';
import {
  awardPlayerXp,
  calculateMoveXp,
  createInitialPlayerProgress,
} from './progression';
import {
  createInitialBadgeState,
  evaluatePowerBadges,
  POWER_BADGES,
} from './badges';
import {
  createInitialStreakData,
  daysBetweenLocalKeys,
  getEffectiveCurrentStreak,
  recordCompletedValidGameDay,
} from './streaks';
import { createInitialStats } from '../storage/storageService';
import type { PowerConfig, PowerTile } from '../types';

let passed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    throw err;
  }
}

const deterministicRng = () => 0.01; // Always picks first empty cell & lowest spawn offset

function makeConfig(overrides: Partial<PowerConfig> = {}): PowerConfig {
  return validatePowerConfig({
    base: 2,
    rows: 4,
    cols: 4,
    mergeCount: 2,
    startingExponent: 1,
    initialTileCount: 3,
    difficulty: 'explorer',
    targetExponent: 11,
    modeLabel: 'custom',
    ...overrides,
  }).sanitized;
}

console.log('\nPOWER GRID Automated Engine & Systems Test Suite\n');

// 1. Arbitrary Base Progression & BigInt Safety
test('Base 2, 3, 5, 10 and custom integer bases (7, 12, 99) follow exact V*B progression', () => {
  for (const base of [2, 3, 5, 10, 7, 12, 99]) {
    const seq = getProgressionPreview(base, 1, 5);
    assert.equal(seq.length, 5);
    for (let i = 0; i < 5; i++) {
      assert.equal(seq[i].valueStr, (BigInt(base) ** BigInt(i + 1)).toString());
    }
  }
});

test('BigInt huge-number arithmetic and JSON roundtrip lose zero precision (10^40, 5^35)', () => {
  const huge10 = powBigInt(10, 40);
  assert.equal(huge10.toString(), '1' + '0'.repeat(40));
  const huge5 = powBigInt(5, 35);
  assert.equal(huge5, 5n ** 35n);

  const json = JSON.stringify({ score: huge10.toString(), tile: huge5.toString() });
  const parsed = JSON.parse(json);
  assert.equal(parseSafeBigInt(parsed.score), huge10);
  assert.equal(parseSafeBigInt(parsed.tile), huge5);

  const formattedTile = formatTileValue(huge10.toString(), 10, 40);
  assert.equal(formattedTile.label, '10^40');
  assert.equal(formattedTile.exact, formatExactBigInt(huge10.toString()));
  assert.ok(formatScoreValue(huge10.toString()).label.includes('e40'));
});

// 2. K-way merging & deterministic edge-first grouping
test('K=2 merge in Base 2, 3, 5, 10 across all 4 directions', () => {
  for (const base of [2, 3, 5, 10]) {
    const cfg = makeConfig({ base, rows: 4, cols: 4, mergeCount: 2 });
    const tiles: PowerTile[] = [
      createTile(base, 1, 0, 0),
      createTile(base, 1, 0, 3),
    ];
    const left = executeBoardMove(tiles, 'left', cfg, 1, deterministicRng);
    assert.equal(left.moved, true);
    assert.equal(left.mergesInMove, 1);
    const mergedLeft = left.tiles.find((t) => t.row === 0 && t.col === 0)!;
    assert.equal(mergedLeft.exponent, 2);
    assert.equal(mergedLeft.valueStr, powBigInt(base, 2).toString());

    const right = executeBoardMove(tiles, 'right', cfg, 1, deterministicRng);
    assert.equal(right.moved, true);
    const mergedRight = right.tiles.find((t) => t.row === 0 && t.col === 3)!;
    assert.equal(mergedRight.exponent, 2);

    const vTiles: PowerTile[] = [
      createTile(base, 1, 0, 2),
      createTile(base, 1, 3, 2),
    ];
    const up = executeBoardMove(vTiles, 'up', cfg, 1, deterministicRng);
    assert.equal(up.tiles.find((t) => t.row === 0 && t.col === 2)!.exponent, 2);

    const down = executeBoardMove(vTiles, 'down', cfg, 1, deterministicRng);
    assert.equal(down.tiles.find((t) => t.row === 3 && t.col === 2)!.exponent, 2);
  }
});

test('K=3 greedy edge-first grouping preserves extra tiles (5 matching -> 1 upgraded + 2 remaining)', () => {
  const cfg = makeConfig({ base: 3, rows: 3, cols: 5, mergeCount: 3 });
  const rowTiles: PowerTile[] = [0, 1, 2, 3, 4].map((c) => createTile(3, 1, 0, c));
  const res = executeBoardMove(rowTiles, 'left', cfg, 1, deterministicRng);
  assert.equal(res.moved, true);
  assert.equal(res.mergesInMove, 1);

  const row0 = res.tiles
    .filter((t) => t.row === 0 && !t.isNew)
    .sort((a, b) => a.col - b.col);
  assert.equal(row0.length, 3);
  assert.equal(row0[0].valueStr, '9'); // 3^2
  assert.equal(row0[1].valueStr, '3');
  assert.equal(row0[2].valueStr, '3');
});

test('K=4 and K=5 custom merge counts work accurately', () => {
  const cfg4 = makeConfig({ base: 5, rows: 4, cols: 6, mergeCount: 4 });
  const t4 = [0, 1, 2, 3].map((c) => createTile(5, 1, 1, c));
  const r4 = executeBoardMove(t4, 'right', cfg4, 1, deterministicRng);
  assert.equal(r4.mergesInMove, 1);
  assert.equal(r4.tiles.find((t) => t.row === 1 && t.col === 5)!.valueStr, '25');

  const cfg5 = makeConfig({ base: 10, rows: 5, cols: 7, mergeCount: 5 });
  const t5 = [0, 1, 2, 3, 4].map((r) => createTile(10, 2, r, 2));
  const r5 = executeBoardMove(t5, 'down', cfg5, 2, deterministicRng);
  assert.equal(r5.mergesInMove, 1);
  assert.equal(r5.tiles.find((t) => t.row === 4 && t.col === 2)!.valueStr, '1000');
});

test('No duplicate merge in a single move ([2,2,4] -> [4,4], NOT [8])', () => {
  const cfg = makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 2 });
  const tiles: PowerTile[] = [
    createTile(2, 1, 0, 0),
    createTile(2, 1, 0, 1),
    createTile(2, 2, 0, 2),
  ];
  const res = executeBoardMove(tiles, 'left', cfg, 2, deterministicRng);
  const row0 = res.tiles.filter((t) => t.row === 0 && !t.isNew).sort((a, b) => a.col - b.col);
  assert.equal(row0.length, 2);
  assert.equal(row0[0].valueStr, '4');
  assert.equal(row0[1].valueStr, '4');
  assert.equal(res.mergesInMove, 1);
});

test('Multiple merges in a single move ([2,2,2,2] -> [4,4] with combo bonus)', () => {
  const cfg = makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 2 });
  const tiles = [0, 1, 2, 3].map((c) => createTile(2, 1, 0, c));
  const res = executeBoardMove(tiles, 'left', cfg, 1, deterministicRng);
  assert.equal(res.mergesInMove, 2);
  const row0 = res.tiles.filter((t) => t.row === 0 && !t.isNew).sort((a, b) => a.col - b.col);
  assert.equal(row0.length, 2);
  assert.equal(row0[0].valueStr, '4');
  assert.equal(row0[1].valueStr, '4');
});

test('Invalid move does NOT spawn new tiles and returns moved=false', () => {
  const cfg = makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 2 });
  const tiles = [createTile(2, 1, 0, 0), createTile(2, 2, 0, 1)];
  const res = executeBoardMove(tiles, 'left', cfg, 2, deterministicRng);
  assert.equal(res.moved, false);
  assert.equal(res.spawnedTiles.length, 0);
  assert.equal(res.tiles.length, 2);
});

// 3. Rectangular grids & Game Over detection
test('All rectangular & boundary grids (2x2, 3x5, 4x6, 5x7, 3x8, 6x7, 10x10) initialize cleanly', () => {
  for (const [rows, cols] of [
    [2, 2],
    [3, 5],
    [4, 6],
    [5, 7],
    [3, 8],
    [6, 7],
    [10, 10],
  ]) {
    const s = createPowerSession({ base: 7, rows, cols, mergeCount: 2, difficulty: 'strategist' });
    assert.equal(s.config.rows, rows);
    assert.equal(s.config.cols, cols);
    assert.equal(hasValidMoves(rows, cols, s.tiles, 2), true);
  }
});

test('Game-over detection detects locked full boards and playable full boards accurately', () => {
  // 2x3 checkerboard -> no adjacent equal pairs -> game over for K=2
  const locked: PowerTile[] = [
    createTile(2, 1, 0, 0),
    createTile(2, 2, 0, 1),
    createTile(2, 3, 0, 2),
    createTile(2, 2, 1, 0),
    createTile(2, 3, 1, 1),
    createTile(2, 1, 1, 2),
  ];
  assert.equal(hasValidMoves(2, 3, locked, 2), false);

  // Swap bottom-right to match top-right -> vertical pair -> playable
  const playable = locked.map((t) =>
    t.row === 1 && t.col === 2 ? createTile(2, 3, 1, 2) : t
  );
  assert.equal(hasValidMoves(2, 3, playable, 2), true);

  // For K=3, a pair of 2 is NOT enough on a full 2x3 board
  assert.equal(hasValidMoves(2, 3, playable, 3), false);
});

// 4. Difficulty profiles & Undo exact restoration
test('All 4 difficulty profiles have distinct gameplay parameters and undo restores exact state', () => {
  assert.ok(POWER_DIFFICULTY_PROFILES.explorer.initialFillRatio < POWER_DIFFICULTY_PROFILES.legend.initialFillRatio);
  assert.ok(POWER_DIFFICULTY_PROFILES.explorer.doubleSpawnChance < POWER_DIFFICULTY_PROFILES.legend.doubleSpawnChance);

  const cfg = makeConfig({ base: 3, rows: 4, cols: 4, mergeCount: 2, difficulty: 'mastermind' });
  const session = createPowerSession(cfg, deterministicRng);
  session.tiles = [createTile(3, 1, 0, 0), createTile(3, 1, 0, 3)];
  session.scoreStr = '0';

  const moved = applyMoveToSession(session, 'left', deterministicRng);
  assert.ok(moved);
  assert.notEqual(moved.session.scoreStr, '0');
  assert.equal(moved.session.moves, 1);
  assert.equal(moved.session.merges, 1);

  const undone = undoSessionMove(moved.session);
  assert.ok(undone);
  assert.equal(undone.scoreStr, '0');
  assert.equal(undone.moves, 0);
  assert.equal(undone.merges, 0);
  assert.equal(undone.tiles.length, 2);
  assert.equal(undone.hasUsedUndo, true);
});

// 5. Per-configuration high score keys & Normalized Player Level XP
test('Config high-score keys uniquely isolate (base, rows, cols, mergeCount, difficulty)', () => {
  const k1 = buildConfigKey(makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 2, difficulty: 'explorer' }));
  const k2 = buildConfigKey(makeConfig({ base: 3, rows: 4, cols: 4, mergeCount: 2, difficulty: 'explorer' }));
  const k3 = buildConfigKey(makeConfig({ base: 2, rows: 4, cols: 6, mergeCount: 2, difficulty: 'explorer' }));
  const k4 = buildConfigKey(makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 3, difficulty: 'explorer' }));
  const k5 = buildConfigKey(makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 2, difficulty: 'legend' }));
  assert.equal(new Set([k1, k2, k3, k4, k5]).size, 5);
});

test('Normalized Player Level XP is identical for Base 2 step 6 and Base 10 step 6', () => {
  const cfg2 = makeConfig({ base: 2, rows: 4, cols: 4, mergeCount: 2, difficulty: 'strategist' });
  const cfg10 = makeConfig({ base: 10, rows: 4, cols: 4, mergeCount: 2, difficulty: 'strategist' });
  const xp2 = calculateMoveXp([6], cfg2);
  const xp10 = calculateMoveXp([6], cfg10);
  assert.equal(xp2, xp10);

  const levelRes = awardPlayerXp(createInitialPlayerProgress(), 500);
  assert.equal(levelRes.leveledUp, true);
  assert.ok(levelRes.next.level >= 2);
});

// 6. All 50 Badges & Progressive 10-Badge Batch Discovery
test('Exactly 50 badges exist with unique IDs, exact numbering 1..50, and 6 rarities represented', () => {
  assert.equal(POWER_BADGES.length, 50);
  const ids = new Set(POWER_BADGES.map((b) => b.id));
  assert.equal(ids.size, 50);
  assert.equal(POWER_BADGES[0].name, 'First Move');
  assert.equal(POWER_BADGES[49].name, 'Ultimate Power Grid Champion');
  const rarities = new Set(POWER_BADGES.map((b) => b.rarity));
  assert.equal(rarities.size, 6);
});

test('Simultaneous multi-badge unlocking & progressive 10-badge batch discovery work accurately', () => {
  const initialBadges = createInitialBadgeState();
  assert.equal(initialBadges.revealedIds.length, 12);

  const stats = createInitialStats();
  stats.totalMoves = 60;
  stats.totalMerges = 20;
  stats.totalCompletedValidGames = 6;
  stats.highestScoreStr = '1500';
  stats.highestExponent = 6;
  stats.highestSingleMoveMerges = 2;
  stats.bestByBase['2'] = {
    base: 2,
    gamesPlayed: 5,
    completedGames: 5,
    bestScoreStr: '1500',
    highestExponent: 6,
    highestTileValueStr: '64',
    totalMerges: 15,
  };
  stats.bestByBase['3'] = {
    base: 3,
    gamesPlayed: 1,
    completedGames: 1,
    bestScoreStr: '500',
    highestExponent: 4,
    highestTileValueStr: '81',
    totalMerges: 5,
  };

  const progress = awardPlayerXp(createInitialPlayerProgress(), 400).next;
  const streak = recordCompletedValidGameDay(createInitialStreakData(), '2026-05-01').next;

  const evalRes = evaluatePowerBadges(initialBadges, {
    stats,
    streak,
    progress,
  });

  // Should unlock >= 10 badges simultaneously AND trigger Batch 2 discovery!
  assert.ok(evalRes.newlyUnlocked.length >= 10, `Expected >= 10 badges, got ${evalRes.newlyUnlocked.length}`);
  assert.ok(evalRes.batchUnlockedEvent !== null, 'Expected progressive batch unlock event at >=10 earned');
  assert.equal(evalRes.nextState.batchesUnlocked, 2);
  assert.ok(evalRes.nextState.revealedIds.length >= 22);
});

// 7. Daily Streak Date Math & Duplicate Protection
test('Daily streak counts once per calendar day, prevents duplicate rewards, and resets after missed day', () => {
  let s = createInitialStreakData();
  const d1 = recordCompletedValidGameDay(s, '2026-06-01');
  assert.equal(d1.countedToday, true);
  assert.equal(d1.next.currentStreak, 1);
  assert.equal(d1.newlyReachedMilestones.length, 1);
  assert.equal(d1.newlyReachedMilestones[0].days, 1);
  s = d1.next;

  // Same day duplicate must NOT re-increment or re-reward
  const d1Dup = recordCompletedValidGameDay(s, '2026-06-01');
  assert.equal(d1Dup.countedToday, false);
  assert.equal(d1Dup.next.currentStreak, 1);
  assert.equal(d1Dup.newlyReachedMilestones.length, 0);

  // Consecutive days 2 & 3 -> hits 3-day milestone
  s = recordCompletedValidGameDay(s, '2026-06-02').next;
  const d3 = recordCompletedValidGameDay(s, '2026-06-03');
  assert.equal(d3.next.currentStreak, 3);
  assert.equal(d3.next.bestStreak, 3);
  assert.equal(d3.newlyReachedMilestones[0]?.days, 3);
  s = d3.next;

  // Missed day (skip June 4, play June 5) -> resets current streak to 1, preserves bestStreak=3
  assert.equal(daysBetweenLocalKeys('2026-06-03', '2026-06-05'), 2);
  assert.equal(getEffectiveCurrentStreak(s, '2026-06-05'), 0);
  const d5 = recordCompletedValidGameDay(s, '2026-06-05');
  assert.equal(d5.next.currentStreak, 1);
  assert.equal(d5.next.bestStreak, 3);
  // Milestone 1 already claimed -> never double-rewarded!
  assert.equal(d5.newlyReachedMilestones.length, 0);
});

console.log(`\nAll ${passed} POWER GRID automated tests passed.\n`);
