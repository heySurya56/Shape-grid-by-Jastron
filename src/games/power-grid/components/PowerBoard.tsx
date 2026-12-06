import React, { useMemo, useRef } from 'react';
import type { PowerDirection, PowerTile } from '../types';
import { formatTileValue } from '../engine/bigIntMath';

interface PowerBoardProps {
  rows: number;
  cols: number;
  base: number;
  startingExponent: number;
  tiles: PowerTile[];
  disabled?: boolean;
  reducedMotion?: boolean;
  onMove: (dir: PowerDirection) => void;
}

interface TileVisualStyle {
  bg: string;
  fg: string;
  border: string;
  shadow: string;
  glow?: string;
}

/**
 * Harmonic color ladder keyed by relative exponent step (works identically across Base 2, 3, 5, 10, custom).
 * Ensures crisp WCAG AA contrast and escalating visual richness for higher exponents.
 */
function getTileVisualStyle(step: number): TileVisualStyle {
  const palette: TileVisualStyle[] = [
    // Step 1
    {
      bg: 'linear-gradient(145deg, #F1F5F9 0%, #E2E8F0 100%)',
      fg: '#0F172A',
      border: 'rgba(15, 23, 42, 0.12)',
      shadow: '0 2px 5px rgba(15, 23, 42, 0.08)',
    },
    // Step 2
    {
      bg: 'linear-gradient(145deg, #FEF3C7 0%, #FDE68A 100%)',
      fg: '#451A03',
      border: 'rgba(180, 83, 9, 0.2)',
      shadow: '0 2px 6px rgba(180, 83, 9, 0.12)',
    },
    // Step 3
    {
      bg: 'linear-gradient(145deg, #FDBA74 0%, #FB923C 100%)',
      fg: '#431407',
      border: 'rgba(194, 65, 12, 0.25)',
      shadow: '0 3px 8px rgba(234, 88, 12, 0.2)',
    },
    // Step 4
    {
      bg: 'linear-gradient(145deg, #FB923C 0%, #EA580C 100%)',
      fg: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.18)',
      shadow: '0 3px 10px rgba(234, 88, 12, 0.28)',
    },
    // Step 5
    {
      bg: 'linear-gradient(145deg, #F87171 0%, #DC2626 100%)',
      fg: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.2)',
      shadow: '0 4px 12px rgba(220, 38, 38, 0.3)',
    },
    // Step 6
    {
      bg: 'linear-gradient(145deg, #FBBF24 0%, #D97706 100%)',
      fg: '#FFFFFF',
      border: 'rgba(254, 243, 199, 0.35)',
      shadow: '0 4px 14px rgba(217, 119, 6, 0.34)',
    },
    // Step 7
    {
      bg: 'linear-gradient(145deg, #34D399 0%, #059669 100%)',
      fg: '#FFFFFF',
      border: 'rgba(209, 250, 229, 0.3)',
      shadow: '0 4px 14px rgba(5, 150, 105, 0.34)',
    },
    // Step 8
    {
      bg: 'linear-gradient(145deg, #22D3EE 0%, #0284C7 100%)',
      fg: '#FFFFFF',
      border: 'rgba(207, 250, 254, 0.35)',
      shadow: '0 5px 16px rgba(2, 132, 199, 0.38)',
    },
    // Step 9
    {
      bg: 'linear-gradient(145deg, #60A5FA 0%, #2563EB 100%)',
      fg: '#FFFFFF',
      border: 'rgba(219, 234, 254, 0.38)',
      shadow: '0 5px 18px rgba(37, 99, 235, 0.42)',
    },
    // Step 10
    {
      bg: 'linear-gradient(145deg, #818CF8 0%, #4F46E5 100%)',
      fg: '#FFFFFF',
      border: 'rgba(224, 231, 255, 0.42)',
      shadow: '0 6px 20px rgba(79, 70, 229, 0.46)',
      glow: '0 0 18px rgba(99, 102, 241, 0.45)',
    },
    // Step 11 (2048 equivalent)
    {
      bg: 'linear-gradient(145deg, #F59E0B 0%, #B45309 50%, #FBBF24 100%)',
      fg: '#FFFFFF',
      border: 'rgba(254, 240, 138, 0.7)',
      shadow: '0 6px 22px rgba(245, 158, 11, 0.52)',
      glow: '0 0 22px rgba(251, 191, 36, 0.55)',
    },
    // Step 12+
    {
      bg: 'linear-gradient(145deg, #C084FC 0%, #7C3AED 55%, #EC4899 100%)',
      fg: '#FFFFFF',
      border: 'rgba(245, 208, 254, 0.65)',
      shadow: '0 6px 24px rgba(147, 51, 234, 0.52)',
      glow: '0 0 24px rgba(192, 132, 252, 0.55)',
    },
  ];

  const idx = Math.max(0, Math.min(palette.length - 1, step - 1));
  if (step > palette.length) {
    // Endless high-tier harmonic hues beyond step 12
    const hue = (275 + (step - palette.length) * 34) % 360;
    return {
      bg: `linear-gradient(145deg, hsl(${hue} 85% 58%) 0%, hsl(${(hue + 28) % 360} 82% 40%) 100%)`,
      fg: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.55)',
      shadow: `0 6px 24px hsla(${hue}, 85%, 45%, 0.55)`,
      glow: `0 0 24px hsla(${hue}, 90%, 60%, 0.55)`,
    };
  }
  return palette[idx];
}

