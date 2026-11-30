import React, { useMemo, useRef } from 'react';
import type { BoardThemeId, Direction, ProgressionStyle, Tile } from '../types';
import { BOARD_THEMES } from '../themes/themes';
import { ShapeGlyph } from '../shapes/ShapeGlyph';
import { getShapeDefinition } from '../shapes/shapeEngine';

interface ShapeBoardProps {
  rows: number;
  cols: number;
  tiles: Tile[];
  themeId: BoardThemeId;
  progressionStyle: ProgressionStyle;
  isDark: boolean;
  reducedMotion: boolean;
  interactive?: boolean;
  compact?: boolean;
  swipeSensitivity?: 'low' | 'medium' | 'high';
  onSwipe?: (dir: Direction) => void;
  maxWidthPx?: number;
  maxHeightPx?: number;
}

export const ShapeBoard: React.FC<ShapeBoardProps> = ({
  rows,
  cols,
  tiles,
  themeId,
  progressionStyle,
  isDark,
  reducedMotion,
  interactive = true,
  compact = false,
  swipeSensitivity = 'medium',
  onSwipe,
  maxWidthPx = 480,
  maxHeightPx = 520,
}) => {
  const palette = BOARD_THEMES[themeId]?.[isDark ? 'dark' : 'light'] ?? BOARD_THEMES.atelier.dark;
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const swipeFired = useRef(false);

  const threshold = swipeSensitivity === 'high' ? 18 : swipeSensitivity === 'low' ? 42 : 28;

  // Compute optimal square cell size that strictly fits inside (maxWidthPx, maxHeightPx)
  // while keeping cell proportions fixed so shapes never overlap neighboring cells.
  const layout = useMemo(() => {
    const gap = compact ? 4 : Math.max(5, Math.min(10, Math.round(48 / Math.max(rows, cols))));
    const pad = compact ? 8 : Math.max(10, gap + 4);
    const availW = maxWidthPx - pad * 2 - gap * (cols - 1);
    const availH = maxHeightPx - pad * 2 - gap * (rows - 1);
    const rawCell = Math.floor(Math.min(availW / cols, availH / rows));
    const cellSize = Math.max(compact ? 18 : 34, Math.min(compact ? 48 : 96, rawCell));
    const boardW = pad * 2 + cellSize * cols + gap * (cols - 1);
    const boardH = pad * 2 + cellSize * rows + gap * (rows - 1);
    const cellRadius = Math.max(6, Math.min(16, Math.round(cellSize * 0.2)));
    const boardRadius = cellRadius + pad * 0.55;
    return { gap, pad, cellSize, boardW, boardH, cellRadius, boardRadius };
  }, [rows, cols, compact, maxWidthPx, maxHeightPx]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive || !onSwipe) return;
    pointerStart.current = { x: e.clientX, y: e.clientY };
    swipeFired.current = false;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!interactive || !onSwipe || !pointerStart.current || swipeFired.current) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) >= threshold) {
      swipeFired.current = true;
      pointerStart.current = null;
      if (absX > absY) {
        onSwipe(dx > 0 ? 'right' : 'left');
      } else {
        onSwipe(dy > 0 ? 'down' : 'up');
      }
    }
  };

  const handlePointerUp = () => {
    pointerStart.current = null;
    swipeFired.current = false;
  };

  const cells = useMemo(() => {
    const list: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({ r, c });
      }
    }
    return list;
  }, [rows, cols]);

  return (
    <div
      className={`relative select-none ${interactive ? 'touch-none cursor-grab active:cursor-grabbing' : ''}`}
      style={{
        width: layout.boardW,
        height: layout.boardH,
        borderRadius: layout.boardRadius,
        backgroundColor: palette.boardBg,
        border: `1px solid ${palette.boardBorder}`,
        boxShadow: isDark
          ? '0 22px 48px -18px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255,255,255,0.05)'
          : '0 20px 44px -20px rgba(15, 23, 42, 0.2), inset 0 1px 0 rgba(255,255,255,0.6)',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role={interactive ? 'application' : 'img'}
      aria-label={`Shape Grid ${rows} by ${cols} board`}
    >
      {/* Fixed background grid cells */}
      <div
        className="absolute inset-0"
        style={{ padding: layout.pad }}
      >
        <div
          className="grid w-full h-full"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${layout.cellSize}px)`,
            gridTemplateRows: `repeat(${rows}, ${layout.cellSize}px)`,
            gap: layout.gap,
          }}
        >
          {cells.map(({ r, c }) => (
            <div
              key={`${r}-${c}`}
              style={{
                borderRadius: layout.cellRadius,
                backgroundColor: palette.cellBg,
                border: `1px solid ${palette.cellBorder}`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Active geometric shape tiles (ZERO numbers — pure geometric progression) */}
      <div className="absolute inset-0 pointer-events-none">
        {tiles.map((tile) => {
          const x = layout.pad + tile.col * (layout.cellSize + layout.gap);
          const y = layout.pad + tile.row * (layout.cellSize + layout.gap);
          const shapeDef = getShapeDefinition(tile.level, progressionStyle);

          const tileRingColor =
            shapeDef.tier === 'eternal'
              ? `${shapeDef.primary}88`
              : shapeDef.tier === 'mythic'
                ? `${shapeDef.primary}66`
                : shapeDef.hasGlow
                  ? `${shapeDef.primary}44`
                  : palette.cellBorder;

          return (
            <div
              key={tile.id}
              className="absolute will-change-transform"
              style={{
                width: layout.cellSize,
                height: layout.cellSize,
                transform: `translate3d(${x}px, ${y}px, 0)`,
                transition: reducedMotion
                  ? 'none'
                  : 'transform 145ms cubic-bezier(0.16, 1, 0.3, 1)',
                zIndex: tile.justMerged ? 15 : 10,
              }}
            >
              <div
                className={`relative w-full h-full flex items-center justify-center overflow-hidden ${
                  tile.isNew && !reducedMotion
                    ? 'sg-anim-spawn'
                    : tile.justMerged && !reducedMotion
                      ? 'sg-anim-merge'
                      : ''
                }`}
                style={{
                  borderRadius: layout.cellRadius,
                  backgroundColor: palette.tileSurface,
                  border: `1px solid ${tileRingColor}`,
                  boxShadow: shapeDef.hasGlow
                    ? `${palette.tileShadow}, inset 0 0 18px ${shapeDef.primary}26`
                    : palette.tileShadow,
                }}
              >
                {/* Soft inner radial light behind higher-tier shapes */}
                {shapeDef.hasInnerDepth && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at 50% 45%, ${shapeDef.primary}22 0%, transparent 72%)`,
                    }}
                  />
                )}

                {/* Merge expansion ripple ring */}
                {tile.justMerged && !reducedMotion && (
                  <div
                    className="absolute inset-2 rounded-full border-2 sg-anim-ring pointer-events-none"
                    style={{ borderColor: shapeDef.highlight }}
                  />
                )}

                {/* Pure geometric shape scaling cleanly inside its fixed cell */}
                <ShapeGlyph
                  level={tile.level}
                  style={progressionStyle}
                  scaleInsideCell
                  animated={!reducedMotion && !compact}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
