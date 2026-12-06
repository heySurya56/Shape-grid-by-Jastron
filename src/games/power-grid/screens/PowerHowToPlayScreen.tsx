import React from 'react';
import { ArrowLeft, Award, Flame, Grid2x2, Layers, TrendingUp, Zap } from 'lucide-react';

interface PowerHowToPlayScreenProps {
  onBack: () => void;
}

export const PowerHowToPlayScreen: React.FC<PowerHowToPlayScreenProps> = ({ onBack }) => {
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
          How to Play POWER GRID
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          A precise, arbitrary-base mathematical merging puzzle built on exact BigInt arithmetic.
        </p>
      </div>

      <div className="space-y-4">
        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <Zap className="w-4 h-4 text-amber-500" />
            <span>1. Arbitrary Base Progression (V × B)</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Choose any positive integer base <strong className="font-mono-num">B &gt; 1</strong> (presets 2, 3, 5, 10 or any custom number). Whenever <strong className="font-mono-num">K</strong> identical tiles of value <strong className="font-mono-num">V</strong> collide along your slide direction, they fuse into one upgraded tile of value <strong className="font-mono-num">V × B</strong>.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs font-mono-num">
            <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2">
              Base 2: 2 → 4 → 8 → 16 → 32 → 2048+
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2">
              Base 3: 3 → 9 → 27 → 81 → 243 → 6561+
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2">
              Base 5: 5 → 25 → 125 → 625 → 3125+
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] px-3 py-2">
              Base 10: 10 → 100 → 1000 → 10K → 1M+
            </div>
          </div>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <Layers className="w-4 h-4 text-sky-500" />
            <span>2. K-Way Deterministic Merging</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Tiles slide toward the chosen edge and group greedily from that edge. If <strong>K</strong> consecutive tiles share the same value, all <strong>K</strong> combine into a single next-power tile. A newly created tile never merges twice in the same move, and extra matching tiles stay intact.
          </p>
          <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] px-3.5 py-2.5 text-xs font-mono-num text-slate-700 dark:text-slate-200">
            Example (Base 3, K = 3, Slide Left): [3, 3, 3, 3, 3] → [9, 3, 3]
          </div>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <Grid2x2 className="w-4 h-4 text-emerald-500" />
            <span>3. Custom Rectangular Boards & 4 Difficulties</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Play square grids (<strong className="font-mono-num">4×4</strong> to <strong className="font-mono-num">7×7</strong>) or independent rectangular layouts (<strong className="font-mono-num">2×2</strong> up to <strong className="font-mono-num">10×10</strong>, like <strong className="font-mono-num">3×5</strong>, <strong className="font-mono-num">4×6</strong>, or <strong className="font-mono-num">3×8</strong>). Higher difficulties (<strong>Explorer → Strategist → Mastermind → Legend</strong>) increase starting tile density, introduce mixed-tier spawns, and raise double-spawn pressure in exchange for higher score and XP multipliers.
          </p>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <TrendingUp className="w-4 h-4 text-indigo-500" />
            <span>4. Fair Normalized Player Level & Per-Setup Records</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every unique configuration — <strong className="font-mono-num">(Base, Rows, Columns, Merge Count, Difficulty)</strong> — keeps its own high score. Meanwhile, your <strong>Player Level</strong> awards XP based on mathematical exponent steps rather than raw numeric size, so Base 2 and Base 10 progress fairly side-by-side.
          </p>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#111723] border border-slate-200 dark:border-white/[0.08] p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-display text-base font-bold text-slate-950 dark:text-white">
            <Award className="w-4 h-4 text-amber-500" />
            <Flame className="w-4 h-4 text-orange-500" />
            <span>5. 50 Progressive Badges & Daily Streaks</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Start with 12 revealed badges; every 10 earned badges unveils the next curated tier of 10 until all 50 are discovered. Daily streaks count strictly on local calendar dates after you complete a valid session (at least 3 moves and 1 merge).
          </p>
        </section>
      </div>
    </div>
  );
};
