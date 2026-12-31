# Interactive Periodic Table

An interactive, zero-build periodic table built with vanilla HTML, CSS, and JavaScript, featuring all 119 elements (`1–118` confirmed + hypothetical `119 Uue`), rendered from a single dataset (`db.js`).

## Features

- **Standard (18-col) & Wide (32-col) Layouts** — Toggle between the classic layout and the extended 32-column table with lanthanides and actinides inline (`wxpos`/`wypos`).
- **Temperature & Phase Slider (`0–6500 K`)** — Dynamically visualize each element's phase (*Solid*, *Liquid*, *Gas*, *Unknown*) at any temperature, with **K / °C / °F** unit conversion and a quick **STP (298 K)** reset.
- **Property Heatmap & Color Modes** — Color the table by *Category*, *Phase at Temperature*, *Block (`s`/`p`/`d`/`f`)*, *Electronegativity*, *Atomic Mass*, *Melting Point*, *Boiling Point*, *1st Ionization Energy*, *Density (log scale)*, *Electron Affinity*, or *CPK Color*.
- **Search & Legend Filtering** — Search by name, symbol, or atomic number (`Enter` selects the first match, `Escape` clears), and click legend chips to filter by category, phase, or block.
- **2D & 3D Atomic Models** — Offline-ready inline **2D Bohr electron shell SVG** in the quick-inspect card and compare view, plus a **3D / 2D Shells** switcher in the details panel using `<model-viewer>` with automatic fallback if a 3D model is unavailable or fails to load.
- **Deeper Element Inspection** — Successive **ionization energies SVG chart** (linear/log scale toggle, shell-jump highlights, hover/focus readouts), emission spectrum links when available, Wikipedia links, and clickable Wikimedia image attribution credits.
- **Side-by-Side Compare Mode** — Compare any two elements across atomic, physical, electronic, and discovery properties with higher-value highlights, swap, and clear actions.
- **Interactive Quiz Mode** — Practice *Symbol → Name*, *Name → Symbol*, *Atomic # → Element*, and *Element → Category*, scoped to all elements or any single category, with score and streak tracking.
- **Accessibility, Deep Linking & Theme** — Native `<button>` cells, full 2D arrow-key navigation (`↑ ↓ ← →`), URL hash deep links (`#Fe` or `#26`), and persisted **Light / Dark** theme toggle respecting `prefers-color-scheme`.

## Files

| File | Description |
| :--- | :--- |
| `index.html` | Semantic markup, toolbar controls, compare panel, details panel, and quiz `<dialog>` |
| `style.css` | Light/dark theme tokens, 18/32-column CSS Grid layouts, charts, and responsive styles |
| `app.js` | Rendering, heatmaps, temperature/phase logic, SVG Bohr & IE charts, compare mode, quiz, deep linking, and 2D navigation |
| `db.js` | Single source of truth element dataset (`DbData.elements`) and `getInfo(atomic_number)` helper |
| `scripts/check.js` | Zero-dependency JS syntax, data integrity, grid collision, and duplicate ID checks |
| `.github/workflows/ci.yml` | GitHub Actions CI running `node scripts/check.js` on pushes and PRs to `main` |
| `.github/workflows/pages.yml` | GitHub Pages deployment workflow for static hosting |

## Running Locally & Checks

Open `index.html` in a modern browser, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Run the automated checks locally:

```bash
node scripts/check.js
```

Note: Element photos, 3D `.glb` models, Google Fonts, and `<model-viewer>` require internet access; the 2D Bohr SVG diagrams and all core table/filter/compare/quiz features work offline.

## Enabling GitHub Pages

In repository **Settings → Pages**, set **Source** to **GitHub Actions**. Pushes to `main` will then automatically publish the site via `.github/workflows/pages.yml`.

## Authors

- [@ankursingh0313](https://github.com/ankursingh0313)
- [@aman-SINGH7999](https://github.com/aman-SINGH7999)
