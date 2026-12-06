# GRID STUDIO — SHAPE GRID & POWER GRID

An offline-first Progressive Web App hosting **two completely independent puzzle games** under one unified collection:

1. **SHAPE GRID** — A number-free geometric merging puzzle with 50+ handcrafted shapes and unlimited procedural progression.
2. **POWER GRID** — A customizable mathematical number-merging puzzle powered by an exact `BigInt` engine supporting arbitrary bases (`B > 1`), rectangular grids (`2×2` to `10×10`), custom `K`-way merges, 4 difficulty levels, normalized Player Levels, 50 progressive badges across 6 rarities, daily streaks, and Web Audio synthesis.

Both games maintain **100% isolated** game engines, high scores, badges, streaks, statistics, settings, `localStorage` keys, and `IndexedDB` databases (`shape_grid_db_v1` and `power_grid_db_v1`).

---

## POWER GRID Highlights

- **Exact `BigInt` Mathematical Engine**: Supports presets (`2`, `3`, `5`, `10`) and any custom integer base `B > 1`. Merging `K` identical tiles of value `V` produces one tile of value `V × B` with zero floating-point overflow or precision loss.
- **Custom Square & Rectangular Boards**: Presets (`4×4`, `5×5`, `6×6`, `7×7`), rectangular layouts (`3×5`, `4×6`, `5×7`, `3×8`, `6×7`), and full independent row/column controls from `2×2` up to `10×10`.
- **Deterministic `K`-Way Merging**: Supports `2×`, `3×`, up to `6×` merges with greedy edge-first grouping, no double-merging in a single move, and full 4-direction game-over detection.
- **Per-Configuration High Scores & Normalized Player Level**: Every `(base, rows, cols, mergeCount, difficulty)` combination tracks its own independent best score, while Player Level XP is normalized by exponent step so all bases progress fairly.
- **50 Badges Across 5 Categories & 6 Rarities**: Bronze, Silver, Gold, Platinum, Diamond, and Legendary bespoke SVG emblems with progressive 10-badge batch discovery tailored to local play habits.
- **Daily Streak System**: Local calendar dates counted strictly after completed valid sessions (at least 3 moves and 1 merge), with milestones from 1 to 100 days.
- **Offline Audio & Backup**: Original procedural Web Audio SFX + optional ambient music loop, plus JSON Export/Import backup.

---

## Local Development & Verification

```bash
npm install
npm run dev          # Local dev server (port 3000)
npm run lint         # TypeScript type-check (tsc --noEmit)
npm run build        # Production bundle into dist/ (relative paths via base: './')
npx tsx src/games/power-grid/engine/powerEngine.test.ts  # Automated POWER GRID engine tests
```

---

## GitHub Pages Deployment

The Vite config uses `base: './'` and all PWA assets (`manifest.webmanifest`, `sw.js`, icons) use relative paths so the app runs cleanly on both root domains and GitHub Pages subpaths. A workflow is included at `.github/workflows/deploy.yml`.

---

## Android Packaging with Capacitor (APK / AAB)

Because the web build outputs static relative-path assets into `dist/`, you can wrap the app for Android using Capacitor without rewriting game logic:

```bash
# 1. Build the production web bundle
npm run build

# 2. Install Capacitor CLI & Android platform
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli

# 3. Initialize Capacitor (one-time)
npx cap init "Grid Studio" "com.gridstudio.puzzles" --web-dir dist

# 4. Add Android project & sync web assets
npx cap add android
npx cap sync android

# 5. Open in Android Studio to sign and build APK or Google Play AAB
npx cap open android
```

In Android Studio:
- Use **Build → Build Bundle(s) / APK(s) → Build APK(s)** for direct device testing.
- Use **Build → Generate Signed Bundle / APK → Android App Bundle (AAB)** for Google Play release.
- Hardware back navigation is already handled in-app via History `popstate` listeners.
