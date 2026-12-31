# Interactive Periodic Table

An interactive, standard 18-column periodic table built with vanilla HTML, CSS, and JavaScript, featuring Google's `<model-viewer>` for 3D Bohr models.

## Features

- **Single source of truth**: Renders all 119 elements (1–118 confirmed + hypothetical `119 Uue`) directly from `db.js`.
- **Search & category filtering**: Search by element name, symbol, or atomic number (`Enter` selects the first match, `Escape` clears), and filter by clicking any category in the legend.
- **Dual detail views**: Shows an embedded quick-inspect card inside the table (columns 3–12, rows 1–3) alongside a full details panel below with grouped properties, element photography, Wikipedia links, and interactive 3D Bohr models.
- **Accurate, null-safe formatting**: Displays `N/A` / `Unknown` for missing fields, uses `g/L` for gases and `g/cm³` for solids/liquids, and shows fallbacks if an image or 3D model is unavailable.
- **Keyboard accessible & responsive**: Uses native `<button>` cells with focus rings, `ArrowLeft`/`ArrowRight` stepping, Prev/Next buttons, and a horizontally scrollable table layout on narrow screens with a responsive details panel.

## Files

| File | Description |
| :--- | :--- |
| `index.html` | Semantic page markup and `<model-viewer>` loader |
| `style.css` | Design tokens, 18-column CSS Grid layout, category colors, and responsive styles |
| `app.js` | Grid rendering, search, category filtering, keyboard navigation, and detail rendering |
| `db.js` | Element dataset (`DbData.elements`) and `getInfo(atomic_number)` helper |

## Running Locally

Open `index.html` directly in a modern browser, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. Note that element photos, 3D Bohr `.glb` models, Google Fonts, and `<model-viewer>` require an internet connection; fallbacks are shown if images or 3D models fail to load.

## Authors

- [@ankursingh0313](https://github.com/ankursingh0313)
- [@aman-SINGH7999](https://github.com/aman-SINGH7999)
