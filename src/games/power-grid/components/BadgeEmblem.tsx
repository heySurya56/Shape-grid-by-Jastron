import React from 'react';
import type { PowerBadgeMotif, PowerBadgeRarity } from '../types';
import { BADGE_RARITY_META } from '../engine/badges';

interface BadgeEmblemProps {
  rarity: PowerBadgeRarity;
  motif: PowerBadgeMotif;
  badgeNumber?: number;
  size?: number;
  locked?: boolean;
  hidden?: boolean;
  className?: string;
}

/**
 * Bespoke vector emblem artwork for POWER GRID's 50 badges.
 * Combines 6 metallic/gemstone rarity finishes with 8 distinct mathematical & geometric motifs.
 */
export const BadgeEmblem: React.FC<BadgeEmblemProps> = ({
  rarity,
  motif,
  badgeNumber,
  size = 56,
  locked = false,
  hidden = false,
  className = '',
}) => {
  const meta = BADGE_RARITY_META[rarity];
  const uid = `pgb_${rarity}_${motif}_${badgeNumber ?? 0}_${locked ? 'l' : 'u'}`;

  const renderFrame = () => {
    const stroke = locked || hidden ? '#64748B' : `url(#${uid}_ring)`;
    const fill = locked || hidden ? 'rgba(100,116,139,0.12)' : `url(#${uid}_bg)`;

    if (motif === 'hexagon' || rarity === 'platinum') {
      return (
        <polygon
          points="50,6 88,28 88,72 50,94 12,72 12,28"
          fill={fill}
          stroke={stroke}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      );
    }
    if (motif === 'gem' || rarity === 'diamond') {
      return (
        <polygon
          points="50,5 86,34 74,90 26,90 14,34"
          fill={fill}
          stroke={stroke}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      );
    }
    if (rarity === 'legendary') {
      return (
        <polygon
          points="50,4 64,14 82,14 86,32 96,50 86,68 82,86 64,86 50,96 36,86 18,86 14,68 4,50 14,32 18,14 36,14"
          fill={fill}
          stroke={stroke}
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
      );
    }
    return (
      <circle
        cx="50"
        cy="50"
        r="43"
        fill={fill}
        stroke={stroke}
        strokeWidth={5}
      />
    );
  };

  const renderGlyph = () => {
    const fg = locked || hidden ? '#94A3B8' : '#FFFFFF';
    if (hidden) {
      return (
        <text
          x="50"
          y="60"
          textAnchor="middle"
          fontSize="34"
          fontWeight="800"
          fill={fg}
          opacity="0.65"
        >
          ?
        </text>
      );
    }

    switch (motif) {
      case 'crown':
        return (
          <path
            d="M26 65 L30 37 L42 49 L50 31 L58 49 L70 37 L74 65 Z M28 70 H72"
            fill="none"
            stroke={fg}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'star':
        return (
          <polygon
            points="50,24 57.5,41 76,42.5 62,54.5 66.2,73 50,63.2 33.8,73 38,54.5 24,42.5 42.5,41"
            fill={locked ? 'none' : fg}
            fillOpacity={locked ? 0 : 0.92}
            stroke={fg}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case 'lightning':
        return (
          <polygon
            points="54,22 32,54 49,54 45,78 68,46 51,46"
            fill={locked ? 'none' : fg}
            fillOpacity={locked ? 0 : 0.92}
            stroke={fg}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case 'gem':
        return (
          <g fill="none" stroke={fg} strokeWidth={3.8} strokeLinejoin="round">
            <polygon points="36,30 64,30 74,45 50,74 26,45" />
            <path d="M26 45 H74 M36 30 L43 45 L50 74 L57 45 L64 30" />
          </g>
        );
      case 'math':
        return (
          <g fill="none" stroke={fg} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M32 62 L46 38 L60 62" />
            <path d="M36 55 H56" />
            <path d="M62 34 L69 27 L69 43" />
          </g>
        );
      case 'medal':
        return (
          <g fill="none" stroke={fg} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            <path d="M37 25 L45 42 M63 25 L55 42" />
            <circle cx="50" cy="57" r="16" />
            <circle cx="50" cy="57" r="6" fill={locked ? 'none' : fg} />
          </g>
        );
      case 'geometric':
        return (
          <g fill="none" stroke={fg} strokeWidth={3.8} strokeLinejoin="round">
            <rect x="33" y="33" width="34" height="34" rx="4" />
            <polygon points="50,24 76,50 50,76 24,50" opacity="0.85" />
          </g>
        );
      case 'hexagon':
      default:
        return (
          <g fill="none" stroke={fg} strokeWidth={4} strokeLinejoin="round">
            <polygon points="50,27 70,38.5 70,61.5 50,73 30,61.5 30,38.5" />
            <circle cx="50" cy="50" r="6" fill={locked ? 'none' : fg} />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 ${locked || hidden ? 'opacity-65' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={meta.ringFrom} />
          <stop offset="100%" stopColor={meta.ringTo} />
        </linearGradient>
        <radialGradient id={`${uid}_bg`} cx="32%" cy="28%" r="75%">
          <stop offset="0%" stopColor={meta.ringFrom} stopOpacity="0.95" />
          <stop offset="100%" stopColor={meta.ringTo} stopOpacity="0.95" />
        </radialGradient>
      </defs>
      {renderFrame()}
      {!locked && !hidden && (
        <circle cx="50" cy="50" r="35" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      )}
      {renderGlyph()}
    </svg>
  );
};
