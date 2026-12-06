import type { BoardThemeId } from '../types';

export interface BoardThemePalette {
  id: BoardThemeId;
  name: string;
  subtitle: string;
  swatch: [string, string, string];
  light: {
    boardBg: string;
    boardBorder: string;
    cellBg: string;
    cellBorder: string;
    tileSurface: string;
    tileShadow: string;
    accent: string;
    accentSoft: string;
  };
  dark: {
    boardBg: string;
    boardBorder: string;
    cellBg: string;
    cellBorder: string;
    tileSurface: string;
    tileShadow: string;
    accent: string;
    accentSoft: string;
  };
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemePalette> = {
  atelier: {
    id: 'atelier',
    name: 'Studio Slate',
    subtitle: 'Architectural stone with crisp cobalt clarity',
    swatch: ['#E8E6DF', '#3B82F6', '#181C26'],
    light: {
      boardBg: '#E7E5DE',
      boardBorder: 'rgba(15, 23, 42, 0.09)',
      cellBg: '#DCD9D0',
      cellBorder: 'rgba(15, 23, 42, 0.05)',
      tileSurface: '#FAF9F6',
      tileShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
      accent: '#2563EB',
      accentSoft: 'rgba(37, 99, 235, 0.12)',
    },
    dark: {
      boardBg: '#141923',
      boardBorder: 'rgba(255, 255, 255, 0.07)',
      cellBg: '#1C2331',
      cellBorder: 'rgba(255, 255, 255, 0.04)',
      tileSurface: '#222B3C',
      tileShadow: '0 6px 16px rgba(0, 0, 0, 0.35)',
      accent: '#60A5FA',
      accentSoft: 'rgba(96, 165, 250, 0.16)',
    },
  },
  botanical: {
    id: 'botanical',
    name: 'Botanical Jade',
    subtitle: 'Calm sage stone and sunlit emerald mineral',
    swatch: ['#DCE7E1', '#10B981', '#11211B'],
    light: {
      boardBg: '#DCE6E0',
      boardBorder: 'rgba(6, 78, 59, 0.1)',
      cellBg: '#CEDBD3',
      cellBorder: 'rgba(6, 78, 59, 0.06)',
      tileSurface: '#F4F9F6',
      tileShadow: '0 4px 12px rgba(6, 78, 59, 0.09)',
      accent: '#059669',
      accentSoft: 'rgba(5, 150, 105, 0.13)',
    },
    dark: {
      boardBg: '#101C18',
      boardBorder: 'rgba(167, 243, 208, 0.09)',
      cellBg: '#162721',
      cellBorder: 'rgba(167, 243, 208, 0.05)',
      tileSurface: '#1D332B',
      tileShadow: '0 6px 16px rgba(0, 0, 0, 0.38)',
      accent: '#34D399',
      accentSoft: 'rgba(52, 211, 153, 0.16)',
    },
  },
  solstice: {
    id: 'solstice',
    name: 'Solstice Ochre',
    subtitle: 'Warm limestone with gilded amber depth',
    swatch: ['#EFE6D9', '#D97706', '#211912'],
    light: {
      boardBg: '#EAE0D2',
      boardBorder: 'rgba(120, 53, 15, 0.1)',
      cellBg: '#DFD2C1',
      cellBorder: 'rgba(120, 53, 15, 0.06)',
      tileSurface: '#FDFBF7',
      tileShadow: '0 4px 12px rgba(120, 53, 15, 0.08)',
      accent: '#D97706',
      accentSoft: 'rgba(217, 119, 6, 0.13)',
    },
    dark: {
      boardBg: '#1C1612',
      boardBorder: 'rgba(253, 230, 138, 0.09)',
      cellBg: '#271F19',
      cellBorder: 'rgba(253, 230, 138, 0.05)',
      tileSurface: '#322820',
      tileShadow: '0 6px 16px rgba(0, 0, 0, 0.42)',
      accent: '#FBBF24',
      accentSoft: 'rgba(251, 191, 36, 0.16)',
    },
  },
  cobalt: {
    id: 'cobalt',
    name: 'Deep Cobalt',
    subtitle: 'Prussian drafting board with luminous indigo',
    swatch: ['#DCE3F0', '#4F46E5', '#0F1629'],
    light: {
      boardBg: '#DCE2EF',
      boardBorder: 'rgba(30, 58, 138, 0.1)',
      cellBg: '#CDD5E7',
      cellBorder: 'rgba(30, 58, 138, 0.06)',
      tileSurface: '#F5F7FC',
      tileShadow: '0 4px 12px rgba(30, 58, 138, 0.09)',
      accent: '#4F46E5',
      accentSoft: 'rgba(79, 70, 229, 0.13)',
    },
    dark: {
      boardBg: '#0E1526',
      boardBorder: 'rgba(165, 180, 252, 0.1)',
      cellBg: '#152039',
      cellBorder: 'rgba(165, 180, 252, 0.05)',
      tileSurface: '#1B2947',
      tileShadow: '0 6px 18px rgba(0, 0, 0, 0.45)',
      accent: '#818CF8',
      accentSoft: 'rgba(129, 140, 248, 0.18)',
    },
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Quartz',
    subtitle: 'Monolithic basalt with rose-gold highlight',
    swatch: ['#E4DFE3', '#E11D48', '#151218'],
    light: {
      boardBg: '#E5E0E4',
      boardBorder: 'rgba(88, 28, 135, 0.09)',
      cellBg: '#D8D1D7',
      cellBorder: 'rgba(88, 28, 135, 0.05)',
      tileSurface: '#FAF8FA',
      tileShadow: '0 4px 12px rgba(88, 28, 135, 0.08)',
      accent: '#E11D48',
      accentSoft: 'rgba(225, 29, 72, 0.12)',
    },
    dark: {
      boardBg: '#141118',
      boardBorder: 'rgba(244, 114, 182, 0.1)',
      cellBg: '#1E1924',
      cellBorder: 'rgba(244, 114, 182, 0.05)',
      tileSurface: '#272030',
      tileShadow: '0 6px 18px rgba(0, 0, 0, 0.48)',
      accent: '#FB7185',
      accentSoft: 'rgba(251, 113, 133, 0.18)',
    },
  },
};

export const BOARD_THEME_LIST: BoardThemePalette[] = Object.values(BOARD_THEMES);
