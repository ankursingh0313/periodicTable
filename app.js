(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const CATEGORIES = [
    { key: "alkali_metals", label: "Alkali metals" },
    { key: "alkaline_earth_metals", label: "Alkaline earth metals" },
    { key: "transition_metals", label: "Transition metals" },
    { key: "post-transition_metals", label: "Post-transition metals" },
    { key: "metalloids", label: "Metalloids" },
    { key: "reactive_non-metals", label: "Reactive nonmetals" },
    { key: "noble_gases", label: "Noble gases" },
    { key: "lanthanides", label: "Lanthanides" },
    { key: "actinides", label: "Actinides" },
    { key: "unknown_properties", label: "Unknown properties" },
  ];

  const PHASES = [
    { key: "Solid", label: "Solid", swatchClass: "phase-solid" },
    { key: "Liquid", label: "Liquid", swatchClass: "phase-liquid" },
    { key: "Gas", label: "Gas", swatchClass: "phase-gas" },
    { key: "Unknown", label: "Unknown", swatchClass: "phase-unknown" },
  ];

  const BLOCKS = [
    { key: "s", label: "s-block", swatchClass: "block-s" },
    { key: "p", label: "p-block", swatchClass: "block-p" },
    { key: "d", label: "d-block", swatchClass: "block-d" },
    { key: "f", label: "f-block", swatchClass: "block-f" },
  ];

  const NUMERIC_MODES = {
    electronegativity_pauling: {
      label: "Electronegativity (Pauling)",
      unit: "",
      getValue: (e) => e.electronegativity_pauling,
      palette: ["#dbeafe", "#3b82f6", "#1e3a8a"],
      log: false,
    },
    atomic_mass: {
      label: "Atomic mass",
      unit: "u",
      getValue: (e) => e.atomic_mass,
      palette: ["#ecfdf5", "#10b981", "#064e3b"],
      log: false,
    },
    melt: {
      label: "Melting point",
      isTemp: true,
      getValue: (e) => e.melt,
      palette: ["#e0f2fe", "#f59e0b", "#b91c1c"],
      log: false,
    },
    boil: {
      label: "Boiling point",
      isTemp: true,
      getValue: (e) => e.boil,
      palette: ["#e0f2fe", "#f97316", "#7f1d1d"],
      log: false,
    },
    ionization_energy: {
      label: "1st ionization energy",
      unit: "kJ/mol",
      getValue: (e) =>
        Array.isArray(e.ionization_energies) && e.ionization_energies.length > 0
          ? e.ionization_energies[0]
          : null,
      palette: ["#fef9c3", "#eab308", "#713f12"],
      log: false,
    },
    density: {
      label: "Density (log scale)",
      unit: "",
      getValue: (e) => (e.density > 0 ? e.density : null),
      palette: ["#f1f5f9", "#0ea5e9", "#0c4a6e"],
      log: true,
    },
    electron_affinity: {
      label: "Electron affinity",
      unit: "kJ/mol",
      getValue: (e) => e.electron_affinity,
      palette: ["#fce7f3", "#ec4899", "#831843"],
      log: false,
    },
  };

  const CATEGORY_LABELS = new Map(CATEGORIES.map((c) => [c.key, c.label]));
  const VALID_CATEGORY_KEYS = new Set(CATEGORIES.map((c) => c.key));

  const elements = Array.isArray(DbData?.elements) ? DbData.elements : [];
  const elementsByNumber = new Map(elements.map((el) => [el.number, el]));
  const elementsBySymbol = new Map(
    elements.map((el) => [el.symbol.toLowerCase(), el])
  );

  const minNumber = elements.length
    ? Math.min(...elements.map((el) => el.number))
    : 1;
  const maxNumber = elements.length
    ? Math.max(...elements.map((el) => el.number))
    : 119;

  // Precompute numeric ranges for heatmap coloring
  const numericRanges = {};
  Object.entries(NUMERIC_MODES).forEach(([key, cfg]) => {
    const vals = elements.map(cfg.getValue).filter((v) => typeof v === "number" && !Number.isNaN(v));
    numericRanges[key] = {
      min: vals.length ? Math.min(...vals) : 0,
      max: vals.length ? Math.max(...vals) : 1,
    };
  });

  // State
  let activeButton = null;
  let activeElementNumber = null;
  let activeFilter = null; // { type: 'category'|'phase'|'block', value: string }
  let searchQuery = "";
  let colorMode = "category";
  let layoutMode = "standard"; // 'standard' | 'wide'
  let tempUnit = "K"; // 'K' | 'C' | 'F'
  let currentTempK = 298;
  let modelViewMode = "3d"; // '3d' | '2d'
  let ieScaleMode = "log"; // 'linear' | 'log'
  let compareSlotA = 1;
  let compareSlotB = 2;

  const cellButtons = new Map();
  let gridLabels = [];

  // DOM references
  const tableEl = document.getElementById("periodic-table");
  const legendEl = document.getElementById("dynamic-legend");
  const searchInput = document.getElementById("element-search");
  const clearBtn = document.getElementById("clear-filters");
  const matchStatusEl = document.getElementById("match-status");
  const colorModeSelect = document.getElementById("color-mode");
  const layoutStdBtn = document.getElementById("layout-standard");
  const layoutWideBtn = document.getElementById("layout-wide");
  const unitBtns = [...document.querySelectorAll(".unit-btn")];
  const tempSlider = document.getElementById("temp-slider");
  const tempReadout = document.getElementById("temp-readout");
  const tempSecondary = document.getElementById("temp-secondary");
  const tempResetBtn = document.getElementById("temp-reset");

  const themeToggleBtn = document.getElementById("theme-toggle");
  const themeIconMoon = document.getElementById("theme-icon-moon");
  const themeIconSun = document.getElementById("theme-icon-sun");

  const openCompareBtn = document.getElementById("open-compare");
  const compareCountPill = document.getElementById("compare-count");
  const comparePanel = document.getElementById("compare-panel");
  const compareSwapBtn = document.getElementById("compare-swap");
  const compareClearBtn = document.getElementById("compare-clear");
  const compareCloseBtn = document.getElementById("compare-close");
  const compareSelectA = document.getElementById("compare-select-a");
  const compareSelectB = document.getElementById("compare-select-b");
  const compareBody = document.getElementById("compare-body");

  const detailBadgeEl = document.getElementById("detail-badge");
  const detailNameEl = document.getElementById("detail-name");
  const detailTagsEl = document.getElementById("detail-tags");
  const detailCompareBtn = document.getElementById("detail-compare-btn");
  const prevBtn = document.getElementById("prev-element");
  const nextBtn = document.getElementById("next-element");

  const detailImageEl = document.getElementById("detail-image");
  const detailImageFallbackEl = document.getElementById("detail-image-fallback");
  const detailImageCaptionEl = document.getElementById("detail-image-caption");
  const detailImageAttrEl = document.getElementById("detail-image-attribution");

  const modelView3dBtn = document.getElementById("model-view-3d");
  const modelView2dBtn = document.getElementById("model-view-2d");
  const detailModelEl = document.getElementById("detail-model");
  const detailBohrSvgHost = document.getElementById("detail-bohr-svg");
  const detailModelFallbackEl = document.getElementById("detail-model-fallback");
  const detailModelCaptionEl = document.getElementById("detail-model-caption");

  const detailSummaryEl = document.getElementById("detail-summary");
  const detailPropertiesEl = document.getElementById("detail-properties");
  const ieChartSection = document.getElementById("ionization-chart-section");
  const ieChartReadout = document.getElementById("ionization-chart-readout");
  const ieChartEl = document.getElementById("ionization-chart");
  const ieScaleLinearBtn = document.getElementById("ie-scale-linear");
  const ieScaleLogBtn = document.getElementById("ie-scale-log");
  const detailSourceEl = document.getElementById("detail-source");
  const detailSpectrumEl = document.getElementById("detail-spectrum");

  const quizDialog = document.getElementById("quiz-dialog");
  const openQuizBtn = document.getElementById("open-quiz");
  const quizCloseBtn = document.getElementById("quiz-close");
  const quizModeSelect = document.getElementById("quiz-mode");
  const quizScopeSelect = document.getElementById("quiz-scope");
  const quizScoreEl = document.getElementById("quiz-score");
  const quizStreakEl = document.getElementById("quiz-streak");
  const quizPromptBadge = document.getElementById("quiz-prompt-badge");
  const quizPromptText = document.getElementById("quiz-prompt-text");
  const quizOptionsEl = document.getElementById("quiz-options");
  const quizFeedbackEl = document.getElementById("quiz-feedback");
  const quizInspectBtn = document.getElementById("quiz-inspect");
  const quizResetStatsBtn = document.getElementById("quiz-reset-stats");
  const quizNextBtn = document.getElementById("quiz-next");

  // Helpers
  function hasValue(value) {
    return value !== null && value !== undefined && value !== "";
  }

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createSvgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  }

  function getCategoryKey(element) {
    const first = Array.isArray(element.props) ? element.props[0] : null;
    return VALID_CATEGORY_KEYS.has(first) ? first : "unknown_properties";
  }

  function formatMass(mass, maxDecimals = 4) {
    if (!hasValue(mass) || typeof mass !== "number") return "N/A";
    return Number(mass.toFixed(maxDecimals)).toString();
  }

  function convertTemp(kelvin, unit = tempUnit) {
    if (unit === "C") return kelvin - 273.15;
    if (unit === "F") return (kelvin - 273.15) * (9 / 5) + 32;
    return kelvin;
  }

  function unitSuffix(unit = tempUnit) {
    if (unit === "C") return "°C";
    if (unit === "F") return "°F";
    return "K";
  }

  function formatTemp(kelvin, unit = tempUnit, decimals = 1) {
    if (!hasValue(kelvin) || typeof kelvin !== "number") return null;
    const val = convertTemp(kelvin, unit);
    const rounded = Number(val.toFixed(decimals));
    return `${rounded} ${unitSuffix(unit)}`;
  }

  function formatDensity(element) {
    if (!hasValue(element.density)) return null;
    const unit = element.phase === "Gas" ? "g/L" : "g/cm³";
    return `${element.density} ${unit}`;
  }

  function formatUnit(value, unit) {
    if (!hasValue(value)) return null;
    return `${value} ${unit}`;
  }

  function getPhaseAtTemp(element, tempK) {
    const melt = typeof element.melt === "number" ? element.melt : null;
    const boil = typeof element.boil === "number" ? element.boil : null;
    if (melt === null && boil === null) return "Unknown";
    if (boil !== null && tempK >= boil) return "Gas";
    if (melt !== null && tempK >= melt) return "Liquid";
    if (melt !== null && tempK < melt) return "Solid";
    if (boil !== null && tempK < boil) return "Unknown";
    return "Unknown";
  }

  // Color utilities for heatmap / CPK contrast
  function parseHex(hex) {
    const clean = hex.replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function lerpColor(hexA, hexB, t) {
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    const clamped = Math.max(0, Math.min(1, t));
    const r = Math.round(a[0] + (b[0] - a[0]) * clamped);
    const g = Math.round(a[1] + (b[1] - a[1]) * clamped);
    const bl = Math.round(a[2] + (b[2] - a[2]) * clamped);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function samplePalette(palette, t) {
    const clamped = Math.max(0, Math.min(1, t));
    if (clamped <= 0.5) return lerpColor(palette[0], palette[1], clamped * 2);
    return lerpColor(palette[1], palette[2], (clamped - 0.5) * 2);
  }

  function pickContrastInk(colorStr) {
    let r = 255;
    let g = 255;
    let b = 255;
    if (colorStr.startsWith("rgb")) {
      const m = colorStr.match(/(\d+),\s*(\d+),\s*(\d+)/);
      if (m) [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
    } else {
      const p = parseHex(colorStr);
      if (p) [r, g, b] = p;
    }
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.58 ? "#111827" : "#f8fafc";
  }

  // Inline 2D Bohr Shell Diagram SVG (works offline, instant render)
  function createBohrSvg(element) {
    const shells = Array.isArray(element.shells) ? element.shells : [];
    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const svg = createSvgEl("svg", {
      viewBox: `0 0 ${size} ${size}`,
      class: "bohr-svg",
      role: "img",
      "aria-label": `2D Bohr electron shell diagram of ${element.name}: shells ${shells.join(", ")}`,
    });

    // Nucleus
    svg.appendChild(
      createSvgEl("circle", {
        cx,
        cy,
        r: 16,
        fill: "#1d4ed8",
        stroke: "#93c5fd",
        "stroke-width": 1.5,
      })
    );
    const symText = createSvgEl("text", {
      x: cx,
      y: cy + 4.5,
      "text-anchor": "middle",
      fill: "#f8fafc",
      "font-size": element.symbol.length > 2 ? "10" : "12",
      "font-weight": "700",
      "font-family": "IBM Plex Mono, monospace",
    });
    symText.textContent = element.symbol;
    svg.appendChild(symText);

    const maxShells = shells.length;
    if (maxShells === 0) return svg;

    const minR = 27;
    const maxR = 82;
    const step = maxShells === 1 ? 0 : (maxR - minR) / (maxShells - 1);

    shells.forEach((count, i) => {
      const r = maxShells === 1 ? 46 : minR + i * step;
      svg.appendChild(
        createSvgEl("circle", {
          cx,
          cy,
          r: r.toFixed(1),
          fill: "none",
          stroke: "rgba(148, 163, 184, 0.45)",
          "stroke-width": 1,
        })
      );

      const electronR = maxShells > 5 ? 2.4 : 3.2;
      for (let e = 0; e < count; e += 1) {
        const angle = (2 * Math.PI * e) / count - Math.PI / 2;
        const ex = cx + r * Math.cos(angle);
        const ey = cy + r * Math.sin(angle);
        svg.appendChild(
          createSvgEl("circle", {
            cx: ex.toFixed(2),
            cy: ey.toFixed(2),
            r: electronR,
            fill: "#38bdf8",
          })
        );
      }
    });

    return svg;
  }

  // Safe attribution text linkifier (no innerHTML)
  function renderAttribution(container, text) {
    container.replaceChildren();
    if (!text) return;
    const cleaned = text.replace(/<(https?:\/\/[^\s<>",]+)>/g, "$1");
    const urlPattern = /(https?:\/\/[^\s<>",]+)/g;
    let lastIndex = 0;
    let match;
    while ((match = urlPattern.exec(cleaned)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(
          document.createTextNode(cleaned.slice(lastIndex, match.index))
        );
      }
      const url = match[1];
      const link = createEl("a", "", url.replace(/^https?:\/\//, "").replace(/\/$/, ""));
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      container.appendChild(link);
      lastIndex = match.index + url.length;
    }
    if (lastIndex < cleaned.length) {
      container.appendChild(document.createTextNode(cleaned.slice(lastIndex)));
    }
  }

  // Theme management
  function syncThemeIcons(theme) {
    const isDark = theme === "dark";
    themeIconMoon.toggleAttribute("hidden", isDark);
    themeIconSun.toggleAttribute("hidden", !isDark);
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  function initTheme() {
    const current = document.documentElement.dataset.theme || "light";
    syncThemeIcons(current);
    themeToggleBtn.addEventListener("click", () => {
      const next =
        document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("pt-theme", next);
      } catch {
        // Ignore storage errors
      }
      syncThemeIcons(next);
    });
  }

  // Embedded quick-inspect card
  const infoCard = createEl("aside", "info-card");
  infoCard.setAttribute("aria-label", "Selected element summary");
  const cardLeft = createEl("div", "card-left");
  const cardMiddle = createEl("div", "card-middle");
  const cardRight = createEl("div", "card-right");
  infoCard.append(cardLeft, cardMiddle, cardRight);

  function renderInfoCard(element) {
    const catKey = getCategoryKey(element);
    cardLeft.className = `card-left ${catKey}`;
    cardLeft.replaceChildren(
      createEl("div", "card-number", String(element.number)),
      createEl("div", "card-symbol", element.symbol),
      createEl("div", "card-name", element.name),
      createEl("div", "card-mass", `${formatMass(element.atomic_mass)} u`)
    );

    const firstIon =
      Array.isArray(element.ionization_energies) &&
      element.ionization_energies.length > 0
        ? `${element.ionization_energies[0]} kJ/mol`
        : "N/A";

    const livePhase = getPhaseAtTemp(element, currentTempK);
    const statsGrid = createEl("div", "card-stats");
    const quickStats = [
      ["Category", CATEGORY_LABELS.get(catKey) || element.category || "N/A"],
      [`Phase @ ${Math.round(convertTemp(currentTempK))} ${unitSuffix()}`, livePhase],
      ["Density", formatDensity(element) || "N/A"],
      [
        "Melt / Boil",
        `${formatTemp(element.melt, tempUnit, 0) || "N/A"} / ${
          formatTemp(element.boil, tempUnit, 0) || "N/A"
        }`,
      ],
      ["Electron Config", element.electron_configuration_semantic || "N/A"],
      ["1st Ionization", firstIon],
      [
        "Electronegativity",
        hasValue(element.electronegativity_pauling)
          ? String(element.electronegativity_pauling)
          : "N/A",
      ],
      ["Discovered", element.discovered_by || "Unknown"],
    ];

    quickStats.forEach(([label, value]) => {
      const stat = createEl("div", "card-stat");
      stat.append(
        createEl("span", "card-stat-label", label),
        createEl("span", "card-stat-value", value)
      );
      statsGrid.appendChild(stat);
    });

    cardMiddle.replaceChildren(
      statsGrid,
      createEl("p", "card-summary", element.summary || "")
    );

    cardRight.replaceChildren(
      createBohrSvg(element),
      createEl(
        "div",
        "card-shells-caption",
        Array.isArray(element.shells) ? element.shells.join("·") : ""
      )
    );
  }

  // Model view switcher (3D vs 2D SVG)
  function syncModelView(element) {
    const has3d = Boolean(element.bohr_model_3d);
    const show3d = modelViewMode === "3d" && has3d;

    modelView3dBtn.setAttribute("aria-pressed", String(modelViewMode === "3d"));
    modelView2dBtn.setAttribute("aria-pressed", String(modelViewMode === "2d"));

    detailBohrSvgHost.replaceChildren(createBohrSvg(element));

    if (show3d) {
      detailModelEl.hidden = false;
      detailBohrSvgHost.hidden = true;
      detailModelFallbackEl.hidden = true;
      detailModelEl.setAttribute("src", element.bohr_model_3d);
      detailModelEl.setAttribute("alt", `Interactive 3D Bohr model of ${element.name}`);
      if (element.bohr_model_image) {
        detailModelEl.setAttribute("poster", element.bohr_model_image);
      } else {
        detailModelEl.removeAttribute("poster");
      }
      detailModelCaptionEl.textContent =
        "Interactive 3D Bohr model (drag to rotate)";
    } else if (modelViewMode === "2d" || !has3d) {
      detailModelEl.hidden = true;
      detailModelEl.removeAttribute("src");
      detailModelFallbackEl.hidden = true;
      detailBohrSvgHost.hidden = false;
      detailModelCaptionEl.textContent = has3d
        ? `Offline 2D shell diagram (${element.shells.join(", ")})`
        : `2D shell diagram (${element.shells.join(", ")}) — no 3D model available`;
    }
  }

  // Successive Ionization Energy SVG Chart
  function renderIonizationChart(element) {
    const energies = Array.isArray(element.ionization_energies)
      ? element.ionization_energies
      : [];

    if (energies.length < 2) {
      ieChartSection.hidden = true;
      ieChartEl.replaceChildren();
      return;
    }

    ieChartSection.hidden = false;
    ieScaleLinearBtn.setAttribute("aria-pressed", String(ieScaleMode === "linear"));
    ieScaleLogBtn.setAttribute("aria-pressed", String(ieScaleMode === "log"));
    ieChartReadout.textContent = `Hover or focus a bar to inspect (${energies.length} levels, kJ/mol)`;

    const width = Math.max(460, energies.length * 18 + 64);
    const height = 170;
    const pad = { top: 14, right: 16, bottom: 26, left: 52 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(...energies);
    const minVal = Math.min(...energies);
    const transform = (v) =>
      ieScaleMode === "log" ? Math.log10(Math.max(1, v)) : v;
    const maxT = transform(maxVal);
    const minT = ieScaleMode === "log" ? Math.floor(transform(minVal)) : 0;
    const spanT = Math.max(0.001, maxT - minT);

    const svg = createSvgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      class: "ie-svg",
      role: "img",
      "aria-label": `Successive ionization energies chart for ${element.name}`,
    });

    // Horizontal grid lines
    const ticks = 4;
    for (let i = 0; i <= ticks; i += 1) {
      const frac = i / ticks;
      const y = pad.top + plotH * (1 - frac);
      svg.appendChild(
        createSvgEl("line", {
          x1: pad.left,
          x2: width - pad.right,
          y1: y.toFixed(1),
          y2: y.toFixed(1),
          class: "ie-grid-line",
        })
      );
      const valAtTick =
        ieScaleMode === "log"
          ? Math.round(Math.pow(10, minT + frac * spanT))
          : Math.round(minT + frac * spanT);
      const label = createSvgEl("text", {
        x: pad.left - 6,
        y: (y + 3.5).toFixed(1),
        "text-anchor": "end",
        class: "ie-axis-text",
      });
      label.textContent =
        valAtTick >= 1000 ? `${(valAtTick / 1000).toFixed(valAtTick >= 10000 ? 0 : 1)}k` : String(valAtTick);
      svg.appendChild(label);
    }

    // Bars (highlight sharp shell jumps > 2.2x previous step)
    const barSlot = plotW / energies.length;
    const barW = Math.max(6, Math.min(28, barSlot * 0.72));

    energies.forEach((val, idx) => {
      const isJump = idx > 0 && val / energies[idx - 1] >= 2.2;
      const norm = (transform(val) - minT) / spanT;
      const bh = Math.max(2, norm * plotH);
      const x = pad.left + idx * barSlot + (barSlot - barW) / 2;
      const y = pad.top + plotH - bh;

      const rect = createSvgEl("rect", {
        x: x.toFixed(1),
        y: y.toFixed(1),
        width: barW.toFixed(1),
        height: bh.toFixed(1),
        rx: 2,
        tabindex: 0,
        class: isJump ? "ie-bar shell-jump" : "ie-bar",
        "aria-label": `IE ${idx + 1}: ${val} kJ/mol${isJump ? " (shell jump)" : ""}`,
      });

      const showVal = () => {
        ieChartReadout.textContent = `IE ${idx + 1}: ${val.toLocaleString()} kJ/mol${
          isJump ? " — major shell jump" : ""
        }`;
      };
      rect.addEventListener("mouseenter", showVal);
      rect.addEventListener("focus", showVal);
      svg.appendChild(rect);

      // X-axis label (avoid crowding when many bars)
      const stepLabel = energies.length > 28 ? 5 : energies.length > 16 ? 2 : 1;
      if ((idx + 1) % stepLabel === 0 || idx === 0) {
        const xText = createSvgEl("text", {
          x: (x + barW / 2).toFixed(1),
          y: height - 8,
          "text-anchor": "middle",
          class: "ie-axis-text",
        });
        xText.textContent = String(idx + 1);
        svg.appendChild(xText);
      }
    });

    ieChartEl.replaceChildren(svg);
  }

  // Full details panel
  function renderDetailsPanel(element) {
    const catKey = getCategoryKey(element);

    detailBadgeEl.className = `detail-badge ${catKey}`;
    detailBadgeEl.replaceChildren(
      createEl("span", "detail-badge-number", String(element.number)),
      createEl("span", "detail-badge-symbol", element.symbol)
    );
    detailNameEl.textContent = element.name;

    const tags = [
      element.category,
      element.phase,
      element.block ? `${element.block}-block` : null,
      hasValue(element.period) ? `Period ${element.period}` : null,
      hasValue(element.group) ? `Group ${element.group}` : null,
    ].filter(Boolean);
    const tagNodes = tags.map((t) => createEl("span", "tag", t));
    if (element["cpk-hex"]) {
      const cpkTag = createEl("span", "tag");
      const dot = createEl("span", "cpk-dot");
      dot.style.backgroundColor = `#${element["cpk-hex"]}`;
      cpkTag.append(dot, document.createTextNode(`CPK #${element["cpk-hex"]}`));
      tagNodes.push(cpkTag);
    }
    detailTagsEl.replaceChildren(...tagNodes);

    // Compare button state
    const inCompare =
      compareSlotA === element.number || compareSlotB === element.number;
    detailCompareBtn.setAttribute("aria-pressed", String(inCompare));
    detailCompareBtn.textContent = inCompare ? "✓ In Compare" : "+ Compare";

    prevBtn.disabled = !elementsByNumber.has(element.number - 1);
    nextBtn.disabled = !elementsByNumber.has(element.number + 1);

    // Element photo + attribution
    detailImageFallbackEl.hidden = true;
    detailImageEl.hidden = false;
    detailImageEl.alt = element.image?.title || `${element.name} sample`;
    detailImageEl.src = element.image?.url || "";
    detailImageCaptionEl.textContent =
      element.image?.title && element.image.title !== "No Image Found"
        ? element.image.title
        : `Reference visual for ${element.name}`;
    renderAttribution(detailImageAttrEl, element.image?.attribution || "");

    // Atomic model (3D / 2D)
    syncModelView(element);

    // Summary
    detailSummaryEl.textContent =
      element.summary || "No summary available for this element.";

    const firstIon =
      Array.isArray(element.ionization_energies) &&
      element.ionization_energies.length > 0
        ? `${element.ionization_energies[0]} kJ/mol`
        : null;
    const livePhase = getPhaseAtTemp(element, currentTempK);

    const groups = [
      {
        title: "Atomic & Classification",
        items: [
          { label: "Atomic number", value: String(element.number), mono: true },
          {
            label: "Atomic mass",
            value: hasValue(element.atomic_mass)
              ? `${element.atomic_mass} u`
              : null,
            mono: true,
          },
          { label: "Category", value: element.category || null },
          {
            label: "Period / Group",
            value:
              hasValue(element.period) && hasValue(element.group)
                ? `${element.period} / ${element.group}`
                : null,
            mono: true,
          },
          {
            label: "Block",
            value: element.block ? `${element.block}-block` : null,
            mono: true,
          },
        ],
      },
      {
        title: "Physical Properties",
        items: [
          { label: "Standard phase", value: element.phase || null },
          {
            label: `Phase @ ${formatTemp(currentTempK, tempUnit, 0)}`,
            value: livePhase,
          },
          { label: "Appearance", value: element.appearance || null },
          { label: "Density", value: formatDensity(element), mono: true },
          {
            label: "Melting point",
            value: formatTemp(element.melt, tempUnit),
            mono: true,
          },
          {
            label: "Boiling point",
            value: formatTemp(element.boil, tempUnit),
            mono: true,
          },
          {
            label: "Molar heat",
            value: formatUnit(element.molar_heat, "J/mol·K"),
            mono: true,
          },
        ],
      },
      {
        title: "Electronic Properties",
        items: [
          {
            label: "Config (semantic)",
            value: element.electron_configuration_semantic || null,
            mono: true,
          },
          {
            label: "Config (full)",
            value: element.electron_configuration || null,
            mono: true,
          },
          {
            label: "Shells",
            value:
              Array.isArray(element.shells) && element.shells.length > 0
                ? element.shells.join(", ")
                : null,
            mono: true,
          },
          {
            label: "Electronegativity",
            value: hasValue(element.electronegativity_pauling)
              ? String(element.electronegativity_pauling)
              : null,
            mono: true,
          },
          {
            label: "Electron affinity",
            value: formatUnit(element.electron_affinity, "kJ/mol"),
            mono: true,
          },
          { label: "1st ionization energy", value: firstIon, mono: true },
        ],
      },
      {
        title: "Discovery",
        items: [
          { label: "Discovered by", value: element.discovered_by || "Unknown" },
          { label: "Named by", value: element.named_by || "Unknown" },
        ],
      },
    ];

    detailPropertiesEl.replaceChildren(
      ...groups.map((group) => {
        const section = createEl("section", "property-group");
        section.appendChild(createEl("h3", "property-group-title", group.title));
        const dl = createEl("dl", "property-list");
        group.items.forEach(({ label, value, mono }) => {
          dl.appendChild(createEl("dt", "", label));
          const isMissing = !hasValue(value);
          const ddClass = [mono ? "mono" : "", isMissing ? "na" : ""]
            .filter(Boolean)
            .join(" ");
          dl.appendChild(createEl("dd", ddClass, isMissing ? "N/A" : value));
        });
        section.appendChild(dl);
        return section;
      })
    );

    renderIonizationChart(element);

    // Links
    if (element.source && element.source.startsWith("https://")) {
      detailSourceEl.href = element.source;
      detailSourceEl.hidden = false;
    } else {
      detailSourceEl.hidden = true;
    }

    if (element.spectral_img && element.spectral_img.startsWith("https://")) {
      detailSpectrumEl.href = element.spectral_img;
      detailSpectrumEl.hidden = false;
    } else {
      detailSpectrumEl.hidden = true;
    }
  }

  // Element coloring by active mode
  function updateCellColors() {
    elements.forEach((element) => {
      const btn = cellButtons.get(element.number);
      if (!btn) return;

      // Clear previous dynamic classes and inline colors
      btn.className = "element";
      if (activeElementNumber === element.number) btn.classList.add("active");
      btn.style.backgroundColor = "";
      btn.style.color = "";

      if (colorMode === "category") {
        btn.classList.add(getCategoryKey(element));
      } else if (colorMode === "phase") {
        const phase = getPhaseAtTemp(element, currentTempK).toLowerCase();
        btn.classList.add(`phase-${phase}`);
      } else if (colorMode === "block") {
        const blk = element.block || "s";
        btn.classList.add(`block-${blk}`);
      } else if (colorMode === "cpk") {
        const hex = element["cpk-hex"];
        if (hex && parseHex(hex)) {
          btn.style.backgroundColor = `#${hex}`;
          btn.style.color = pickContrastInk(hex);
        } else {
          btn.classList.add("unknown_properties");
        }
      } else if (NUMERIC_MODES[colorMode]) {
        const cfg = NUMERIC_MODES[colorMode];
        const raw = cfg.getValue(element);
        if (typeof raw === "number" && !Number.isNaN(raw)) {
          const range = numericRanges[colorMode];
          let t = 0.5;
          if (cfg.log) {
            const minL = Math.log10(Math.max(1e-6, range.min));
            const maxL = Math.log10(Math.max(1e-6, range.max));
            t = (Math.log10(Math.max(1e-6, raw)) - minL) / Math.max(1e-6, maxL - minL);
          } else {
            t = (raw - range.min) / Math.max(1e-6, range.max - range.min);
          }
          const bg = samplePalette(cfg.palette, t);
          btn.style.backgroundColor = bg;
          btn.style.color = pickContrastInk(bg);
        } else {
          btn.classList.add("unknown_properties");
        }
      }
    });
  }

  function buildDynamicLegend() {
    legendEl.replaceChildren();

    if (colorMode === "category") {
      CATEGORIES.forEach((cat) => {
        const btn = createEl("button", "legend-btn");
        btn.type = "button";
        const isActive =
          activeFilter?.type === "category" && activeFilter.value === cat.key;
        btn.setAttribute("aria-pressed", String(isActive));

        const swatch = createEl("span", `legend-swatch ${cat.key}`);
        swatch.setAttribute("aria-hidden", "true");
        btn.append(swatch, createEl("span", "", cat.label));
        btn.addEventListener("click", () => {
          activeFilter = isActive ? null : { type: "category", value: cat.key };
          buildDynamicLegend();
          applyFilters();
        });
        legendEl.appendChild(btn);
      });
      return;
    }

    if (colorMode === "phase") {
      const counts = { Solid: 0, Liquid: 0, Gas: 0, Unknown: 0 };
      elements.forEach((e) => {
        counts[getPhaseAtTemp(e, currentTempK)] += 1;
      });
      PHASES.forEach((p) => {
        const btn = createEl("button", "legend-btn");
        btn.type = "button";
        const isActive =
          activeFilter?.type === "phase" && activeFilter.value === p.key;
        btn.setAttribute("aria-pressed", String(isActive));

        const swatch = createEl("span", `legend-swatch ${p.swatchClass}`);
        swatch.setAttribute("aria-hidden", "true");
        btn.append(
          swatch,
          createEl("span", "", p.label),
          createEl("span", "legend-count", String(counts[p.key]))
        );
        btn.addEventListener("click", () => {
          activeFilter = isActive ? null : { type: "phase", value: p.key };
          buildDynamicLegend();
          applyFilters();
        });
        legendEl.appendChild(btn);
      });
      return;
    }

    if (colorMode === "block") {
      BLOCKS.forEach((b) => {
        const btn = createEl("button", "legend-btn");
        btn.type = "button";
        const isActive =
          activeFilter?.type === "block" && activeFilter.value === b.key;
        btn.setAttribute("aria-pressed", String(isActive));

        const swatch = createEl("span", `legend-swatch ${b.swatchClass}`);
        swatch.setAttribute("aria-hidden", "true");
        btn.append(swatch, createEl("span", "", b.label));
        btn.addEventListener("click", () => {
          activeFilter = isActive ? null : { type: "block", value: b.key };
          buildDynamicLegend();
          applyFilters();
        });
        legendEl.appendChild(btn);
      });
      return;
    }

    if (colorMode === "cpk") {
      const pill = createEl("div", "scale-legend");
      pill.appendChild(
        createEl("span", "", "CPK molecular modeling atom colors")
      );
      const naSwatch = createEl("span", "legend-swatch unknown_properties");
      pill.append(naSwatch, createEl("span", "", "N/A"));
      legendEl.appendChild(pill);
      return;
    }

    if (NUMERIC_MODES[colorMode]) {
      const cfg = NUMERIC_MODES[colorMode];
      const range = numericRanges[colorMode];
      const fmtBound = (v) =>
        cfg.isTemp
          ? formatTemp(v, tempUnit, 0)
          : `${Number(v.toFixed(v < 10 ? 2 : 0))}${cfg.unit ? ` ${cfg.unit}` : ""}`;

      const pill = createEl("div", "scale-legend");
      pill.appendChild(createEl("span", "", cfg.label));
      pill.appendChild(createEl("span", "scale-tick", fmtBound(range.min)));
      const bar = createEl("span", "scale-bar");
      bar.style.background = `linear-gradient(to right, ${cfg.palette.join(", ")})`;
      pill.appendChild(bar);
      pill.appendChild(createEl("span", "scale-tick", fmtBound(range.max)));
      const naSwatch = createEl("span", "legend-swatch unknown_properties");
      pill.append(naSwatch, createEl("span", "", "N/A"));
      legendEl.appendChild(pill);
    }
  }

  function applyFilters() {
    const query = searchQuery.trim().toLowerCase();
    const isFiltering = Boolean(query || activeFilter);
    let matches = 0;

    elements.forEach((element) => {
      const btn = cellButtons.get(element.number);
      if (!btn) return;

      let matchesFacet = true;
      if (activeFilter?.type === "category") {
        matchesFacet = getCategoryKey(element) === activeFilter.value;
      } else if (activeFilter?.type === "phase") {
        matchesFacet = getPhaseAtTemp(element, currentTempK) === activeFilter.value;
      } else if (activeFilter?.type === "block") {
        matchesFacet = element.block === activeFilter.value;
      }

      const matchesSearch =
        !query ||
        element.name.toLowerCase().includes(query) ||
        element.symbol.toLowerCase().includes(query) ||
        String(element.number) === query ||
        String(element.number).startsWith(query);

      const isMatch = matchesFacet && matchesSearch;
      btn.classList.toggle("dimmed", isFiltering && !isMatch);
      if (isMatch) matches += 1;
    });

    clearBtn.hidden = !isFiltering;
    matchStatusEl.textContent = isFiltering
      ? `Showing ${matches} matching ${matches === 1 ? "element" : "elements"}.`
      : "";
  }

  // Layout switcher (18-col vs 32-col)
  function applyLayout() {
    const isWide = layoutMode === "wide";
    tableEl.classList.toggle("wide", isWide);
    layoutStdBtn.setAttribute("aria-pressed", String(!isWide));
    layoutWideBtn.setAttribute("aria-pressed", String(isWide));

    elements.forEach((element) => {
      const btn = cellButtons.get(element.number);
      if (!btn) return;
      btn.style.gridColumnStart = String(isWide ? element.wxpos : element.xpos);
      btn.style.gridRowStart = String(isWide ? element.wypos : element.ypos);
    });

    gridLabels.forEach((labelEl) => {
      labelEl.hidden = isWide;
    });
  }

  // 2D Arrow-key navigation based on active layout coordinates
  function findVerticalNeighbor(element, dir) {
    const cx = layoutMode === "wide" ? element.wxpos : element.xpos;
    const cy = layoutMode === "wide" ? element.wypos : element.ypos;
    let best = null;
    let bestScore = Infinity;

    elements.forEach((cand) => {
      if (cand.number === element.number) return;
      const x = layoutMode === "wide" ? cand.wxpos : cand.xpos;
      const y = layoutMode === "wide" ? cand.wypos : cand.ypos;
      const dy = (y - cy) * dir;
      if (dy <= 0) return;
      const dx = Math.abs(x - cx);
      // Strongly prefer same column, then closest row
      const score = dx * 100 + dy;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    });

    return best;
  }

  function selectElement(atomicNumber, { focus = false, updateHash = true } = {}) {
    const element = elementsByNumber.get(atomicNumber);
    if (!element) return;

    if (activeButton) {
      activeButton.classList.remove("active");
      activeButton.setAttribute("aria-pressed", "false");
    }

    const nextButton = cellButtons.get(atomicNumber);
    if (nextButton) {
      nextButton.classList.add("active");
      nextButton.setAttribute("aria-pressed", "true");
      activeButton = nextButton;
      if (focus) nextButton.focus();
    }

    activeElementNumber = atomicNumber;
    renderInfoCard(element);
    renderDetailsPanel(element);

    if (updateHash) {
      const targetHash = `#${element.symbol}`;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, "", targetHash);
      }
    }
  }

  function resolveHashElement() {
    const raw = window.location.hash.replace(/^#/, "").trim();
    if (!raw) return null;
    const asNum = Number(raw);
    if (Number.isInteger(asNum) && elementsByNumber.has(asNum)) {
      return asNum;
    }
    const bySym = elementsBySymbol.get(raw.toLowerCase());
    return bySym ? bySym.number : null;
  }

  // Temperature readout & updates
  function syncTemperatureUI() {
    const primary = formatTemp(currentTempK, tempUnit, 0);
    tempReadout.textContent = primary;
    const c = Math.round(currentTempK - 273.15);
    const f = Math.round((currentTempK - 273.15) * (9 / 5) + 32);
    const k = Math.round(currentTempK);
    if (tempUnit === "K") tempSecondary.textContent = `(${c} °C / ${f} °F)`;
    else if (tempUnit === "C") tempSecondary.textContent = `(${k} K / ${f} °F)`;
    else tempSecondary.textContent = `(${k} K / ${c} °C)`;

    if (colorMode === "phase") {
      updateCellColors();
      buildDynamicLegend();
      applyFilters();
    } else if (NUMERIC_MODES[colorMode]?.isTemp) {
      buildDynamicLegend();
    }

    const activeEl = elementsByNumber.get(activeElementNumber);
    if (activeEl) {
      renderInfoCard(activeEl);
      renderDetailsPanel(activeEl);
    }
    if (!comparePanel.hidden) renderCompareTable();
  }

  // Compare panel
  function updateCompareBadge() {
    const count = [compareSlotA, compareSlotB].filter(Boolean).length;
    compareCountPill.hidden = count === 0;
    compareCountPill.textContent = String(count);

    const activeEl = elementsByNumber.get(activeElementNumber);
    if (activeEl) {
      const inCompare =
        compareSlotA === activeEl.number || compareSlotB === activeEl.number;
      detailCompareBtn.setAttribute("aria-pressed", String(inCompare));
      detailCompareBtn.textContent = inCompare ? "✓ In Compare" : "+ Compare";
    }
  }

  function populateCompareSelects() {
    const buildOptions = (selectEl, selectedNum) => {
      const placeholder = createEl("option", "", "— Select element —");
      placeholder.value = "";
      const opts = elements.map((el) => {
        const opt = createEl("option", "", `${el.number} — ${el.name} (${el.symbol})`);
        opt.value = String(el.number);
        return opt;
      });
      selectEl.replaceChildren(placeholder, ...opts);
      selectEl.value = selectedNum ? String(selectedNum) : "";
    };
    buildOptions(compareSelectA, compareSlotA);
    buildOptions(compareSelectB, compareSlotB);
  }

  function renderCompareTable() {
    const elA = compareSlotA ? elementsByNumber.get(compareSlotA) : null;
    const elB = compareSlotB ? elementsByNumber.get(compareSlotB) : null;

    if (!elA || !elB) {
      compareBody.replaceChildren(
        createEl("p", "quiz-subtitle", "Select two elements above to compare them side by side.")
      );
      return;
    }

    const rows = [
      { label: "Category", a: elA.category, b: elB.category },
      { label: "Block", a: `${elA.block}-block`, b: `${elB.block}-block`, mono: true },
      { label: "Period / Group", a: `${elA.period} / ${elA.group}`, b: `${elB.period} / ${elB.group}`, mono: true },
      { label: "Atomic mass", a: `${elA.atomic_mass} u`, b: `${elB.atomic_mass} u`, numA: elA.atomic_mass, numB: elB.atomic_mass, mono: true },
      { label: "Standard phase", a: elA.phase, b: elB.phase },
      { label: `Phase @ ${formatTemp(currentTempK, tempUnit, 0)}`, a: getPhaseAtTemp(elA, currentTempK), b: getPhaseAtTemp(elB, currentTempK) },
      { label: "Density", a: formatDensity(elA), b: formatDensity(elB), numA: elA.density, numB: elB.density, mono: true },
      { label: "Melting point", a: formatTemp(elA.melt, tempUnit), b: formatTemp(elB.melt, tempUnit), numA: elA.melt, numB: elB.melt, mono: true },
      { label: "Boiling point", a: formatTemp(elA.boil, tempUnit), b: formatTemp(elB.boil, tempUnit), numA: elA.boil, numB: elB.boil, mono: true },
      { label: "Molar heat", a: formatUnit(elA.molar_heat, "J/mol·K"), b: formatUnit(elB.molar_heat, "J/mol·K"), numA: elA.molar_heat, numB: elB.molar_heat, mono: true },
      { label: "Electronegativity", a: hasValue(elA.electronegativity_pauling) ? String(elA.electronegativity_pauling) : null, b: hasValue(elB.electronegativity_pauling) ? String(elB.electronegativity_pauling) : null, numA: elA.electronegativity_pauling, numB: elB.electronegativity_pauling, mono: true },
      { label: "Electron affinity", a: formatUnit(elA.electron_affinity, "kJ/mol"), b: formatUnit(elB.electron_affinity, "kJ/mol"), numA: elA.electron_affinity, numB: elB.electron_affinity, mono: true },
      { label: "1st ionization", a: elA.ionization_energies?.[0] != null ? `${elA.ionization_energies[0]} kJ/mol` : null, b: elB.ionization_energies?.[0] != null ? `${elB.ionization_energies[0]} kJ/mol` : null, numA: elA.ionization_energies?.[0], numB: elB.ionization_energies?.[0], mono: true },
      { label: "Shells", a: elA.shells.join(", "), b: elB.shells.join(", "), mono: true },
      { label: "Electron config", a: elA.electron_configuration_semantic, b: elB.electron_configuration_semantic, mono: true },
      { label: "Discovered by", a: elA.discovered_by || "Unknown", b: elB.discovered_by || "Unknown" },
    ];

    const wrap = createEl("div", "compare-table-wrap");
    const table = createEl("table", "compare-table");
    const thead = document.createElement("thead");
    const hRow = document.createElement("tr");
    hRow.appendChild(createEl("th", "prop-col", "Property"));

    [elA, elB].forEach((el) => {
      const th = document.createElement("th");
      const card = createEl("div", "compare-head-card");
      const mini = createEl("div", "compare-mini-bohr");
      mini.appendChild(createBohrSvg(el));
      const meta = createEl("div", "");
      meta.append(
        createEl("div", "", `${el.number} · ${el.name}`),
        createEl("div", "series-range", el.symbol)
      );
      card.append(mini, meta);
      th.appendChild(card);
      hRow.appendChild(th);
    });
    thead.appendChild(hRow);

    const tbody = document.createElement("tbody");
    rows.forEach((row) => {
      const tr = document.createElement("tr");
      tr.appendChild(createEl("th", "prop-col", row.label));
      const aHigher =
        typeof row.numA === "number" &&
        typeof row.numB === "number" &&
        row.numA > row.numB;
      const bHigher =
        typeof row.numA === "number" &&
        typeof row.numB === "number" &&
        row.numB > row.numA;

      const tdA = createEl(
        "td",
        [row.mono ? "mono" : "", aHigher ? "higher" : ""].filter(Boolean).join(" "),
        hasValue(row.a) ? row.a : "N/A"
      );
      const tdB = createEl(
        "td",
        [row.mono ? "mono" : "", bHigher ? "higher" : ""].filter(Boolean).join(" "),
        hasValue(row.b) ? row.b : "N/A"
      );
      tr.append(tdA, tdB);
      tbody.appendChild(tr);
    });

    table.append(thead, tbody);
    wrap.appendChild(table);
    compareBody.replaceChildren(wrap);
  }

  function toggleComparePanel(forceOpen) {
    const nextOpen =
      typeof forceOpen === "boolean" ? forceOpen : comparePanel.hidden;
    comparePanel.hidden = !nextOpen;
    openCompareBtn.setAttribute("aria-expanded", String(nextOpen));
    if (nextOpen) {
      populateCompareSelects();
      renderCompareTable();
      comparePanel.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
  }

  // Interactive Quiz Mode
  const quizState = {
    correct: 0,
    total: 0,
    streak: 0,
    currentElement: null,
    answered: false,
  };

  function populateQuizScope() {
    const allOpt = createEl("option", "", "All elements (119)");
    allOpt.value = "all";
    const catOpts = CATEGORIES.map((c) => {
      const opt = createEl("option", "", c.label);
      opt.value = c.key;
      return opt;
    });
    quizScopeSelect.replaceChildren(allOpt, ...catOpts);
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function updateQuizStats() {
    quizScoreEl.textContent = `${quizState.correct} / ${quizState.total}`;
    quizStreakEl.textContent = String(quizState.streak);
  }

  function nextQuizQuestion() {
    const scope = quizScopeSelect.value;
    const mode = quizModeSelect.value;
    const pool =
      scope === "all"
        ? elements
        : elements.filter((e) => getCategoryKey(e) === scope);

    if (pool.length === 0) return;

    const target = pickRandom(pool);
    quizState.currentElement = target;
    quizState.answered = false;
    quizFeedbackEl.textContent = "";
    quizInspectBtn.hidden = true;

    let options = [];
    if (mode === "symbol-to-name") {
      quizPromptBadge.textContent = target.symbol;
      quizPromptText.textContent = `Atomic number ${target.number} — which element is this?`;
      options = [target.name];
      while (options.length < 4) {
        const cand = pickRandom(elements).name;
        if (!options.includes(cand)) options.push(cand);
      }
    } else if (mode === "name-to-symbol") {
      quizPromptBadge.textContent = target.name;
      quizPromptText.textContent = "What is this element's chemical symbol?";
      options = [target.symbol];
      while (options.length < 4) {
        const cand = pickRandom(elements).symbol;
        if (!options.includes(cand)) options.push(cand);
      }
    } else if (mode === "number-to-name") {
      quizPromptBadge.textContent = `#${target.number}`;
      quizPromptText.textContent = "Which element has this atomic number?";
      options = [target.name];
      while (options.length < 4) {
        const cand = pickRandom(elements).name;
        if (!options.includes(cand)) options.push(cand);
      }
    } else {
      const correctLabel = CATEGORY_LABELS.get(getCategoryKey(target));
      quizPromptBadge.textContent = `${target.symbol} · ${target.name}`;
      quizPromptText.textContent = "Which category does this element belong to?";
      options = [correctLabel];
      while (options.length < 4) {
        const cand = pickRandom(CATEGORIES).label;
        if (!options.includes(cand)) options.push(cand);
      }
    }

    const correctAnswer = options[0];
    const shuffled = shuffle(options);

    quizOptionsEl.replaceChildren(
      ...shuffled.map((label) => {
        const btn = createEl("button", "quiz-option", label);
        btn.type = "button";
        btn.addEventListener("click", () => {
          if (quizState.answered) return;
          quizState.answered = true;
          quizState.total += 1;
          const isRight = label === correctAnswer;
          if (isRight) {
            quizState.correct += 1;
            quizState.streak += 1;
            btn.classList.add("correct");
            quizFeedbackEl.textContent = `Correct! ${target.number} ${target.name} (${target.symbol}).`;
          } else {
            quizState.streak = 0;
            btn.classList.add("wrong");
            quizFeedbackEl.textContent = `Not quite — the answer is ${correctAnswer}.`;
            [...quizOptionsEl.children].forEach((b) => {
              if (b.textContent === correctAnswer) b.classList.add("correct");
            });
          }
          [...quizOptionsEl.children].forEach((b) => {
            b.disabled = true;
          });
          quizInspectBtn.hidden = false;
          updateQuizStats();
        });
        return btn;
      })
    );
  }

  // Build table grid
  function buildTable() {
    const fragment = document.createDocumentFragment();

    elements.forEach((element) => {
      const catKey = getCategoryKey(element);
      const cell = createEl("button", `${catKey} element`);
      cell.type = "button";
      cell.id = `el-${element.number}`;
      cell.dataset.number = String(element.number);
      cell.dataset.category = catKey;
      cell.setAttribute("aria-pressed", "false");
      cell.setAttribute(
        "aria-label",
        `${element.number} ${element.name} (${element.symbol}), atomic mass ${formatMass(
          element.atomic_mass
        )}`
      );
      cell.style.gridColumnStart = String(element.xpos);
      cell.style.gridRowStart = String(element.ypos);

      cell.append(
        createEl("span", "atomic-number", String(element.number)),
        createEl("span", "symbol", element.symbol),
        createEl("span", "name", element.name),
        createEl("span", "atomic-mass", formatMass(element.atomic_mass))
      );

      cell.addEventListener("click", () => selectElement(element.number));
      cell.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          selectElement(Math.min(maxNumber, element.number + 1), { focus: true });
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          selectElement(Math.max(minNumber, element.number - 1), { focus: true });
        } else if (event.key === "ArrowDown") {
          const target = findVerticalNeighbor(element, 1);
          if (target) {
            event.preventDefault();
            selectElement(target.number, { focus: true });
          }
        } else if (event.key === "ArrowUp") {
          const target = findVerticalNeighbor(element, -1);
          if (target) {
            event.preventDefault();
            selectElement(target.number, { focus: true });
          }
        }
      });

      cellButtons.set(element.number, cell);
      fragment.appendChild(cell);
    });

    const period8Note = createEl("div", "period-note", "Period 8 (predicted)");
    period8Note.style.gridColumn = "2 / span 4";
    period8Note.style.gridRow = "8";

    const lanthLabel = createEl("div", "series-label");
    lanthLabel.style.gridColumn = "1 / span 3";
    lanthLabel.style.gridRow = "9";
    lanthLabel.append(
      createEl("span", "", "Lanthanides"),
      createEl("span", "series-range", "58–71")
    );

    const actLabel = createEl("div", "series-label");
    actLabel.style.gridColumn = "1 / span 3";
    actLabel.style.gridRow = "10";
    actLabel.append(
      createEl("span", "", "Actinides"),
      createEl("span", "series-range", "90–103")
    );

    gridLabels = [period8Note, lanthLabel, actLabel];
    fragment.append(period8Note, lanthLabel, actLabel, infoCard);
    tableEl.appendChild(fragment);
  }

  // Event wiring
  function bindEvents() {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      applyFilters();
    });

    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return;
        const firstMatch = elements.find(
          (el) =>
            el.name.toLowerCase().includes(q) ||
            el.symbol.toLowerCase().includes(q) ||
            String(el.number) === q ||
            String(el.number).startsWith(q)
        );
        if (firstMatch) selectElement(firstMatch.number);
      } else if (e.key === "Escape" && searchQuery) {
        searchQuery = "";
        searchInput.value = "";
        applyFilters();
      }
    });

    clearBtn.addEventListener("click", () => {
      searchQuery = "";
      searchInput.value = "";
      activeFilter = null;
      buildDynamicLegend();
      applyFilters();
      searchInput.focus();
    });

    colorModeSelect.addEventListener("change", (e) => {
      colorMode = e.target.value;
      activeFilter = null;
      updateCellColors();
      buildDynamicLegend();
      applyFilters();
    });

    layoutStdBtn.addEventListener("click", () => {
      layoutMode = "standard";
      applyLayout();
    });

    layoutWideBtn.addEventListener("click", () => {
      layoutMode = "wide";
      applyLayout();
    });

    unitBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        tempUnit = btn.dataset.unit;
        unitBtns.forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.unit === tempUnit))
        );
        syncTemperatureUI();
      });
    });

    tempSlider.addEventListener("input", (e) => {
      currentTempK = Number(e.target.value);
      if (colorMode !== "phase") {
        colorMode = "phase";
        colorModeSelect.value = "phase";
      }
      syncTemperatureUI();
    });

    tempResetBtn.addEventListener("click", () => {
      currentTempK = 298;
      tempSlider.value = "298";
      syncTemperatureUI();
    });

    modelView3dBtn.addEventListener("click", () => {
      modelViewMode = "3d";
      const el = elementsByNumber.get(activeElementNumber);
      if (el) syncModelView(el);
    });

    modelView2dBtn.addEventListener("click", () => {
      modelViewMode = "2d";
      const el = elementsByNumber.get(activeElementNumber);
      if (el) syncModelView(el);
    });

    ieScaleLinearBtn.addEventListener("click", () => {
      ieScaleMode = "linear";
      const el = elementsByNumber.get(activeElementNumber);
      if (el) renderIonizationChart(el);
    });

    ieScaleLogBtn.addEventListener("click", () => {
      ieScaleMode = "log";
      const el = elementsByNumber.get(activeElementNumber);
      if (el) renderIonizationChart(el);
    });

    detailImageEl.addEventListener("error", () => {
      detailImageEl.hidden = true;
      detailImageFallbackEl.hidden = false;
    });

    detailModelEl.addEventListener("error", () => {
      const el = elementsByNumber.get(activeElementNumber);
      detailModelEl.hidden = true;
      if (el && Array.isArray(el.shells) && el.shells.length > 0) {
        detailBohrSvgHost.hidden = false;
        detailModelFallbackEl.hidden = true;
        detailModelCaptionEl.textContent =
          "3D model failed to load — showing 2D shells";
      } else {
        detailModelFallbackEl.hidden = false;
      }
    });

    prevBtn.addEventListener("click", () => {
      if (activeElementNumber !== null) {
        selectElement(Math.max(minNumber, activeElementNumber - 1));
      }
    });

    nextBtn.addEventListener("click", () => {
      if (activeElementNumber !== null) {
        selectElement(Math.min(maxNumber, activeElementNumber + 1));
      }
    });

    // Compare panel events
    openCompareBtn.addEventListener("click", () => toggleComparePanel());
    compareCloseBtn.addEventListener("click", () => toggleComparePanel(false));

    compareSwapBtn.addEventListener("click", () => {
      [compareSlotA, compareSlotB] = [compareSlotB, compareSlotA];
      compareSelectA.value = compareSlotA ? String(compareSlotA) : "";
      compareSelectB.value = compareSlotB ? String(compareSlotB) : "";
      updateCompareBadge();
      renderCompareTable();
    });

    compareClearBtn.addEventListener("click", () => {
      compareSlotA = null;
      compareSlotB = null;
      compareSelectA.value = "";
      compareSelectB.value = "";
      updateCompareBadge();
      renderCompareTable();
    });

    compareSelectA.addEventListener("change", (e) => {
      compareSlotA = e.target.value ? Number(e.target.value) : null;
      updateCompareBadge();
      renderCompareTable();
    });

    compareSelectB.addEventListener("change", (e) => {
      compareSlotB = e.target.value ? Number(e.target.value) : null;
      updateCompareBadge();
      renderCompareTable();
    });

    detailCompareBtn.addEventListener("click", () => {
      const n = activeElementNumber;
      if (!n) return;
      if (compareSlotA === n) compareSlotA = null;
      else if (compareSlotB === n) compareSlotB = null;
      else if (!compareSlotA) compareSlotA = n;
      else if (!compareSlotB) compareSlotB = n;
      else compareSlotB = n;

      populateCompareSelects();
      updateCompareBadge();
      if (compareSlotA && compareSlotB) toggleComparePanel(true);
      else if (!comparePanel.hidden) renderCompareTable();
    });

    // Quiz events
    openQuizBtn.addEventListener("click", () => {
      if (activeFilter?.type === "category") {
        quizScopeSelect.value = activeFilter.value;
      }
      nextQuizQuestion();
      quizDialog.showModal();
    });

    quizCloseBtn.addEventListener("click", () => quizDialog.close());
    quizDialog.addEventListener("click", (e) => {
      if (e.target === quizDialog) quizDialog.close();
    });

    quizModeSelect.addEventListener("change", nextQuizQuestion);
    quizScopeSelect.addEventListener("change", nextQuizQuestion);
    quizNextBtn.addEventListener("click", nextQuizQuestion);
    quizResetStatsBtn.addEventListener("click", () => {
      quizState.correct = 0;
      quizState.total = 0;
      quizState.streak = 0;
      updateQuizStats();
    });
    quizInspectBtn.addEventListener("click", () => {
      if (quizState.currentElement) {
        selectElement(quizState.currentElement.number);
        quizDialog.close();
        document
          .getElementById("element-details")
          .scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    // Deep-link hash navigation
    window.addEventListener("hashchange", () => {
      const num = resolveHashElement();
      if (num !== null && num !== activeElementNumber) {
        selectElement(num, { updateHash: false });
      }
    });
  }

  // Initialize app
  initTheme();
  buildTable();
  buildDynamicLegend();
  populateCompareSelects();
  populateQuizScope();
  updateCompareBadge();
  bindEvents();

  const initialNum = resolveHashElement() ?? (elementsByNumber.has(1) ? 1 : elements[0]?.number);
  if (initialNum !== undefined) {
    selectElement(initialNum, { updateHash: false });
  }
  syncTemperatureUI();
})();
