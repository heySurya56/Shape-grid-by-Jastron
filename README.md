# Grid Collection — POWER GRID & SHAPE GRID

A lightweight, offline-first puzzle collection featuring two completely independent games sharing a unified tactile UI experience:

- **SHAPE GRID** — A number-free geometric merging puzzle with 54 handcrafted SVG shapes plus an unlimited procedural geometry engine, 4 modes (`Quick Play`, `Unlimited`, `Your Wish`, `Random`), 4 gameplay-affecting difficulties (`Explorer`, `Strategist`, `Mastermind`, `Legend`), custom N-way merging, independent Game Score & Player Level progression, 50 progressively revealed badges with rarity & reward overlays, local daily streaks, procedural Web Audio SFX + ambient music, haptics, and isolated local persistence.
- **POWER GRID** — The companion numeric power-merging puzzle (`2 → 4 → 8 → 16 → ... → 2048+`) with its own completely independent game state, scoring, statistics, and storage namespace.

## Independent Data Architecture

| Game | localStorage Namespace | IndexedDB Database |
| :--- | :--- | :--- |
| **SHAPE GRID** | `shape_grid_v1_*` (schema v2 migration) | `shape_grid_db_v1` |
| **POWER GRID** | `power_grid_v1_*` | `power_grid_db_v1` |

Both games validate and migrate saved data safely and never overwrite each other's records, active boards, settings, badges, or history.

## Random Grid Rule

In **Random** mode, rectangular random boards strictly enforce **`ROWS > COLUMNS`** (e.g., `5×4`, `6×3`, `7×5`, `8×4`, `9×6`, `10×7`), with configurable dimension bounds, guaranteed playable initial arrangements, live board preview, and instant rerolling.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run lint
npm run build
npm run preview
```

## GitHub Pages Deployment

1. Push this repository to GitHub with `main` as your default branch.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` builds and publishes `dist/` automatically using Vite's relative base path (`base: './'`).

## Offline & Capacitor Android Readiness

- Zero backend or external API requirements for gameplay.
- Zero external runtime asset requests — all geometric shapes are pure inline SVGs and all sound effects & ambient music are synthesized locally via Web Audio API.
- Static assets are precached by `public/sw.js` with a Web App Manifest (`public/manifest.webmanifest`).
- Relative asset paths (`./`) work out of the box inside Capacitor Android WebViews (`npx cap sync android`).
