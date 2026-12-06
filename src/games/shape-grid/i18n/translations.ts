export type SupportedLocale = 'en';

export interface LocaleOption {
  code: SupportedLocale;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LOCALES: LocaleOption[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
];

const EN_MESSAGES = {
  appTitle: 'SHAPE GRID',
  companionTitle: 'POWER GRID',
  tagline: 'Pure geometric merging · Zero numbers',
  quickPlay: 'Quick Play',
  unlimited: 'Unlimited',
  yourWish: 'Your Wish',
  random: 'Random',
  badges: 'Badges',
  streaks: 'Streaks',
  statistics: 'Statistics',
  settings: 'Settings',
  paused: 'Paused',
  resume: 'Resume Game',
  restart: 'Restart',
  restartConfirmTitle: 'Restart Board?',
  restartConfirmBody: 'Your current board progress will be replaced by a fresh layout.',
  confirmRestart: 'Yes, Restart',
  cancel: 'Cancel',
  continueGame: 'Continue Game',
  nextReward: 'Next Reward',
  badgeEarned: 'Badge Earned',
} as const;

export type TranslationKey = keyof typeof EN_MESSAGES;

const DICTIONARIES: Record<SupportedLocale, Record<TranslationKey, string>> = {
  en: EN_MESSAGES,
};

export function translate(locale: SupportedLocale, key: TranslationKey): string {
  return DICTIONARIES[locale]?.[key] ?? EN_MESSAGES[key];
}
