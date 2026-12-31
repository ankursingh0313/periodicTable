(() => {
  "use strict";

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

  const CATEGORY_LABELS = new Map(CATEGORIES.map((c) => [c.key, c.label]));
  const VALID_CATEGORY_KEYS = new Set(CATEGORIES.map((c) => c.key));

  const elements = Array.isArray(DbData?.elements) ? DbData.elements : [];
  const elementsByNumber = new Map(elements.map((el) => [el.number, el]));

  const minNumber = elements.length
    ? Math.min(...elements.map((el) => el.number))
    : 1;
  const maxNumber = elements.length
    ? Math.max(...elements.map((el) => el.number))
    : 119;

  let activeButton = null;
  let activeElementNumber = null;
  let activeCategoryFilter = null;
  let searchQuery = "";

  const cellButtons = new Map();

  // DOM references
  const tableEl = document.getElementById("periodic-table");
  const legendEl = document.getElementById("category-legend");
  const searchInput = document.getElementById("element-search");
  const clearBtn = document.getElementById("clear-filters");
  const matchStatusEl = document.getElementById("match-status");

  const detailBadgeEl = document.getElementById("detail-badge");
  const detailNameEl = document.getElementById("detail-name");
  const detailTagsEl = document.getElementById("detail-tags");
  const detailImageEl = document.getElementById("detail-image");
  const detailImageFallbackEl = document.getElementById(
    "detail-image-fallback"
  );
  const detailImageCaptionEl = document.getElementById("detail-image-caption");
  const detailModelEl = document.getElementById("detail-model");
  const detailModelFallbackEl = document.getElementById(
    "detail-model-fallback"
  );
  const detailSummaryEl = document.getElementById("detail-summary");
  const detailPropertiesEl = document.getElementById("detail-properties");
  const detailSourceEl = document.getElementById("detail-source");
  const prevBtn = document.getElementById("prev-element");
  const nextBtn = document.getElementById("next-element");

  // Formatting helpers
  function hasValue(value) {
    return value !== null && value !== undefined && value !== "";
  }

  function formatMass(mass, maxDecimals = 4) {
    if (!hasValue(mass) || typeof mass !== "number") return "N/A";
    return Number(mass.toFixed(maxDecimals)).toString();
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

  function getCategoryKey(element) {
    const first = Array.isArray(element.props) ? element.props[0] : null;
    return VALID_CATEGORY_KEYS.has(first) ? first : "unknown_properties";
  }

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Build in-grid quick-inspect card (columns 3–12, rows 1–3)
  const infoCard = createEl("aside", "info-card");
  infoCard.setAttribute("aria-label", "Selected element summary");
  const cardLeft = createEl("div", "card-left");
  const cardMiddle = createEl("div", "card-middle");
  const cardRight = createEl("div", "card-right");
  infoCard.append(cardLeft, cardMiddle, cardRight);

  function renderInfoCard(element) {
    const catKey = getCategoryKey(element);

    // Left badge
    cardLeft.className = `card-left ${catKey}`;
    cardLeft.replaceChildren(
      createEl("div", "card-number", String(element.number)),
      createEl("div", "card-symbol", element.symbol),
      createEl("div", "card-name", element.name),
      createEl("div", "card-mass", `${formatMass(element.atomic_mass)} u`)
    );

    // Middle stats & summary
    const statsGrid = createEl("div", "card-stats");
    const firstIon =
      Array.isArray(element.ionization_energies) &&
      element.ionization_energies.length > 0
        ? `${element.ionization_energies[0]} kJ/mol`
        : "N/A";

    const quickStats = [
      ["Category", CATEGORY_LABELS.get(catKey) || element.category || "N/A"],
      ["Phase", element.phase || "N/A"],
      ["Density", formatDensity(element) || "N/A"],
      [
        "Melt / Boil",
        `${hasValue(element.melt) ? `${element.melt} K` : "N/A"} / ${
          hasValue(element.boil) ? `${element.boil} K` : "N/A"
        }`,
      ],
      [
        "Electron Config",
        element.electron_configuration_semantic || "N/A",
      ],
      ["1st Ionization", firstIon],
      [
        "Electronegativity",
        hasValue(element.electronegativity_pauling)
          ? String(element.electronegativity_pauling)
          : "N/A",
      ],
      [
        "Discovered",
        element.discovered_by || "Unknown",
      ],
    ];

    quickStats.forEach(([label, value]) => {
      const stat = createEl("div", "card-stat");
      stat.append(
        createEl("span", "card-stat-label", label),
        createEl("span", "card-stat-value", value)
      );
      statsGrid.appendChild(stat);
    });

    const summary = createEl("p", "card-summary", element.summary || "");
    cardMiddle.replaceChildren(statsGrid, summary);

    // Right 3D Bohr model
    cardRight.replaceChildren();
    if (element.bohr_model_3d) {
      const bohrModel = document.createElement("model-viewer");
      bohrModel.className = "card-bohr-model";
      bohrModel.setAttribute("src", element.bohr_model_3d);
      bohrModel.setAttribute("alt", `3D Bohr model of ${element.name}`);
      bohrModel.setAttribute("auto-rotate", "");
      bohrModel.setAttribute("camera-controls", "");
      bohrModel.setAttribute("camera-orbit", "0deg 55deg 1.5m");
      bohrModel.setAttribute("field-of-view", "24deg");
      bohrModel.addEventListener("error", () => {
        cardRight.replaceChildren(
          createEl("div", "card-model-fallback", "3D model unavailable")
        );
      });
      cardRight.appendChild(bohrModel);
    } else {
      cardRight.appendChild(
        createEl("div", "card-model-fallback", "3D model unavailable")
      );
    }
  }

  function renderDetailsPanel(element) {
    const catKey = getCategoryKey(element);

    // Header badge & title
    detailBadgeEl.className = `detail-badge ${catKey}`;
    detailBadgeEl.replaceChildren(
      createEl("span", "detail-badge-number", String(element.number)),
      createEl("span", "detail-badge-symbol", element.symbol)
    );
    detailNameEl.textContent = element.name;

    // Tags
    const tags = [
      element.category,
      element.phase,
      element.block ? `${element.block}-block` : null,
      hasValue(element.period) ? `Period ${element.period}` : null,
      hasValue(element.group) ? `Group ${element.group}` : null,
    ].filter(Boolean);
    detailTagsEl.replaceChildren(...tags.map((t) => createEl("span", "tag", t)));

    // Prev / Next state
    prevBtn.disabled = !elementsByNumber.has(element.number - 1);
    nextBtn.disabled = !elementsByNumber.has(element.number + 1);

    // Element image with error fallback
    const imageUrl = element.image?.url || "";
    detailImageFallbackEl.hidden = true;
    detailImageEl.hidden = false;
    detailImageEl.alt = element.image?.title || `${element.name} sample`;
    detailImageEl.src = imageUrl;
    detailImageCaptionEl.textContent =
      element.image?.title && element.image.title !== "No Image Found"
        ? element.image.title
        : `Reference visual for ${element.name}`;

    // 3D Bohr model with fallback
    if (element.bohr_model_3d) {
      detailModelEl.hidden = false;
      detailModelFallbackEl.hidden = true;
      detailModelEl.setAttribute("src", element.bohr_model_3d);
      detailModelEl.setAttribute("alt", `Interactive 3D Bohr model of ${element.name}`);
    } else {
      detailModelEl.hidden = true;
      detailModelEl.removeAttribute("src");
      detailModelFallbackEl.hidden = false;
    }

    // Summary
    detailSummaryEl.textContent =
      element.summary || "No summary available for this element.";

    // Property groups
    const firstIon =
      Array.isArray(element.ionization_energies) &&
      element.ionization_energies.length > 0
        ? `${element.ionization_energies[0]} kJ/mol`
        : null;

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
          { label: "Appearance", value: element.appearance || null },
          { label: "Density", value: formatDensity(element), mono: true },
          {
            label: "Melting point",
            value: formatUnit(element.melt, "K"),
            mono: true,
          },
          {
            label: "Boiling point",
            value: formatUnit(element.boil, "K"),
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
          {
            label: "1st ionization energy",
            value: firstIon,
            mono: true,
          },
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

    const groupNodes = groups.map((group) => {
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
    });
    detailPropertiesEl.replaceChildren(...groupNodes);

    // Safe external link
    if (element.source && element.source.startsWith("https://")) {
      detailSourceEl.href = element.source;
      detailSourceEl.hidden = false;
    } else {
      detailSourceEl.hidden = true;
    }
  }

  function selectElement(atomicNumber, { focus = false } = {}) {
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
  }

  function applyFilters() {
    const query = searchQuery.trim().toLowerCase();
    const isFiltering = Boolean(query || activeCategoryFilter);
    let matches = 0;

    elements.forEach((element) => {
      const btn = cellButtons.get(element.number);
      if (!btn) return;

      const catKey = getCategoryKey(element);
      const matchesCategory =
        !activeCategoryFilter || catKey === activeCategoryFilter;
      const matchesSearch =
        !query ||
        element.name.toLowerCase().includes(query) ||
        element.symbol.toLowerCase().includes(query) ||
        String(element.number) === query ||
        String(element.number).startsWith(query);

      const isMatch = matchesCategory && matchesSearch;
      btn.classList.toggle("dimmed", isFiltering && !isMatch);
      if (isMatch) matches += 1;
    });

    clearBtn.hidden = !isFiltering;
    if (!isFiltering) {
      matchStatusEl.textContent = "";
    } else {
      const label = matches === 1 ? "element" : "elements";
      matchStatusEl.textContent = `Showing ${matches} matching ${label}.`;
    }
  }

  // Build category legend / filter chips
  function buildLegend() {
    const legendButtons = new Map();

    CATEGORIES.forEach((cat) => {
      const btn = createEl("button", "legend-btn");
      btn.type = "button";
      btn.setAttribute("aria-pressed", "false");
      btn.dataset.category = cat.key;

      const swatch = createEl("span", `legend-swatch ${cat.key}`);
      swatch.setAttribute("aria-hidden", "true");

      btn.append(swatch, createEl("span", "", cat.label));
      btn.addEventListener("click", () => {
        const next = activeCategoryFilter === cat.key ? null : cat.key;
        activeCategoryFilter = next;
        legendButtons.forEach((b, key) => {
          b.setAttribute("aria-pressed", String(key === next));
        });
        applyFilters();
      });

      legendButtons.set(cat.key, btn);
      legendEl.appendChild(btn);
    });

    clearBtn.addEventListener("click", () => {
      searchQuery = "";
      searchInput.value = "";
      activeCategoryFilter = null;
      legendButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
      applyFilters();
      searchInput.focus();
    });
  }

  // Build the periodic table grid from single source of truth (DbData.elements)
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
          selectElement(Math.min(maxNumber, element.number + 1), {
            focus: true,
          });
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          selectElement(Math.max(minNumber, element.number - 1), {
            focus: true,
          });
        }
      });

      cellButtons.set(element.number, cell);
      fragment.appendChild(cell);
    });

    // Subtle labels for Period 8 and f-block series
    const period8Note = createEl(
      "div",
      "period-note",
      "Period 8 (predicted)"
    );
    period8Note.style.gridColumn = "2 / span 4";
    period8Note.style.gridRow = "8";
    fragment.appendChild(period8Note);

    const lanthLabel = createEl("div", "series-label");
    lanthLabel.style.gridColumn = "1 / span 3";
    lanthLabel.style.gridRow = "9";
    lanthLabel.append(
      createEl("span", "", "Lanthanides"),
      createEl("span", "series-range", "58–71")
    );
    fragment.appendChild(lanthLabel);

    const actLabel = createEl("div", "series-label");
    actLabel.style.gridColumn = "1 / span 3";
    actLabel.style.gridRow = "10";
    actLabel.append(
      createEl("span", "", "Actinides"),
      createEl("span", "series-range", "90–103")
    );
    fragment.appendChild(actLabel);

    fragment.appendChild(infoCard);
    tableEl.appendChild(fragment);
  }

  // Error listeners for media fallbacks
  detailImageEl.addEventListener("error", () => {
    detailImageEl.hidden = true;
    detailImageFallbackEl.hidden = false;
  });

  detailModelEl.addEventListener("error", () => {
    detailModelEl.hidden = true;
    detailModelFallbackEl.hidden = false;
  });

  // Search events
  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value;
    applyFilters();
  });

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return;
      const firstMatch = elements.find((el) => {
        const matchesCat =
          !activeCategoryFilter || getCategoryKey(el) === activeCategoryFilter;
        const matchesQ =
          el.name.toLowerCase().includes(q) ||
          el.symbol.toLowerCase().includes(q) ||
          String(el.number) === q ||
          String(el.number).startsWith(q);
        return matchesCat && matchesQ;
      });
      if (firstMatch) selectElement(firstMatch.number);
    } else if (event.key === "Escape" && searchQuery) {
      searchQuery = "";
      searchInput.value = "";
      applyFilters();
    }
  });

  // Prev / Next navigation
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

  // Initialize
  buildLegend();
  buildTable();
  if (elementsByNumber.has(1)) {
    selectElement(1);
  } else if (elements.length > 0) {
    selectElement(elements[0].number);
  }
})();
