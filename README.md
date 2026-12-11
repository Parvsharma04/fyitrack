# FYITrack

See where your money goes and what it becomes. Map income, wallet, spends, debt and assets, then watch your net worth, debt-free date and cash low point update live, from 1 to 20 years out.

Private by design: everything lives in your browser's `localStorage`, works offline, and installs as a PWA. No accounts, trackers or remote scripts (the only external request is the Manrope font, with a full system-font fallback).

## What's in v3

- **Flow Map** replaces the freeform canvas. Income, Wallet, Spends, Debt and Assets are auto-laid-out, with animated links on desktop and short connectors on mobile.
- **Two tabs**: *Flow* to build, *Future* to see and plan. A live net-worth hero (with horizon 1Y to 20Y and sparkline) stays on both, and the horizon also sets the projected balances on Flow's asset, investment and debt rows.
- **No forms**: tap a row, edit one big number in a sheet (a drawer on desktop). Delete is instant with Undo.
- **Future**: scrub the chart, see wallet danger zones, drag big-payment pins and watch interest saved and the debt-free date change.
- **Provident fund (EPF)**: enter Basic + DA on your salary (or each employer part) and the app splits it into your 12% share, employer EPF (3.67%, earns interest), EPS pension (8.33%, no interest) and EDLI cover (0.5%). Track your passbook and pension balances under Assets; they follow the horizon toggle, so you can see projected EPF and pension at 1Y to 20Y.
- **Templates, real dates** (Mar 2029, not month 27), first-run presets and coach marks.
- Dark by default, light theme, reduced-motion support, keyboard alternatives to every drag.

## Quick start

```bash
npm install        # dev tooling only (esbuild, jsdom)
npm run dev        # rebuilds on change, serves http://localhost:5173
npm test           # builds, then runs simulation + UI smoke tests
npm run build      # writes dist/ (single FyiTrack.html + PWA files, 90 KB budget)
```

Open `dist/FyiTrack.html` directly in a browser, or deploy the `dist/` folder to any static host. Requires Node 20+.

## GitHub Pages and releases

The repository includes two GitHub Actions workflows:

- **Deploy to GitHub Pages** runs on every push to `main` and publishes `dist/`.
- **Create release** runs when a `v*` tag is pushed and attaches a distributable ZIP.

Before the first deployment, open **Settings > Pages** in GitHub and set **Build and deployment > Source** to **GitHub Actions**. The site will remain unavailable with a deployment 404 until this setting is enabled.

```bash
# Deploy the latest main branch
git push origin main

# Create and publish a downloadable release
git tag v3.0.0
git push origin v3.0.0
```

GitHub Pages will use the generated `index.html`. The release workflow creates `FyiTrack-v3.0.0.zip` and a SHA-256 checksum.

## Project structure

```
src/
  index.html        Shell and head (inlined CSS/JS placeholders)
  styles/           base (tokens) -> components -> views
  core/             Pure logic, no DOM: format, sim, model, selftest
  ui/               DOM code: util, icons, store, sheet, flow, editor, future, app
public/             manifest, service worker, icons (copied to dist/)
scripts/            build.mjs (bundle + minify), dev.mjs (watch + serve)
tests/              node:test suites (core/*.test.js, ui via jsdom)
docs/               Build prompt (spec), v2 design doc, legacy v2 app
dist/               Build output (git-ignored)
```

Concatenation order is defined in `scripts/build.mjs`; all source files share one IIFE scope, so there are no imports to maintain.

### Where to change things

| Goal | File |
| --- | --- |
| Projection rules | `src/core/sim.js` (must match spec section 6) |
| Data shape, validation, migration, templates, presets | `src/core/model.js` |
| Colours, spacing, type | `src/styles/base.css` (tokens only live here) |
| Flow rows, drag and swipe | `src/ui/flow.js` |
| Item editor | `src/ui/editor.js` |
| Chart, pins, impact | `src/ui/future.js` |

## Data

Saved under `mf3` (version 4). Data from the previous app (`mf2`) is migrated automatically on first load. Use *Settings > Copy my data* to back up and *Paste to import* to restore. `window.__selfTest()` in the browser console runs the acceptance tests A to H.

See [`docs/build-prompt-v3.md`](docs/build-prompt-v3.md) for the full product spec.
