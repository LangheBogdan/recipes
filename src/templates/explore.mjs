import { icons } from "./icons.mjs";
import { escapeHtml, formatMinutes, renderLayout } from "./layout.mjs";
import {
  buildExploreJsonLd,
  renderSeoHead,
  toAbsoluteUrl,
} from "./seo.mjs";
import { getSiteConfig } from "../site-config.mjs";

function renderRecipeCard(recipe, index, variantGroupCounts) {
  const href = `./recipes/${encodeURIComponent(recipe.slug)}.html`;
  const imgSrc = `./images/${encodeURIComponent(recipe.imagePath)}`;
  const timeText = formatMinutes(recipe.totalMinutes);
  const groupCount = recipe.variantGroup
    ? variantGroupCounts.get(recipe.variantGroup) ?? 0
    : 0;

  const imgAttrs =
    index === 0
      ? 'fetchpriority="high"'
      : index >= 3
        ? 'loading="lazy"'
        : "";

  const metaItems = [];
  if (timeText) {
    metaItems.push(
      `<span class="recipe-card__meta-item">${icons.clock}<span>${escapeHtml(timeText)}</span></span>`,
    );
  }
  if (recipe.servings) {
    metaItems.push(
      `<span class="recipe-card__meta-item">${icons.servings}<span>${escapeHtml(recipe.servings)}</span></span>`,
    );
  }
  if (recipe.calories !== null && recipe.calories !== undefined) {
    metaItems.push(
      `<span class="recipe-card__meta-item">${escapeHtml(recipe.calories)} kcal/100g</span>`,
    );
  }

  const variantBadge =
    groupCount > 1
      ? `<span class="recipe-card__variant-badge tabular-nums">${icons.layers}<span>${groupCount} variations</span></span>`
      : "";

  const tagsHtml =
    recipe.tags.length > 0
      ? `<div class="recipe-card__tags">${recipe.tags
          .map((t) => `<span class="tag-pill">${escapeHtml(t.name)}</span>`)
          .join("")}</div>`
      : "";

  return `        <article class="recipe-card" data-recipe-card data-slug="${escapeHtml(recipe.slug)}">
          <div>
            <div class="recipe-card__media">
              <img
                class="recipe-card__img"
                src="${imgSrc}"
                alt="${escapeHtml(recipe.imageAlt)}"
                width="${recipe.imageWidth}"
                height="${recipe.imageHeight}"
                ${imgAttrs}
              />
              <span class="recipe-card__badge">${escapeHtml(recipe.category)}</span>
              ${variantBadge}
            </div>
            <div class="recipe-card__body">
              <header>
                <h2 class="recipe-card__title">${escapeHtml(recipe.title)}</h2>
                <p class="recipe-card__summary">${escapeHtml(recipe.summary)}</p>
              </header>
              ${tagsHtml}
              ${
                metaItems.length > 0
                  ? `<div class="recipe-card__meta tabular-nums">${metaItems.join("")}</div>`
                  : ""
              }
            </div>
          </div>
          <footer class="recipe-card__footer">
            <a
              class="recipe-card__link"
              href="${href}"
              data-recipe-link
              data-recipe-slug="${escapeHtml(recipe.slug)}"
              data-recipe-title="${escapeHtml(recipe.title)}"
              data-recipe-category="${escapeHtml(recipe.category)}"
            >
              <span>View Recipe</span>
              ${icons.arrowRight}
            </a>
          </footer>
        </article>`;
}

