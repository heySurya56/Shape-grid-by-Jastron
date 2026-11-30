import React, { useId } from 'react';
import type { ProgressionStyle } from '../types';
import { getShapeDefinition, type ShapeDefinition } from './shapeEngine';

interface ShapeGlyphProps {
  level: number;
  style?: ProgressionStyle;
  /** Render at full 100% viewBox size (for previews/badges) vs scaled inside cell */
  scaleInsideCell?: boolean;
  /** Disable ambient animations when reducedMotion is active or in static thumbnails */
  animated?: boolean;
  className?: string;
}

function regularPolygonPoints(sides: number, radius: number, offsetDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = ((offsetDeg + (360 / sides) * i) * Math.PI) / 180;
    pts.push(`${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

function starPoints(points: number, outerR: number, innerR: number, offsetDeg = -90): string {
  const pts: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = ((offsetDeg + (360 / total) * i) * Math.PI) / 180;
    pts.push(`${(50 + r * Math.cos(angle)).toFixed(2)},${(50 + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

function renderArchetypeSvg(
  shape: ShapeDefinition,
  gradId: string,
  highlightId: string,
  animated: boolean
): React.ReactNode {
  const fill = `url(#${gradId})`;
  const hi = `url(#${highlightId})`;
  const stroke = shape.highlight;
  const orbitClass = animated && shape.hasOrbitAnim ? 'sg-anim-orbit' : '';
  const orbitRevClass = animated && shape.hasOrbitAnim ? 'sg-anim-orbit-rev' : '';

  switch (shape.archetype) {
    case 'circle':
      return (
        <g>
          <circle cx="50" cy="50" r="38" fill={fill} />
          <circle cx="42" cy="40" r="14" fill={hi} opacity="0.45" />
          <circle cx="50" cy="50" r="38" fill="none" stroke={stroke} strokeOpacity="0.45" strokeWidth="2" />
        </g>
      );

    case 'square':
      return (
        <g>
          <rect x="14" y="14" width="72" height="72" rx="14" fill={fill} />
          <rect x="22" y="22" width="56" height="56" rx="9" fill="none" stroke={stroke} strokeOpacity="0.4" strokeWidth="2.2" />
          <rect x="24" y="24" width="26" height="14" rx="6" fill={hi} opacity="0.35" />
        </g>
      );

    case 'triangle':
      return (
        <g>
          <polygon points="50,11 88,81 12,81" fill={fill} stroke={fill} strokeWidth="6" strokeLinejoin="round" />
          <polygon points="50,24 75,72 25,72" fill="none" stroke={stroke} strokeOpacity="0.48" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="50,26 62,54 38,54" fill={hi} opacity="0.28" />
        </g>
      );

    case 'diamond':
      return (
        <g>
          <polygon points="50,8 88,50 50,92 12,50" fill={fill} stroke={stroke} strokeOpacity="0.45" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="50,22 72,50 50,78 28,50" fill={hi} opacity="0.26" />
          <line x1="50" y1="8" x2="50" y2="92" stroke={stroke} strokeOpacity="0.32" strokeWidth="1.5" />
        </g>
      );

    case 'pentagon':
      return (
        <g>
          <polygon points={regularPolygonPoints(5, 41)} fill={fill} stroke={stroke} strokeOpacity="0.5" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points={regularPolygonPoints(5, 23, -54)} fill={hi} opacity="0.28" />
          <circle cx="50" cy="51" r="6" fill={stroke} opacity="0.7" />
        </g>
      );

    case 'hexagon':
      return (
        <g>
          <polygon points={regularPolygonPoints(6, 42)} fill={fill} stroke={stroke} strokeOpacity="0.5" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points={regularPolygonPoints(6, 26, -60)} fill="none" stroke={stroke} strokeOpacity="0.5" strokeWidth="2" />
          <polygon points={regularPolygonPoints(6, 13)} fill={hi} opacity="0.55" />
        </g>
      );

    case 'star5':
      return (
        <g>
          <polygon points={starPoints(5, 44, 20)} fill={fill} stroke={stroke} strokeOpacity="0.6" strokeWidth="2" strokeLinejoin="round" />
          <polygon points={starPoints(5, 22, 10, -54)} fill={hi} opacity="0.42" />
          <circle cx="50" cy="50" r="6.5" fill="#FFFFFF" opacity="0.85" />
        </g>
      );

    case 'octagon':
      return (
        <g>
          <polygon points={regularPolygonPoints(8, 42, -67.5)} fill={fill} stroke={stroke} strokeOpacity="0.55" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points={regularPolygonPoints(8, 28, -90)} fill="none" stroke={stroke} strokeOpacity="0.55" strokeWidth="2" />
          <polygon points={regularPolygonPoints(4, 18, -45)} fill={hi} opacity="0.45" />
        </g>
      );

    case 'flower':
      return (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="50"
              cy="26"
              rx="13"
              ry="20"
              fill={fill}
              stroke={stroke}
              strokeOpacity="0.45"
              strokeWidth="1.5"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="14" fill={hi} />
          <circle cx="50" cy="50" r="7" fill="#FFFFFF" opacity="0.8" />
        </g>
      );

    case 'crystal':
      return (
        <g>
          <polygon points="50,6 80,28 74,78 50,94 26,78 20,28" fill={fill} stroke={stroke} strokeOpacity="0.65" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="50,6 68,36 50,94 32,36" fill={hi} opacity="0.34" />
          <polyline points="20,28 50,42 80,28" fill="none" stroke={stroke} strokeOpacity="0.6" strokeWidth="1.8" />
          <polyline points="26,78 50,42 74,78" fill="none" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="50" cy="42" r="4.5" fill="#FFFFFF" opacity="0.9" />
        </g>
      );

    case 'crescent':
      return (
        <g>
          <path
            d="M64,14 A37,37 0 1,0 82,72 A28,28 0 1,1 64,14 Z"
            fill={fill}
            stroke={stroke}
            strokeOpacity="0.6"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points={starPoints(4, 15, 5.5)} transform="translate(18,-14)" fill={hi} />
          <circle cx="68" cy="36" r="3" fill="#FFFFFF" opacity="0.9" />
        </g>
      );

    case 'prism':
      return (
        <g>
          <polygon points="50,8 90,74 50,92 10,74" fill={fill} stroke={stroke} strokeOpacity="0.6" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="50,8 90,74 50,60" fill={hi} opacity="0.38" />
          <polygon points="50,8 10,74 50,60" fill="#000000" opacity="0.14" />
          <line x1="50" y1="8" x2="50" y2="92" stroke={stroke} strokeOpacity="0.7" strokeWidth="1.8" />
          <circle cx="50" cy="60" r="5" fill="#FFFFFF" opacity="0.85" />
        </g>
      );

    case 'lotus':
      return (
        <g>
          {[-48, -24, 0, 24, 48].map((deg) => (
            <path
              key={deg}
              d="M50,82 C34,62 34,32 50,14 C66,32 66,62 50,82 Z"
              fill={fill}
              stroke={stroke}
              strokeOpacity="0.5"
              strokeWidth="1.6"
              transform={`rotate(${deg} 50 76)`}
            />
          ))}
          <path d="M50,76 C41,60 41,38 50,24 C59,38 59,60 50,76 Z" fill={hi} opacity="0.58" />
          <circle cx="50" cy="68" r="7" fill="#FFFFFF" opacity="0.85" />
        </g>
      );

    case 'sunburst':
      return (
        <g>
          <polygon points={starPoints(12, 45, 29)} fill={fill} stroke={stroke} strokeOpacity="0.6" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="50" cy="50" r="21" fill={hi} opacity="0.55" />
          <circle cx="50" cy="50" r="12" fill="#FFFFFF" opacity="0.85" />
        </g>
      );

    case 'chevron':
      return (
        <g>
          <polygon points="50,10 88,42 74,56 50,34 26,56 12,42" fill={fill} stroke={stroke} strokeOpacity="0.6" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="50,42 84,70 70,86 50,66 30,86 16,70" fill={fill} opacity="0.82" stroke={stroke} strokeOpacity="0.5" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="50,24 62,36 50,48 38,36" fill={hi} />
        </g>
      );

    case 'trefoil':
      return (
        <g>
          {[0, 120, 240].map((deg) => (
            <circle
              key={deg}
              cx="50"
              cy="31"
              r="21"
              fill={fill}
              stroke={stroke}
              strokeOpacity="0.55"
              strokeWidth="2"
              transform={`rotate(${deg} 50 54)`}
            />
          ))}
          <polygon points={regularPolygonPoints(3, 18, 90)} fill={hi} opacity="0.72" />
          <circle cx="50" cy="54" r="6" fill="#FFFFFF" opacity="0.9" />
        </g>
      );

    case 'compass':
      return (
        <g>
          <circle cx="50" cy="50" r="39" fill="none" stroke={stroke} strokeOpacity="0.45" strokeWidth="2.2" className={orbitClass} strokeDasharray="8 5" />
          <polygon points={starPoints(4, 44, 13)} fill={fill} stroke={stroke} strokeOpacity="0.7" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points={starPoints(4, 28, 9, -45)} fill={hi} opacity="0.55" />
          <circle cx="50" cy="50" r="8" fill="#FFFFFF" opacity="0.9" />
        </g>
      );

    case 'nebula':
      return (
        <g>
          <g className={orbitClass}>
            {[0, 45, 90, 135].map((deg) => (
              <ellipse
                key={deg}
                cx="50"
                cy="50"
                rx="41"
                ry="16"
                fill={fill}
                fillOpacity="0.48"
                stroke={stroke}
                strokeOpacity="0.45"
                strokeWidth="1.4"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
          </g>
          <circle cx="50" cy="50" r="15" fill={hi} />
          <circle cx="50" cy="50" r="7" fill="#FFFFFF" />
        </g>
      );

    case 'crown':
      return (
        <g>
          <polygon
            points="12,78 18,30 36,52 50,18 64,52 82,30 88,78"
            fill={fill}
            stroke={stroke}
            strokeOpacity="0.7"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="14" y="72" width="72" height="10" rx="5" fill={hi} opacity="0.6" />
          <circle cx="50" cy="18" r="5" fill="#FFFFFF" />
          <circle cx="18" cy="30" r="4" fill={hi} />
          <circle cx="82" cy="30" r="4" fill={hi} />
        </g>
      );

    case 'mandorla':
      return (
        <g>
          <path d="M50,8 C78,24 78,76 50,92 C22,76 22,24 50,8 Z" fill={fill} stroke={stroke} strokeOpacity="0.65" strokeWidth="2.2" />
          <path d="M8,50 C24,22 76,22 92,50 C76,78 24,78 8,50 Z" fill={fill} fillOpacity="0.55" stroke={stroke} strokeOpacity="0.5" strokeWidth="1.8" />
          <circle cx="50" cy="50" r="14" fill={hi} opacity="0.85" />
          <circle cx="50" cy="50" r="6" fill="#FFFFFF" />
        </g>
      );

    case 'vortex':
      return (
        <g>
          <g className={orbitClass}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <path
                key={deg}
                d="M50,50 Q66,20 88,36 Q70,48 50,50 Z"
                fill={fill}
                stroke={stroke}
                strokeOpacity="0.55"
                strokeWidth="1.5"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
          </g>
          <circle cx="50" cy="50" r="13" fill={hi} />
          <circle cx="50" cy="50" r="5.5" fill="#FFFFFF" />
        </g>
      );

    case 'tesseract':
      return (
        <g>
          <rect x="12" y="12" width="76" height="76" rx="10" fill={fill} fillOpacity="0.45" stroke={stroke} strokeWidth="2.4" />
          <rect x="28" y="28" width="44" height="44" rx="6" fill={fill} stroke={stroke} strokeWidth="2.2" />
          <line x1="15" y1="15" x2="28" y2="28" stroke={stroke} strokeOpacity="0.7" strokeWidth="1.8" />
          <line x1="85" y1="15" x2="72" y2="28" stroke={stroke} strokeOpacity="0.7" strokeWidth="1.8" />
          <line x1="15" y1="85" x2="28" y2="72" stroke={stroke} strokeOpacity="0.7" strokeWidth="1.8" />
          <line x1="85" y1="85" x2="72" y2="72" stroke={stroke} strokeOpacity="0.7" strokeWidth="1.8" />
          <polygon points="50,36 64,50 50,64 36,50" fill={hi} />
        </g>
      );

    case 'astrolabe':
      return (
        <g>
          <circle cx="50" cy="50" r="41" fill="none" stroke={fill} strokeWidth="5" />
          <circle cx="50" cy="50" r="30" fill="none" stroke={stroke} strokeOpacity="0.65" strokeWidth="2" strokeDasharray="6 4" className={orbitClass} />
          <ellipse cx="50" cy="50" rx="40" ry="18" fill="none" stroke={hi} strokeWidth="2.2" transform="rotate(-30 50 50)" />
          <ellipse cx="50" cy="50" rx="40" ry="18" fill="none" stroke={hi} strokeWidth="2.2" transform="rotate(30 50 50)" />
          <circle cx="50" cy="50" r="13" fill={fill} stroke={stroke} strokeWidth="2" />
          <circle cx="50" cy="50" r="5" fill="#FFFFFF" />
        </g>
      );

    case 'kaleidoscope':
      return (
        <g>
          <polygon points={starPoints(8, 44, 24)} fill={fill} stroke={stroke} strokeOpacity="0.65" strokeWidth="1.8" />
          <polygon points={starPoints(8, 30, 15, -67.5)} fill={hi} opacity="0.55" className={orbitRevClass} />
          <polygon points={regularPolygonPoints(4, 14)} fill="#FFFFFF" opacity="0.88" />
        </g>
      );

    default: {
      // High-tier curated shapes (25-54) & Unlimited Procedural Shapes (55..∞)
      const lvl = shape.level;
      const spec = shape.procedural ?? {
        sides: 5 + (lvl % 7),
        starRatio: lvl % 2 === 0 ? 0.48 : 0.62,
        innerLayers: 2 + (lvl % 3),
        orbitDots: 3 + (lvl % 5),
        rotationOffset: (lvl * 19) % 60,
        hasFiligreeRing: lvl >= 25,
        hasPetalOverlay: lvl % 3 === 0,
        hasFacetLines: lvl % 2 === 1,
        hasCrownHalo: lvl >= 38,
        symmetryOrder: 4 + (lvl % 6),
      };

      const outerPts =
        spec.starRatio > 0
          ? starPoints(spec.sides, 43, 43 * spec.starRatio, -90 + spec.rotationOffset)
          : regularPolygonPoints(spec.sides, 42, -90 + spec.rotationOffset);

      const midPts = regularPolygonPoints(
        Math.max(4, spec.symmetryOrder),
        27,
        -90 - spec.rotationOffset
      );

      const corePts = starPoints(
        Math.max(4, Math.min(8, spec.sides)),
        17,
        8.5,
        -90 + spec.rotationOffset * 0.5
      );

      return (
        <g>
          {spec.hasCrownHalo && (
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke={stroke}
              strokeOpacity="0.5"
              strokeWidth="1.6"
              strokeDasharray="4 5"
              className={orbitRevClass}
            />
          )}
          {spec.hasFiligreeRing && (
            <g className={orbitClass}>
              <circle cx="50" cy="50" r="39" fill="none" stroke={stroke} strokeOpacity="0.38" strokeWidth="1.5" />
              {Array.from({ length: spec.orbitDots }).map((_, i) => {
                const a = ((360 / spec.orbitDots) * i * Math.PI) / 180;
                const x = 50 + 39 * Math.cos(a);
                const y = 50 + 39 * Math.sin(a);
                return <circle key={i} cx={x} cy={y} r="3" fill={stroke} opacity="0.92" />;
              })}
            </g>
          )}
          {spec.hasPetalOverlay &&
            Array.from({ length: spec.symmetryOrder }).map((_, i) => (
              <ellipse
                key={i}
                cx="50"
                cy="25"
                rx="8"
                ry="16"
                fill={fill}
                fillOpacity="0.45"
                stroke={stroke}
                strokeOpacity="0.4"
                strokeWidth="1.2"
                transform={`rotate(${(360 / spec.symmetryOrder) * i} 50 50)`}
              />
            ))}
          <polygon
            points={outerPts}
            fill={fill}
            stroke={stroke}
            strokeOpacity="0.72"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {spec.hasFacetLines &&
            Array.from({ length: Math.min(spec.sides, 8) }).map((_, i) => {
              const a = (((-90 + spec.rotationOffset) + (360 / Math.min(spec.sides, 8)) * i) * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1="50"
                  y1="50"
                  x2={50 + 36 * Math.cos(a)}
                  y2={50 + 36 * Math.sin(a)}
                  stroke={stroke}
                  strokeOpacity="0.34"
                  strokeWidth="1.2"
                />
              );
            })}
          <polygon
            points={midPts}
            fill={hi}
            fillOpacity="0.28"
            stroke={stroke}
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {spec.innerLayers >= 3 && (
            <polygon points={corePts} fill={hi} fillOpacity="0.75" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" />
          )}
          <circle cx="50" cy="50" r="6.5" fill="#FFFFFF" opacity="0.95" />
        </g>
      );
    }
  }
}

export const ShapeGlyph: React.FC<ShapeGlyphProps> = React.memo(
  ({ level, style = 'classic', scaleInsideCell = true, animated = true, className = '' }) => {
    const uid = useId().replace(/:/g, '');
    const shape = getShapeDefinition(level, style);
    const gradId = `sg-g-${uid}`;
    const hiId = `sg-h-${uid}`;
    const glowId = `sg-gl-${uid}`;

    const scalePct = scaleInsideCell ? `${Math.round(shape.cellScale * 100)}%` : '100%';

    return (
      <div
        className={`relative flex items-center justify-center select-none pointer-events-none ${className}`}
        style={{ width: scalePct, height: scalePct }}
        aria-label={shape.name}
      >
        {/* Ambient radial aura for high-tier shapes, strictly contained inside cell bounds */}
        {shape.hasGlow && (
          <div
            className={`absolute inset-0 rounded-full blur-md ${animated && shape.hasAuraPulse ? 'sg-anim-aura' : ''}`}
            style={{
              background: `radial-gradient(circle, ${shape.glowColor}66 0%, transparent 72%)`,
              opacity: shape.tier === 'eternal' ? 0.85 : shape.tier === 'mythic' ? 0.72 : 0.52,
            }}
          />
        )}
        <svg
          viewBox="0 0 100 100"
          className="relative w-full h-full overflow-visible drop-shadow-sm"
          role="img"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor={shape.highlight} />
              <stop offset="32%" stopColor={shape.primary} />
              <stop offset="100%" stopColor={shape.secondary} />
            </linearGradient>
            <radialGradient id={hiId} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="55%" stopColor={shape.highlight} stopOpacity="0.7" />
              <stop offset="100%" stopColor={shape.primary} stopOpacity="0.1" />
            </radialGradient>
            {shape.hasGlow && (
              <filter id={glowId} x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor={shape.glowColor} floodOpacity="0.45" />
              </filter>
            )}
          </defs>
          <g filter={shape.hasGlow ? `url(#${glowId})` : undefined}>
            {renderArchetypeSvg(shape, gradId, hiId, animated)}
          </g>
        </svg>
      </div>
    );
  }
);

ShapeGlyph.displayName = 'ShapeGlyph';
