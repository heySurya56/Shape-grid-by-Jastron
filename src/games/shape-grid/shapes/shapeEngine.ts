import type { ProgressionStyle, ShapeTier } from '../types';

export type ShapeArchetype =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'star5'
  | 'octagon'
  | 'flower'
  | 'crystal'
  | 'crescent'
  | 'prism'
  | 'lotus'
  | 'sunburst'
  | 'chevron'
  | 'trefoil'
  | 'compass'
  | 'nebula'
  | 'crown'
  | 'mandorla'
  | 'vortex'
  | 'tesseract'
  | 'astrolabe'
  | 'kaleidoscope'
  | 'spire'
  | 'relic'
  | 'halo'
  | 'eclipse'
  | 'origami'
  | 'radiance'
  | 'monolith'
  | 'seraph'
  | 'orbit'
  | 'mosaic'
  | 'chalice'
  | 'beacon'
  | 'constellation'
  | 'aegis'
  | 'helix'
  | 'quasar'
  | 'diadem'
  | 'singularity'
  | 'prismata'
  | 'celestial'
  | 'resonance'
  | 'aurora'
  | 'zenith'
  | 'solstice'
  | 'supernova'
  | 'astral-crown'
  | 'harmonic-core'
  | 'infinity-loom'
  | 'eternal-prism'
  | 'sovereign-star'
  | 'procedural';

export interface ProceduralGeometrySpec {
  sides: number;
  starRatio: number; // 0 = polygon, >0 = star inner radius ratio
  innerLayers: number;
  orbitDots: number;
  rotationOffset: number;
  hasFiligreeRing: boolean;
  hasPetalOverlay: boolean;
  hasFacetLines: boolean;
  hasCrownHalo: boolean;
  symmetryOrder: number;
}

export interface ShapeDefinition {
  level: number;
  name: string;
  archetype: ShapeArchetype;
  tier: ShapeTier;
  /** Fraction of the fixed cell occupied by the shape: 0.48 -> 0.88 (never overflows cell) */
  cellScale: number;
  primary: string;
  secondary: string;
  highlight: string;
  glowColor: string;
  hasGlow: boolean;
  hasInnerDepth: boolean;
  hasOrbitAnim: boolean;
  hasAuraPulse: boolean;
  procedural?: ProceduralGeometrySpec;
}

interface PresetEntry {
  name: string;
  archetype: ShapeArchetype;
  primary: string;
  secondary: string;
  highlight: string;
}

/**
 * 54 curated geometric shapes (Levels 1-54).
 * Beyond level 54, the unlimited procedural engine synthesizes infinite distinct shapes.
 */
