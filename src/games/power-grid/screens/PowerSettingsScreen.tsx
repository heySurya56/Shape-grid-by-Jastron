import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Info,
  Music,
  ShieldAlert,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from 'lucide-react';
import type { PowerSettings, PowerThemeMode } from '../types';

interface PowerSettingsScreenProps {
  settings: PowerSettings;
  onUpdateSettings: (patch: Partial<PowerSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => Promise<{ ok: boolean; message: string }>;
  onResetPowerData: () => Promise<void>;
  onBack: () => void;
}

export const PowerSettingsScreen: React.FC<PowerSettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onResetPowerData,
  onBack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmReset, setConfirmReset] = useState(false);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await onImportBackup(text);
      setStatusMessage({ kind: res.ok ? 'ok' : 'err', text: res.message });
    } catch {
      setStatusMessage({ kind: 'err', text: 'Failed to read selected backup file.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-[100dvh] max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-950 dark:text-white">
          POWER GRID Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Audio, haptics, accessibility, theme, and local backup controls exclusively for POWER GRID.
        </p>
      </div>

      {/* Appearance & Accessibility */}
      <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
          Appearance & Controls
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Theme Mode</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Switch between light, dark, or system preference.
            </div>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-white/[0.06] p-1 text-xs">
            {(['light', 'dark', 'system'] as PowerThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdateSettings({ theme: mode })}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize cursor-pointer ${
                  settings.theme === mode
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-white/[0.06] cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Reduced Motion</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Minimizes tile slide, spawn, and burst animations.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
            className="w-5 h-5 accent-amber-500 cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-white/[0.06] cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              On-Screen Touch D-Pad
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Show accessible tap direction buttons beneath the board.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.showTouchControls}
            onChange={(e) => onUpdateSettings({ showTouchControls: e.target.checked })}
            className="w-5 h-5 accent-amber-500 cursor-pointer"
          />
        </label>
      </section>

      {/* Audio & Vibration */}
      <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
          Sound, Music & Haptics
        </h2>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-amber-500" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Sound Effects (Web Audio)
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Move, merge, high-tile harmonic, badge, level-up, and victory cues.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
              className="w-5 h-5 accent-amber-500 cursor-pointer"
            />
          </label>

          <div className="pl-6">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>SFX Volume</span>
              <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!settings.soundEnabled}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
              className="w-full accent-amber-500 disabled:opacity-40"
            />
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Music className="w-4 h-4 text-sky-500" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Ambient Background Music
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Gentle procedural harmonic loop synthesized offline.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.musicEnabled}
              onChange={(e) => onUpdateSettings({ musicEnabled: e.target.checked })}
              className="w-5 h-5 accent-amber-500 cursor-pointer"
            />
          </label>

          <div className="pl-6">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>Music Volume</span>
              <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              disabled={!settings.musicEnabled}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
              className="w-full accent-amber-500 disabled:opacity-40"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-white/[0.06] cursor-pointer">
          <div className="flex items-center gap-2.5">
            <Vibrate className="w-4 h-4 text-emerald-500" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Tactile Vibration
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Subtle haptic feedback on supported mobile devices.
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.vibrationEnabled}
            onChange={(e) => onUpdateSettings({ vibrationEnabled: e.target.checked })}
            className="w-5 h-5 accent-amber-500 cursor-pointer"
          />
        </label>
      </section>

      {/* Local Storage, Backup & Reset */}
      <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-950 dark:text-white">
          Backup & Data Persistence
        </h2>

        <div className="rounded-2xl bg-slate-100 dark:bg-white/[0.04] p-3.5 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
          <span>
            POWER GRID stores all progress offline in your browser&apos;s local storage and IndexedDB (<code className="font-mono-num">power_grid_db_v1</code>). Clearing browser site data can erase local progress — export a JSON backup anytime to safeguard or transfer your records.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onExportBackup();
              setStatusMessage({ kind: 'ok', text: 'POWER GRID JSON backup downloaded.' });
            }}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 font-semibold text-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-slate-900 dark:text-white font-semibold text-sm cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />
        </div>

        {statusMessage && (
          <div
            className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
              statusMessage.kind === 'ok'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-rose-600 dark:text-rose-400">
              Reset POWER GRID Data
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Clears POWER GRID saves, records, badges, and streaks only. SHAPE GRID data is never touched.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-600 dark:text-rose-400 font-semibold text-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Data</span>
          </button>
        </div>
      </section>

      {confirmReset && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111723] border border-rose-500/35 p-6 space-y-4">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold">Reset Only POWER GRID?</h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This permanently clears POWER GRID scores, level, badges, streaks, and history on this device. Your SHAPE GRID progress remains completely safe.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="py-3 rounded-2xl bg-slate-100 dark:bg-white/[0.08] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onResetPowerData();
                  setConfirmReset(false);
                  setStatusMessage({ kind: 'ok', text: 'POWER GRID data has been reset cleanly.' });
                }}
                className="py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
