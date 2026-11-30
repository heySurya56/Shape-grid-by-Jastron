/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useState } from 'react';
import type { ActiveGameId } from './games/shape-grid/types';
import { ShapeGridApp } from './games/shape-grid/ShapeGridApp';

const PowerGridApp = lazy(() => import('./games/power-grid/PowerGridApp'));

const ACTIVE_GAME_KEY = 'grid_collection_active_game';

/**
 * Two-Game Collection Root Shell:
 * Hosts both SHAPE GRID and POWER GRID as completely independent games
 * with isolated modules, engines, storage namespaces, and player progression.
 */
export default function App() {
  const [activeGame, setActiveGame] = useState<ActiveGameId>(() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_GAME_KEY);
      if (saved === 'power-grid' || saved === 'shape-grid') return saved;
    } catch {
      // ignore
    }
    return 'shape-grid';
  });

  const switchGame = (next: ActiveGameId) => {
    setActiveGame(next);
    try {
      window.localStorage.setItem(ACTIVE_GAME_KEY, next);
    } catch {
      // ignore
    }
  };

  if (activeGame === 'power-grid') {
    return (
      <Suspense
        fallback={
          <div className="min-h-[100dvh] flex items-center justify-center bg-[#0B0F17] text-slate-400 text-xs">
            Loading POWER GRID...
          </div>
        }
      >
        <PowerGridApp onSwitchToShapeGrid={() => switchGame('shape-grid')} />
      </Suspense>
    );
  }

  return <ShapeGridApp onSwitchToPowerGrid={() => switchGame('power-grid')} />;
}
