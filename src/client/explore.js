import {
  filterAndSortRecipes,
  parseExploreParams,
  buildExploreSearch,
} from "./search-core.mjs";

async function loadIndex() {
  const embedded = document.getElementById("recipe-index-data");
  if (embedded?.textContent) {
    try {
      return JSON.parse(embedded.textContent);
    } catch {
      // Fall back to fetching JSON
    }
  }
  const response = await fetch("./search-index.json");
  if (!response.ok) {
    throw new Error(`Failed to load search index (${response.status})`);
  }
  return response.json();
}

function isEditableElement(el) {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

async function initExplore() {
  const grid = document.querySelector("[data-recipe-grid]");
  const searchInput = document.querySelector("[data-search-input]");
  const clearBtn = document.querySelector("[data-search-clear]");
  const categorySelect = document.querySelector("[data-category-select]");
  const sortSelect = document.querySelector("[data-sort-select]");
  const relevanceOption = sortSelect?.querySelector('option[value="relevance"]');
  const tagChips = [...document.querySelectorAll("[data-tag-chip]")];
  const resetButtons = [...document.querySelectorAll("[data-reset-filters]")];
  const resultsCount = document.querySelector("[data-results-count]");
  const emptyState = document.querySelector("[data-empty-state]");
  const emptyQueryText = document.querySelector("[data-empty-query]");

  if (!grid || !searchInput) return;

  const cardsBySlug = new Map();
  for (const card of grid.querySelectorAll("[data-recipe-card]")) {
    const slug = card.getAttribute("data-slug");
    if (slug) cardsBySlug.set(slug, card);
  }

  const recipes = await loadIndex();
  const state = parseExploreParams(window.location.search);

  function syncControls() {
    if (searchInput.value !== state.query) {
      searchInput.value = state.query;
    }
    if (clearBtn) {
      clearBtn.hidden = state.query.length === 0;
    }
    if (categorySelect) {
      categorySelect.value = state.category;
    }

    const hasQuery = state.query.trim().length > 0;
    if (relevanceOption) {
      relevanceOption.disabled = !hasQuery;
    }
    if (sortSelect) {
      sortSelect.value =
        !hasQuery && state.sort === "relevance" ? "newest" : state.sort;
    }

    for (const chip of tagChips) {
      const chipTag = chip.getAttribute("data-tag-chip") ?? "";
      const active = chipTag === state.tag;
      chip.setAttribute("aria-pressed", active ? "true" : "false");
    }

    const hasActiveFilter =
      hasQuery ||
      state.category !== "" ||
      state.tag !== "" ||
      (state.sort !== "newest" && state.sort !== "relevance");

    for (const btn of resetButtons) {
      if (btn.hasAttribute("data-toolbar-reset")) {
        btn.hidden = !hasActiveFilter;
      }
    }
  }

  function render() {
    syncControls();

    const filtered = filterAndSortRecipes(recipes, state);
    const visibleSlugs = new Set(filtered.map((r) => r.slug));

    for (const recipe of filtered) {
      const card = cardsBySlug.get(recipe.slug);
      if (card) {
        card.hidden = false;
        grid.append(card);
      }
    }
    for (const [slug, card] of cardsBySlug.entries()) {
      if (!visibleSlugs.has(slug)) {
        card.hidden = true;
      }
    }

    const total = recipes.length;
    const shown = filtered.length;
    if (resultsCount) {
      const noun = total === 1 ? "recipe" : "recipes";
      resultsCount.textContent =
        shown === total
          ? `${total} ${noun}`
          : `Showing ${shown} of ${total} ${noun}`;
    }

    if (emptyState) {
      emptyState.hidden = shown > 0;
      if (emptyQueryText && shown === 0) {
        const parts = [];
        if (state.query.trim()) parts.push(`"${state.query.trim()}"`);
        if (state.category) parts.push(`category ${state.category}`);
        if (state.tag) {
          const activeChip = tagChips.find(
            (c) => c.getAttribute("data-tag-chip") === state.tag,
          );
          parts.push(`tag ${activeChip?.textContent?.trim() || state.tag}`);
        }
        emptyQueryText.textContent =
          parts.length > 0
            ? `No recipes matched ${parts.join(" · ")}.`
            : "No recipes matched the selected filters.";
      }
    }

    const nextSearch = buildExploreSearch(state);
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    window.history.replaceState(null, "", nextUrl);
  }

  searchInput.addEventListener("input", () => {
    const nextQuery = searchInput.value;
    const hadQuery = state.query.trim().length > 0;
    const hasQuery = nextQuery.trim().length > 0;

    state.query = nextQuery;
    if (hasQuery && !hadQuery && !state.explicitSort) {
      state.sort = "relevance";
    } else if (!hasQuery && state.sort === "relevance") {
      state.sort = "newest";
    }
    render();
  });

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state.query) {
        state.query = "";
        if (state.sort === "relevance") state.sort = "newest";
        render();
      } else {
        searchInput.blur();
      }
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      state.query = "";
      if (state.sort === "relevance") state.sort = "newest";
      render();
      searchInput.focus();
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener("change", () => {
      state.category = categorySelect.value;
      render();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      state.sort = sortSelect.value;
      state.explicitSort = state.sort !== "relevance";
      render();
    });
  }

  for (const chip of tagChips) {
    chip.addEventListener("click", () => {
      const chipTag = chip.getAttribute("data-tag-chip") ?? "";
      state.tag = chipTag && state.tag === chipTag ? "" : chipTag;
      render();
    });
  }

  for (const btn of resetButtons) {
    btn.addEventListener("click", () => {
      state.query = "";
      state.category = "";
      state.tag = "";
      state.sort = "newest";
      state.explicitSort = false;
      render();
      searchInput.focus();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !isEditableElement(document.activeElement)
    ) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });

  render();
}

initExplore();