export function renderExplorePage({
  recipes,
  categories,
  tags,
  searchIndexJson,
  siteConfig = getSiteConfig(),
}) {
  const safeEmbeddedJson = searchIndexJson.replace(/</g, "\\u003c");
  const totalCount = recipes.length;
  const countLabel = `${totalCount} ${totalCount === 1 ? "recipe" : "recipes"}`;

  const categoryOptions = categories
    .map(
      (cat) =>
        `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`,
    )
    .join("");

  const tagChips = tags
    .map(
      (tag) =>
        `<button class="chip" type="button" data-tag-chip="${escapeHtml(tag.slug)}" aria-pressed="false">${escapeHtml(tag.name)}</button>`,
    )
    .join("\n          ");

  const variantGroupCounts = new Map();
  for (const recipe of recipes) {
    if (recipe.variantGroup) {
      variantGroupCounts.set(
        recipe.variantGroup,
        (variantGroupCounts.get(recipe.variantGroup) ?? 0) + 1,
      );
    }
  }

  const cardsHtml = recipes
    .map((recipe, index) => renderRecipeCard(recipe, index, variantGroupCounts))
    .join("\n");

  const bodyHtml = `    <main class="page-main page-main--explore">
      <section class="explore-intro">
        <span class="explore-intro__eyebrow">Personal Cookbook</span>
        <h1 class="explore-intro__title">Explore Recipes</h1>
        <p class="explore-intro__subtitle">
          Search across titles, ingredients, and tags to find what to cook next.
        </p>
      </section>

      <section class="search-panel" aria-label="Recipe search">
        <div class="search-field">
          <span class="search-field__icon">${icons.search}</span>
          <label class="sr-only" for="recipe-search">Search recipes</label>
          <input
            id="recipe-search"
            class="search-field__input"
            type="search"
            placeholder="Search recipes by title, ingredient, or tag…"
            autocomplete="off"
            data-search-input
          />
          <button
            class="search-field__clear"
            type="button"
            aria-label="Clear search"
            data-search-clear
            hidden
          >
            ${icons.close}
          </button>
          <kbd class="search-field__kbd" aria-hidden="true">/</kbd>
        </div>

        <label class="sr-only" for="category-filter">Filter by category</label>
        <select
          id="category-filter"
          class="control-select"
          data-category-select
        >
          <option value="">All Categories</option>
          ${categoryOptions}
        </select>
      </section>

      <section class="chip-row" aria-label="Tag filters">
        <button class="chip" type="button" data-tag-chip="" aria-pressed="true">
          All Recipes
        </button>
        ${tagChips}
      </section>

      <section class="results-toolbar" aria-label="Recipe list controls">
        <p class="results-toolbar__count tabular-nums" aria-live="polite" data-results-count>
          ${escapeHtml(countLabel)}
        </p>
        <div class="results-toolbar__controls">
          <button
            class="btn-ghost"
            type="button"
            data-reset-filters
            data-toolbar-reset
            hidden
          >
            Reset Filters
          </button>
          <label class="sr-only" for="sort-recipes">Sort recipes</label>
          <select
            id="sort-recipes"
            class="control-select control-select--compact"
            data-sort-select
          >
            <option value="relevance" disabled>Relevance</option>
            <option value="newest" selected>Newest</option>
            <option value="title-asc">Title A–Z</option>
            <option value="quickest">Quickest</option>
          </select>
        </div>
      </section>

      <section class="recipe-grid" aria-label="Recipe results" data-recipe-grid>
${cardsHtml}
      </section>

      <section class="empty-state" data-empty-state hidden>
        <h2 class="empty-state__title">No matching recipes</h2>
        <p class="empty-state__text" data-empty-query>
          No recipes matched the selected filters.
        </p>
        <button class="btn-primary" type="button" data-reset-filters>
          Clear search &amp; filters
        </button>
      </section>

      <script id="recipe-index-data" type="application/json">${safeEmbeddedJson}</script>
    </main>`;

  const pageTitle = "Recipes by LBL — Explore";
  const pageDescription =
    "Personal collection of tested culinary recipes with instant search and filtering.";
  const leadRecipe = recipes[0] ?? null;
  const seoHtml = renderSeoHead({
    title: pageTitle,
    description: pageDescription,
    canonicalUrl: toAbsoluteUrl(siteConfig.siteUrl, ""),
    ogType: "website",
    imageUrl: leadRecipe
      ? toAbsoluteUrl(
          siteConfig.siteUrl,
          `images/${encodeURIComponent(leadRecipe.imagePath)}`,
        )
      : null,
    imageAlt: leadRecipe?.imageAlt ?? null,
    imageWidth: leadRecipe?.imageWidth ?? null,
    imageHeight: leadRecipe?.imageHeight ?? null,
    siteName: siteConfig.siteName,
    jsonLd: buildExploreJsonLd({
      recipes,
      siteUrl: siteConfig.siteUrl,
      siteName: siteConfig.siteName,
    }),
    googleSiteVerification: siteConfig.googleSiteVerification,
  });

  return renderLayout({
    title: pageTitle,
    description: pageDescription,
    assetBase: "./",
    bodyHtml,
    scriptPath: "client/explore.js",
    navMode: "explore",
    totalRecipes: totalCount,
    seoHtml,
    gaMeasurementId: siteConfig.gaMeasurementId,
  });
}
