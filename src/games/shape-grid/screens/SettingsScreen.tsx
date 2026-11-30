import React, { useRef, useState } from 'react';
import type {
  AnimationSpeed,
  AppearanceMode,
  ProgressionStyle,
  ShapeGridSettings,
} from '../types';
import { BOARD_THEME_LIST } from '../themes/themes';
import { SUPPORTED_LOCALES } from '../i18n/translations';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useOnlineStatus } from '../hooks/usePWA';
import {
  ArrowLeft,
  Check,
  Download,
  Globe,
  Music,
  RefreshCw,
  Settings,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';

interface SettingsScreenProps {
  settings: ShapeGridSettings;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<ShapeGridSettings>) => void;
  onTestSound: () => void;
  onExportData: () => Promise<void>;
  onImportData: (jsonText: string) => Promise<{ ok: boolean; error?: string }>;
  onResetAllData: () => Promise<void>;
}

const APPEARANCE_OPTIONS: Array<{ id: AppearanceMode; label: string }> = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

const PROGRESSION_STYLES: Array<{ id: ProgressionStyle; label: string }> = [
  { id: 'classic', label: 'Classic' },
  { id: 'crystalline', label: 'Crystalline' },
  { id: 'botanical', label: 'Botanical' },
  { id: 'celestial', label: 'Celestial' },
];

