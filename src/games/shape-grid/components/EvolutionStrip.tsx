import React from 'react';
import type { ProgressionStyle } from '../types';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition } from '../shapes/shapeEngine';
import { ChevronRight } from 'lucide-react';

interface EvolutionStripProps {
  highestShape: number;
  targetShapeLevel: number | null;
  progressionStyle: ProgressionStyle;
  reducedMotion: boolean;
}

/**
 * Purely visual (number-free) progression ribbon showing how shapes evolve
 * from early forms to the player's current frontier and next silhouette.
 */
export const EvolutionStrip: React.FC<EvolutionStripProps> = ({
  highestShape,
  targetShapeLevel,
  progressionStyle,
  reducedMotion,
}) => {
  // Show a focused window of 7 shapes centered around the player's frontier
  const start = Math.max(1, highestShape - 4);
  const end = Math.max(start + 6, highestShape + 2);
  const levels: number[] = [];
  for (let l = start; l <= end; l++) {
    levels.push(l);
  }

  return (
    <div
      className="flex items-center justify-center gap-1 sm:gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/[0.04] dark:bg-white/[0.04] border border-slate-900/[0.07] dark:border-white/[0.07] max-w-full overflow-x-auto"
      aria-label="Shape evolution order"
    >
      {levels.map((lvl, idx) => {
        const def = getShapeDefinition(lvl, progressionStyle);
        const reached = lvl <= highestShape;
        const isCurrent = lvl === highestShape;
        const isTarget = targetShapeLevel !== null && lvl === targetShapeLevel;

        return (
          <React.Fragment key={lvl}>
            <div
              title={reached ? def.name : isTarget ? `Goal: ${def.name}` : 'Undiscovered form'}
              className={`relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl shrink-0 transition-transform ${
                isCurrent
                  ? 'bg-white dark:bg-slate-800 ring-1 ring-slate-900/15 dark:ring-white/25 scale-105 shadow-sm'
                  : reached
                    ? 'bg-white/60 dark:bg-slate-800/50'
                    : 'bg-slate-900/[0.03] dark:bg-white/[0.03] opacity-40 grayscale'
              }`}
            >
              <div className="w-7 h-7 flex items-center justify-center">
                <ShapeGlyph
                  level={lvl}
                  style={progressionStyle}
                  scaleInsideCell={false}
                  animated={!reducedMotion && isCurrent}
                />
              </div>
              {isTarget && (
                <span
                  className="absolute -bottom-0.5 w-3 h-0.5 rounded-full"
                  style={{ backgroundColor: def.primary }}
                />
              )}
            </div>
            {idx < levels.length - 1 && (
              <ChevronRight className="w-3 h-3 text-slate-400 dark:text-slate-600 shrink-0" aria-hidden="true" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