const CLASSIC_PRESETS: PresetEntry[] = [
  // Origin Tier (1-4)
  { name: 'Circle', archetype: 'circle', primary: '#38BDF8', secondary: '#0284C7', highlight: '#BAE6FD' },
  { name: 'Square', archetype: 'square', primary: '#34D399', secondary: '#059669', highlight: '#A7F3D0' },
  { name: 'Triangle', archetype: 'triangle', primary: '#FBBF24', secondary: '#D97706', highlight: '#FEF08A' },
  { name: 'Diamond', archetype: 'diamond', primary: '#FB7185', secondary: '#E11D48', highlight: '#FECDD3' },
  // Facet Tier (5-8)
  { name: 'Pentagon', archetype: 'pentagon', primary: '#A78BFA', secondary: '#7C3AED', highlight: '#DDD6FE' },
  { name: 'Hexagon', archetype: 'hexagon', primary: '#2DD4BF', secondary: '#0F766E', highlight: '#99F6E4' },
  { name: 'Star', archetype: 'star5', primary: '#F59E0B', secondary: '#B45309', highlight: '#FDE68A' },
  { name: 'Octagon', archetype: 'octagon', primary: '#60A5FA', secondary: '#1D4ED8', highlight: '#BFDBFE' },
  // Radiant Tier (9-14)
  { name: 'Flower', archetype: 'flower', primary: '#F472B6', secondary: '#BE185D', highlight: '#FBCFE8' },
  { name: 'Crystal', archetype: 'crystal', primary: '#22D3EE', secondary: '#0E7490', highlight: '#CFFAFE' },
  { name: 'Crescent', archetype: 'crescent', primary: '#818CF8', secondary: '#4338CA', highlight: '#E0E7FF' },
  { name: 'Prism', archetype: 'prism', primary: '#4ADE80', secondary: '#15803D', highlight: '#DCFCE7' },
  { name: 'Lotus', archetype: 'lotus', primary: '#FB923C', secondary: '#C2410C', highlight: '#FFEDD5' },
  { name: 'Sunburst', archetype: 'sunburst', primary: '#FACC15', secondary: '#A16207', highlight: '#FEF9C3' },
  // Astral Tier (15-24)
  { name: 'Chevron', archetype: 'chevron', primary: '#38BDF8', secondary: '#1E40AF', highlight: '#E0F2FE' },
  { name: 'Trefoil', archetype: 'trefoil', primary: '#10B981', secondary: '#065F46', highlight: '#D1FAE5' },
  { name: 'Compass', archetype: 'compass', primary: '#F97316', secondary: '#9A3412', highlight: '#FED7AA' },
  { name: 'Nebula', archetype: 'nebula', primary: '#C084FC', secondary: '#6B21A8', highlight: '#F3E8FF' },
  { name: 'Crown', archetype: 'crown', primary: '#FBBF24', secondary: '#92400E', highlight: '#FEF3C7' },
  { name: 'Mandorla', archetype: 'mandorla', primary: '#EC4899', secondary: '#9D174D', highlight: '#FCE7F3' },
  { name: 'Vortex', archetype: 'vortex', primary: '#06B6D4', secondary: '#155E75', highlight: '#CFFAFE' },
  { name: 'Tesseract', archetype: 'tesseract', primary: '#6366F1', secondary: '#312E81', highlight: '#E0E7FF' },
  { name: 'Astrolabe', archetype: 'astrolabe', primary: '#EAB308', secondary: '#713F12', highlight: '#FEF9C3' },
  { name: 'Kaleidoscope', archetype: 'kaleidoscope', primary: '#F43F5E', secondary: '#881337', highlight: '#FFE4E6' },
  // Mythic Tier (25-39)
  { name: 'Spire', archetype: 'spire', primary: '#14B8A6', secondary: '#115E59', highlight: '#CCFBF1' },
  { name: 'Relic', archetype: 'relic', primary: '#D97706', secondary: '#78350F', highlight: '#FDE68A' },
  { name: 'Halo', archetype: 'halo', primary: '#38BDF8', secondary: '#0369A1', highlight: '#F0F9FF' },
  { name: 'Eclipse', archetype: 'eclipse', primary: '#8B5CF6', secondary: '#4C1D95', highlight: '#EDE9FE' },
  { name: 'Origami', archetype: 'origami', primary: '#FB7185', secondary: '#9F1239', highlight: '#FFF1F2' },
  { name: 'Radiance', archetype: 'radiance', primary: '#F59E0B', secondary: '#92400E', highlight: '#FFFBEB' },
  { name: 'Monolith', archetype: 'monolith', primary: '#0EA5E9', secondary: '#0C4A6E', highlight: '#E0F2FE' },
  { name: 'Seraph', archetype: 'seraph', primary: '#E879F9', secondary: '#86198F', highlight: '#FAE8FF' },
  { name: 'Orbit', archetype: 'orbit', primary: '#2DD4BF', secondary: '#134E4A', highlight: '#F0FDFA' },
  { name: 'Mosaic', archetype: 'mosaic', primary: '#FB923C', secondary: '#9A3412', highlight: '#FFF7ED' },
  { name: 'Chalice', archetype: 'chalice', primary: '#FBBF24', secondary: '#78350F', highlight: '#FEF3C7' },
  { name: 'Beacon', archetype: 'beacon', primary: '#60A5FA', secondary: '#1E3A8A', highlight: '#EFF6FF' },
  { name: 'Constellation', archetype: 'constellation', primary: '#A78BFA', secondary: '#3B0764', highlight: '#F5F3FF' },
  { name: 'Aegis', archetype: 'aegis', primary: '#10B981', secondary: '#064E3B', highlight: '#ECFDF5' },
  { name: 'Helix', archetype: 'helix', primary: '#F43F5E', secondary: '#881337', highlight: '#FFF1F2' },
  // Eternal Tier (40-54)
  { name: 'Quasar', archetype: 'quasar', primary: '#22D3EE', secondary: '#164E63', highlight: '#ECFEFF' },
  { name: 'Diadem', archetype: 'diadem', primary: '#FACC15', secondary: '#854D0E', highlight: '#FEFCE8' },
  { name: 'Singularity', archetype: 'singularity', primary: '#818CF8', secondary: '#1E1B4B', highlight: '#EEF2FF' },
  { name: 'Prismata', archetype: 'prismata', primary: '#34D399', secondary: '#064E3B', highlight: '#ECFDF5' },
  { name: 'Celestial', archetype: 'celestial', primary: '#F472B6', secondary: '#831843', highlight: '#FDF2F8' },
  { name: 'Resonance', archetype: 'resonance', primary: '#38BDF8', secondary: '#075985', highlight: '#F0F9FF' },
  { name: 'Aurora', archetype: 'aurora', primary: '#2DD4BF', secondary: '#115E59', highlight: '#CCFBF1' },
  { name: 'Zenith', archetype: 'zenith', primary: '#FBBF24', secondary: '#92400E', highlight: '#FEF3C7' },
  { name: 'Solstice', archetype: 'solstice', primary: '#FB923C', secondary: '#7C2D12', highlight: '#FFEDD5' },
  { name: 'Supernova', archetype: 'supernova', primary: '#F43F5E', secondary: '#881337', highlight: '#FFE4E6' },
  { name: 'Astral Crown', archetype: 'astral-crown', primary: '#E879F9', secondary: '#701A75', highlight: '#FAE8FF' },
  { name: 'Harmonic Core', archetype: 'harmonic-core', primary: '#6366F1', secondary: '#1E1B4B', highlight: '#E0E7FF' },
  { name: 'Infinity Loom', archetype: 'infinity-loom', primary: '#06B6D4', secondary: '#083344', highlight: '#CFFAFE' },
  { name: 'Eternal Prism', archetype: 'eternal-prism', primary: '#10B981', secondary: '#022C22', highlight: '#D1FAE5' },
  { name: 'Sovereign Star', archetype: 'sovereign-star', primary: '#FDE047', secondary: '#A16207', highlight: '#FEFCE8' },
];