const ANIMATION_SPEEDS: Array<{ id: AnimationSpeed; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
  { id: 'off', label: 'Off' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onBack,
  onUpdateSettings,
  onTestSound,
  onExportData,
  onImportData,
  onResetAllData,
}) => {
  const isOnline = useOnlineStatus();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await onImportData(text);
      if (res.ok) {
        setStatusMessage({ kind: 'ok', text: 'SHAPE GRID backup imported successfully.' });
      } else {
        setStatusMessage({ kind: 'err', text: res.error ?? 'Import failed.' });
      }
    } catch {
      setStatusMessage({ kind: 'err', text: 'Could not read selected file.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleExport = async () => {
    await onExportData();
    setStatusMessage({ kind: 'ok', text: 'SHAPE GRID backup file downloaded.' });
  };

  const handleResetConfirm = async () => {
    await onResetAllData();
    setConfirmReset(false);
    setStatusMessage({
      kind: 'ok',
      text: 'SHAPE GRID local data has been reset (POWER GRID data untouched).',
    });
  };

  const granularSoundToggles: Array<{ key: keyof ShapeGridSettings; label: string }> = [
    { key: 'moveSound', label: 'Tile Movement' },
    { key: 'mergeSound', label: 'Shape Merge' },
    { key: 'transformSound', label: 'Shape Transformation' },
    { key: 'badgeSound', label: 'Badge Unlock' },
    { key: 'achievementSound', label: 'Achievements & Level Up' },
    { key: 'victorySound', label: 'Victory Celebration' },
  ];

  return (
    <div className="min-h-[100dvh] max-w-3xl mx-auto px-4 sm:px-8 py-6 flex flex-col">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {isOnline ? 'Online · Offline Cache Ready' : 'Offline Mode Active'}
        </span>
      </div>

      <div className="mt-6">
        <div className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400">
          <Settings className="w-4 h-4" />
          <span>SHAPE GRID Preferences</span>
        </div>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white">
          Settings
        </h1>
      </div>

      {statusMessage && (
        <div
          className={`mt-4 p-3.5 rounded-2xl text-xs font-medium flex items-center gap-2 ${
            statusMessage.kind === 'ok'
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="mt-6 space-y-5 pb-10">
        {/* Visual Theme & Style */}
        <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
            Visual Theme & Language
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                App Theme
              </div>
              <div className="grid grid-cols-3 gap-2">
                {APPEARANCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ appearance: opt.id })}
                    className={`py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      settings.appearance === opt.id
                        ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                <Globe className="w-3.5 h-3.5" />
                <span>Language</span>
              </div>
              <select
                value={settings.locale}
                onChange={(e) =>
                  onUpdateSettings({ locale: e.target.value as ShapeGridSettings['locale'] })
                }
                className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Default Board Palette
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {BOARD_THEME_LIST.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultBoardTheme: theme.id })}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                    settings.defaultBoardTheme === theme.id
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex gap-1 mb-1.5">
                    {theme.swatch.map((hex, i) => (
                      <span
                        key={i}
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="text-xs font-medium text-slate-900 dark:text-white truncate">
                    {theme.name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Default Shape Progression Style
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PROGRESSION_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultProgressionStyle: st.id })}
                  className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    settings.defaultProgressionStyle === st.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Full Sound, Music & Haptics Controls */}
        <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              Sound, Music & Haptics
            </h2>
            <button
              type="button"
              onClick={onTestSound}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Test Sound</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 cursor-pointer">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Master Audio
              </span>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 cursor-pointer">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Music className="w-3.5 h-3.5 text-indigo-500" />
                Ambient Music
              </span>
              <input
                type="checkbox"
                checked={settings.musicEnabled}
                disabled={!settings.soundEnabled}
                onChange={(e) => onUpdateSettings({ musicEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 cursor-pointer">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <Vibrate className="w-3.5 h-3.5 text-emerald-500" />
                Vibration
              </span>
              <input
                type="checkbox"
                checked={settings.vibrationEnabled}
                onChange={(e) => onUpdateSettings({ vibrationEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>
          </div>

          {/* 3 Volume Sliders: Master, SFX, Music */}
          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-400">Master Volume</span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.masterVolume * 100)}
                disabled={!settings.soundEnabled}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  onUpdateSettings({ masterVolume: v, soundVolume: v });
                }}
                className="w-full accent-indigo-600 disabled:opacity-40"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Sound Effects Volume</span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  disabled={!settings.soundEnabled}
                  onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-indigo-600 disabled:opacity-40"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Music Volume</span>
                  <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  disabled={!settings.soundEnabled || !settings.musicEnabled}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                  className="w-full accent-indigo-600 disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          {/* 6 Granular Event Sound Toggles */}
          <div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Individual Sound Channels
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {granularSoundToggles.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/60 cursor-pointer"
                >
                  <span className="text-xs text-slate-800 dark:text-slate-200 truncate">{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[key])}
                    disabled={!settings.soundEnabled}
                    onChange={(e) => onUpdateSettings({ [key]: e.target.checked })}
                    className="w-3.5 h-3.5 accent-indigo-600 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Animation, Motion & Controls */}
        <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
            Animation & Accessibility
          </h2>

          <div>
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Animation Speed
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ANIMATION_SPEEDS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      animationSpeed: sp.id,
                      reducedMotion: sp.id === 'off' ? true : settings.reducedMotion && sp.id !== 'normal' ? true : false,
                    })
                  }
                  className={`py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    settings.animationSpeed === sp.id
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between py-1 cursor-pointer">
            <div>
              <div className="text-sm text-slate-800 dark:text-slate-200">Reduced Motion</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Disables ambient shape orbits, aura pulses, and slide transitions.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) =>
                onUpdateSettings({
                  reducedMotion: e.target.checked,
                  animationSpeed: e.target.checked ? 'off' : 'normal',
                })
              }
              className="w-4 h-4 accent-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between py-1 cursor-pointer">
            <div>
              <div className="text-sm text-slate-800 dark:text-slate-200">
                Show Shape Evolution Strip
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Displays visual progression order beneath the board.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showEvolutionStrip}
              onChange={(e) => onUpdateSettings({ showEvolutionStrip: e.target.checked })}
              className="w-4 h-4 accent-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between py-1 cursor-pointer">
            <div>
              <div className="text-sm text-slate-800 dark:text-slate-200">
                Show On-Screen Directional Pad
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Adds tap buttons below the board alongside swipe & keyboard controls.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showControlsPad}
              onChange={(e) => onUpdateSettings({ showControlsPad: e.target.checked })}
              className="w-4 h-4 accent-indigo-600"
            />
          </label>

          <div className="pt-1">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Touch / Drag Swipe Sensitivity
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onUpdateSettings({ swipeSensitivity: level })}
                  className={`py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                    settings.swipeSensitivity === level
                      ? 'bg-slate-950 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Offline Support & Data Portability */}
        <section className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                Offline Play & Data Backup
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Stored strictly inside SHAPE GRID&apos;s isolated namespace (schema v2).
              </p>
            </div>
            <PWAInstallButton variant="full" />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Backup (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Import Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset SHAPE GRID Data</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  Erase all SHAPE GRID scores, badges, streaks, and saved games? POWER GRID stays untouched.
                </span>
                <button
                  type="button"
                  onClick={handleResetConfirm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Confirm Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