function computeTileFontSize(cellPx: number, labelLen: number): number {
  const baseScale = cellPx * 0.4;
  if (labelLen <= 2) return Math.max(11, Math.min(30, Math.round(baseScale)));
  if (labelLen === 3) return Math.max(10, Math.min(26, Math.round(cellPx * 0.34)));
  if (labelLen === 4) return Math.max(10, Math.min(22, Math.round(cellPx * 0.29)));
  if (labelLen === 5) return Math.max(9, Math.min(18, Math.round(cellPx * 0.25)));
  return Math.max(8, Math.min(16, Math.round(cellPx * 0.215)));
}

export const PowerBoard: React.FC<PowerBoardProps> = ({
  rows,
  cols,
  base,
  startingExponent,
  tiles,
  disabled = false,
  reducedMotion = false,
  onMove,
}) => {
  const pointerStart = useRef<{ x: number; y: number; id: number } | null>(null);

  const layout = useMemo(() => {
    const maxDim = Math.max(rows, cols);
    const gap = maxDim >= 8 ? 5 : maxDim >= 6 ? 6 : 8;
    const pad = maxDim >= 8 ? 8 : 11;

    // Fit reliably inside both mobile portrait (~340px width) and desktop viewports
    const targetMaxWidth = Math.min(440, typeof window !== 'undefined' ? window.innerWidth - 36 : 420);
    const targetMaxHeight = Math.min(480, typeof window !== 'undefined' ? window.innerHeight - 285 : 460);

    const cellByW = Math.floor((targetMaxWidth - pad * 2 - gap * (cols - 1)) / cols);
    const cellByH = Math.floor((targetMaxHeight - pad * 2 - gap * (rows - 1)) / rows);
    const cell = Math.max(28, Math.min(86, Math.min(cellByW, cellByH)));

    return {
      cell,
      gap,
      pad,
      radius: cell >= 52 ? 14 : cell >= 38 ? 10 : 7,
      width: pad * 2 + cols * cell + (cols - 1) * gap,
      height: pad * 2 + rows * cell + (rows - 1) * gap,
    };
  }, [rows, cols]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    pointerStart.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !pointerStart.current) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    pointerStart.current = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      onMove(dx > 0 ? 'right' : 'left');
    } else {
      onMove(dy > 0 ? 'down' : 'up');
    }
  };

  return (
    <div
      role="region"
      aria-label={`POWER GRID ${rows} by ${cols} base ${base} board`}
      className="relative rounded-3xl bg-slate-300/85 dark:bg-[#141A26] border border-slate-400/30 dark:border-white/[0.08] shadow-inner touch-none select-none"
      style={{ width: layout.width, height: layout.height }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
    >
      {/* Static fixed board cells */}
      <div
        className="grid absolute inset-0"
        style={{
          padding: layout.pad,
          gap: layout.gap,
          gridTemplateColumns: `repeat(${cols}, ${layout.cell}px)`,
          gridTemplateRows: `repeat(${rows}, ${layout.cell}px)`,
        }}
      >
        {Array.from({ length: rows * cols }).map((_, idx) => (
          <div
            key={idx}
            className="bg-slate-200/90 dark:bg-[#0D121B] border border-slate-300/60 dark:border-white/[0.03]"
            style={{ borderRadius: layout.radius }}
          />
        ))}
      </div>

      {/* Live tiles */}
      {tiles.map((tile) => {
        const relStep = Math.max(1, tile.exponent - startingExponent + 1);
        const visual = getTileVisualStyle(relStep);
        const formatted = formatTileValue(tile.valueStr, base, tile.exponent);
        const fontSize = computeTileFontSize(layout.cell, formatted.label.length);
        const x = layout.pad + tile.col * (layout.cell + layout.gap);
        const y = layout.pad + tile.row * (layout.cell + layout.gap);

        const animClass = reducedMotion
          ? ''
          : tile.justMerged
            ? 'sg-anim-merge'
            : tile.isNew
              ? 'sg-anim-spawn'
              : '';

        return (
          <div
            key={tile.id}
            title={`Exact value: ${formatted.exact} (${base}^${tile.exponent})`}
            aria-label={`Tile ${formatted.exact}`}
            className="absolute top-0 left-0 will-change-transform"
            style={{
              width: layout.cell,
              height: layout.cell,
              transform: `translate3d(${x}px, ${y}px, 0)`,
              transition: reducedMotion ? 'none' : 'transform 140ms cubic-bezier(0.2, 0.9, 0.3, 1)',
              zIndex: tile.justMerged ? 12 : 10,
            }}
          >
            <div
              className={`w-full h-full flex flex-col items-center justify-center font-mono-num font-extrabold tracking-tight leading-none overflow-hidden px-1 ${animClass}`}
              style={{
                borderRadius: layout.radius,
                background: visual.bg,
                color: visual.fg,
                border: `1px solid ${visual.border}`,
                boxShadow: visual.glow ? `${visual.shadow}, ${visual.glow}` : visual.shadow,
                fontSize,
              }}
            >
              <span className="truncate max-w-full">{formatted.label}</span>
              {layout.cell >= 54 && formatted.isCompact && (
                <span
                  className="text-[9px] font-semibold opacity-75 mt-0.5 leading-none"
                  style={{ color: visual.fg }}
                >
                  {base}^{tile.exponent}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