// Alternate ordering offsets for progression styles while preserving every level's distinctness
const STYLE_REORDER_MAP: Record<ProgressionStyle, number[]> = {
  classic: [],
  crystalline: [3, 1, 2, 5, 9, 11, 7, 4, 14, 16, 21, 24, 28, 30, 35, 37, 42, 52],
  botanical: [0, 8, 12, 15, 19, 4, 5, 13, 2, 10, 20, 23, 27, 31, 33, 38, 45, 51],
  celestial: [0, 10, 6, 13, 17, 18, 22, 26, 27, 29, 32, 36, 39, 41, 43, 48, 49, 53],
};

const PROCEDURAL_PREFIXES = [
  'Aether', 'Hyper', 'Luminous', 'Arcane', 'Solaris', 'Crystalline', 'Prismatic',
  'Vesper', 'Harmonic', 'Opaline', 'Celestine', 'Mirage', 'Zenith', 'Sovereign',
  'Radiant', 'Nova', 'Empyrean', 'Astral', 'Spectral', 'Infinite',
];

const PROCEDURAL_NOUNS = [
  'Polyhedron', 'Sigil', 'Rosette', 'Corona', 'Lattice', 'Matrix',
  'Mandala', 'Spire', 'Crown', 'Starlight', 'Reliquary', 'Prism',
  'Astrolabe', 'Monolith', 'Aureole', 'Orbital',
];

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) { r = c; g = x; }
  else if (hue < 120) { r = x; g = c; }
  else if (hue < 180) { g = c; b = x; }
  else if (hue < 240) { g = x; b = c; }
  else if (hue < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getShapeTier(level: number): ShapeTier {
  if (level <= 4) return 'origin';
  if (level <= 8) return 'facet';
  if (level <= 14) return 'radiant';
  if (level <= 24) return 'astral';
  if (level <= 39) return 'mythic';
  return 'eternal';
}

export function getTierLabel(tier: ShapeTier): string {
  switch (tier) {
    case 'origin': return 'Origin';
    case 'facet': return 'Facet';
    case 'radiant': return 'Radiant';
    case 'astral': return 'Astral';
    case 'mythic': return 'Mythic';
    case 'eternal': return 'Eternal';
  }
}

/**
 * Smoothly grows shape scale from 0.50 (Level 1) up to 0.87 (Level 25+)
 * inside a fixed cell box — strictly bounded so neighboring cells NEVER overlap.
 */
export function computeShapeCellScale(level: number): number {
  const clamped = Math.max(1, level);
  // Asymptotic curve: feels noticeable every merge early on, saturates safely at 0.87
  const growth = 0.37 * (1 - Math.exp(-(clamped - 1) / 9.5));
  return Number((0.50 + growth).toFixed(3));
}

function resolveStylePresetIndex(level: number, style: ProgressionStyle): number {
  const zeroBased = level - 1;
  if (style === 'classic') return zeroBased;
  const preferred = STYLE_REORDER_MAP[style];
  const fullOrder: number[] = [...preferred];
  for (let i = 0; i < CLASSIC_PRESETS.length; i++) {
    if (!fullOrder.includes(i)) fullOrder.push(i);
  }
  return fullOrder[zeroBased] ?? zeroBased;
}

/**
 * Unlimited Shape Progression Engine
 * Returns a deterministic, unique geometric shape definition for ANY level >= 1 (including 55, 100, 500+).
 */
export function getShapeDefinition(
  level: number,
  style: ProgressionStyle = 'classic'
): ShapeDefinition {
  const safeLevel = Math.max(1, Math.floor(level));
  const tier = getShapeTier(safeLevel);
  const cellScale = computeShapeCellScale(safeLevel);

  if (safeLevel <= CLASSIC_PRESETS.length) {
    const idx = resolveStylePresetIndex(safeLevel, style);
    const preset = CLASSIC_PRESETS[idx];
    return {
      level: safeLevel,
      name: preset.name,
      archetype: preset.archetype,
      tier,
      cellScale,
      primary: preset.primary,
      secondary: preset.secondary,
      highlight: preset.highlight,
      glowColor: preset.primary,
      hasGlow: safeLevel >= 7,
      hasInnerDepth: safeLevel >= 5,
      hasOrbitAnim: safeLevel >= 15,
      hasAuraPulse: safeLevel >= 10,
    };
  }

  // Unlimited Procedural Geometry Engine (Level 55 -> Infinity)
  const over = safeLevel - CLASSIC_PRESETS.length; // 1, 2, 3...
  const goldenAngle = 137.508;
  const styleHueShift =
    style === 'crystalline' ? 35 : style === 'botanical' ? 110 : style === 'celestial' ? 210 : 0;
  const hue = (over * goldenAngle + styleHueShift) % 360;
  const primary = hslToHex(hue, 84, 62);
  const secondary = hslToHex((hue + 28) % 360, 78, 34);
  const highlight = hslToHex((hue - 14) % 360, 92, 87);

  const prefix = PROCEDURAL_PREFIXES[(over * 7 + safeLevel) % PROCEDURAL_PREFIXES.length];
  const noun = PROCEDURAL_NOUNS[(over * 3 + Math.floor(over / 5)) % PROCEDURAL_NOUNS.length];
  const cycleRoman = Math.floor((over - 1) / 16) + 1;
  const romanSuffix =
    cycleRoman <= 1
      ? ''
      : cycleRoman === 2
        ? ' II'
        : cycleRoman === 3
          ? ' III'
          : cycleRoman === 4
            ? ' IV'
            : cycleRoman === 5
              ? ' V'
              : ` · Apex`;

  const sides = 5 + ((over * 2 + (style === 'botanical' ? 1 : 0)) % 9); // 5..13
  const starRatio = over % 3 === 0 ? 0 : 0.44 + ((over % 4) * 0.06);
  const innerLayers = 2 + (over % 3); // 2..4
  const orbitDots = 3 + (over % 6); // 3..8
  const symmetryOrder = 4 + (over % 6); // 4..9

  return {
    level: safeLevel,
    name: `${prefix} ${noun}${romanSuffix}`,
    archetype: 'procedural',
    tier: 'eternal',
    cellScale,
    primary,
    secondary,
    highlight,
    glowColor: primary,
    hasGlow: true,
    hasInnerDepth: true,
    hasOrbitAnim: true,
    hasAuraPulse: true,
    procedural: {
      sides,
      starRatio,
      innerLayers,
      orbitDots,
      rotationOffset: (over * 15) % 90,
      hasFiligreeRing: over % 2 === 1,
      hasPetalOverlay: style === 'botanical' || over % 4 === 2,
      hasFacetLines: style === 'crystalline' || over % 3 === 1,
      hasCrownHalo: over >= 4,
      symmetryOrder,
    },
  };
}

export const PREDEFINED_SHAPE_COUNT = CLASSIC_PRESETS.length;
