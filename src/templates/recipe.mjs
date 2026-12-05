import { icons } from "./icons.mjs";
import { escapeHtml, formatMinutes, renderLayout } from "./layout.mjs";
import {
  buildRecipeJsonLd,
  renderSeoHead,
  toAbsoluteUrl,
} from "./seo.mjs";
import { getSiteConfig } from "../site-config.mjs";

function renderQuickSpecs(recipe) {
  const items = [];
  const prep = formatMinutes(recipe.prepMinutes);
  const cook = formatMinutes(recipe.cookMinutes);
  const total = formatMinutes(recipe.totalMinutes);

  if (prep) items.push({ label: "Prep Time", value: prep });
  if (cook && recipe.cookMinutes > 0) {
    items.push({ label: "Cook Time", value: cook });
  } else if (total && !prep) {
    items.push({ label: "Total Time", value: total });
  }
  if (recipe.servings) items.push({ label: "Servings", value: recipe.servings });

  if (items.length === 0) return "";

  return `        <div class="quick-specs tabular-nums">
${items
  .map(
    (item) => `          <div class="quick-specs__item">
            <span class="quick-specs__value">${escapeHtml(item.value)}</span>
            <span class="quick-specs__label">${escapeHtml(item.label)}</span>
          </div>`,
  )
  .join("\n")}
        </div>`;
}

function renderSpecRows(recipe) {
  const rows = [];
  const prep = formatMinutes(recipe.prepMinutes);
  const cook = formatMinutes(recipe.cookMinutes);
  const total = formatMinutes(recipe.totalMinutes);

  if (prep) rows.push(["Prep Time", prep]);
  if (cook) rows.push(["Cook Time", cook]);
  if (total) rows.push(["Total Time", total]);
  if (recipe.servings) rows.push(["Servings", recipe.servings]);
  if (recipe.category) rows.push(["Category", recipe.category]);
  if (recipe.cuisine) rows.push(["Cuisine", recipe.cuisine]);
  if (recipe.calories !== null && recipe.calories !== undefined) {
    rows.push(["Calories", `${recipe.calories} kcal`]);
  }

  return rows
    .map(
      ([term, val]) => `            <div class="specs-list__row">
              <dt class="specs-list__term">${escapeHtml(term)}</dt>
              <dd class="specs-list__value tabular-nums">${escapeHtml(val)}</dd>
            </div>`,
    )
    .join("\n");
}

function renderRelatedSection(relatedRecipes) {
  if (!relatedRecipes || relatedRecipes.length === 0) return "";

  const cards = relatedRecipes
    .map((rel) => {
      const href = `./${encodeURIComponent(rel.slug)}.html`;
      const imgSrc = `../images/${encodeURIComponent(rel.imagePath)}`;
      const timeText = formatMinutes(rel.totalMinutes);
      const metaParts = [rel.category, timeText].filter(Boolean);

      return `          <a class="related-card" href="${href}">
            <div class="related-card__media">
              <img
                class="recipe-card__img"
                src="${imgSrc}"
                alt="${escapeHtml(rel.imageAlt)}"
                width="${rel.imageWidth}"
                height="${rel.imageHeight}"
                loading="lazy"
              />
            </div>
            <div class="related-card__body">
              <h3 class="related-card__title">${escapeHtml(rel.title)}</h3>
              <p class="related-card__meta tabular-nums">${escapeHtml(metaParts.join(" · "))}</p>
            </div>
          </a>`;
    })
    .join("\n");

  return `      <section class="related-section" aria-label="More recipes">
        <div class="related-section__header">
          <h2 class="panel__title--lg">More Recipes</h2>
          <a href="../index.html">View All</a>
        </div>
        <div class="related-grid">
${cards}
        </div>
      </section>`;
}

export function renderRecipePage({
  recipe,
  relatedRecipes = [],
  siteConfig = getSiteConfig(),
}) {
  const heroSrc = `../images/${encodeURIComponent(recipe.imagePath)}`;

  const kickerTags =
    recipe.tags.length > 0
      ? recipe.tags
          .map(
            (t) =>
              `<span class="recipe-hero__tag-accent">&middot; ${escapeHtml(t.name)}</span>`,
          )
          .join(" ")
      : "";

  const ingredientsHtml = recipe.ingredients
    .map(
      (item, index) => `            <li class="ingredient-item">
              <label class="ingredient-item__label" for="ing-${index + 1}">
                <input
                  id="ing-${index + 1}"
                  class="ingredient-item__checkbox"
                  type="checkbox"
                  data-ingredient-check
                />
                <span class="ingredient-item__text tabular-nums">${escapeHtml(item)}</span>
              </label>
            </li>`,
    )
    .join("\n");

  const stepsHtml = recipe.steps
    .map((step, index) => {
      const titleHtml = step.title
        ? `<span class="step-item__title">${escapeHtml(step.title)}</span>`
        : "";
      return `            <li class="step-item">
              <button
                class="step-item__btn"
                type="button"
                aria-pressed="false"
                data-step-item
              >
                <span class="step-item__num tabular-nums">${index + 1}</span>
                <span class="step-item__body">
                  ${titleHtml}
                  <span class="step-item__instruction">${escapeHtml(step.instruction)}</span>
                </span>
              </button>
            </li>`;
    })
    .join("\n");

  const bodyHtml = `    <main class="page-main page-main--recipe">
      <article
        class="recipe-hero"
        data-recipe-article
        data-recipe-slug="${escapeHtml(recipe.slug)}"
        data-recipe-title="${escapeHtml(recipe.title)}"
        data-recipe-category="${escapeHtml(recipe.category)}"
      >
        <div class="recipe-hero__frame">
          <img
            class="recipe-hero__img"
            src="${heroSrc}"
            alt="${escapeHtml(recipe.imageAlt)}"
            width="${recipe.imageWidth}"
            height="${recipe.imageHeight}"
            fetchpriority="high"
          />
        </div>

        <div class="recipe-hero__head">
          <div>
            <div class="recipe-hero__kicker">
              <span>${escapeHtml(recipe.category)}</span>
              ${kickerTags}
            </div>
            <h1 class="recipe-hero__title">${escapeHtml(recipe.title)}</h1>
          </div>

          <div class="recipe-hero__actions">
            <button
              class="btn-icon"
              type="button"
              aria-label="Copy recipe link"
              title="Copy recipe link"
              data-share-btn
            >
              ${icons.share}
            </button>
            <button
              class="btn-icon"
              type="button"
              aria-label="Print recipe"
              title="Print recipe"
              data-print-btn
            >
              ${icons.print}
            </button>
          </div>
        </div>

${renderQuickSpecs(recipe)}

        <div class="recipe-layout">
          <aside class="recipe-sidebar">
            <section class="panel" aria-labelledby="specs-heading">
              <h2 id="specs-heading" class="panel__title">Recipe Specifications</h2>
              <dl class="specs-list">
${renderSpecRows(recipe)}
              </dl>
            </section>

            <section class="panel" aria-labelledby="ingredients-heading">
              <h2 id="ingredients-heading" class="panel__title">Ingredients</h2>
              <ul class="ingredient-list">
${ingredientsHtml}
              </ul>
            </section>
          </aside>

          <div class="recipe-content">
            <section class="panel panel--padded" aria-labelledby="description-heading">
              <h2 id="description-heading" class="panel__title--lg">About This Dish</h2>
              <p class="recipe-description">${escapeHtml(recipe.description)}</p>
            </section>

            <section class="panel panel--padded" aria-labelledby="steps-heading">
              <h2 id="steps-heading" class="panel__title--lg">Step-by-Step Instructions</h2>
              <ol class="step-list">
${stepsHtml}
              </ol>
            </section>
          </div>
        </div>
      </article>

${renderRelatedSection(relatedRecipes)}

      <div class="toast-region" role="region" aria-label="Notifications">
        <div
          id="recipe-toast"
          class="toast"
          popover="manual"
          data-toast
        >
          <span data-toast-message>Link copied</span>
          <button
            class="toast__close"
            type="button"
            popovertarget="recipe-toast"
            popovertargetaction="hide"
            aria-label="Dismiss notification"
            data-toast-close
          >
            ${icons.close}
          </button>
        </div>
      </div>
      <div class="sr-only" aria-live="polite" data-live-status></div>
    </main>`;

  const pageTitle = `${recipe.title} — Recipes by LBL`;
  const canonicalUrl = toAbsoluteUrl(
    siteConfig.siteUrl,
    `recipes/${encodeURIComponent(recipe.slug)}.html`,
  );
  const seoHtml = renderSeoHead({
    title: pageTitle,
    description: recipe.summary,
    canonicalUrl,
    ogType: "article",
    imageUrl: toAbsoluteUrl(
      siteConfig.siteUrl,
      `images/${encodeURIComponent(recipe.imagePath)}`,
    ),
    imageAlt: recipe.imageAlt,
    imageWidth: recipe.imageWidth,
    imageHeight: recipe.imageHeight,
    siteName: siteConfig.siteName,
    jsonLd: buildRecipeJsonLd({
      recipe,
      siteUrl: siteConfig.siteUrl,
      siteName: siteConfig.siteName,
    }),
    googleSiteVerification: siteConfig.googleSiteVerification,
  });

  return renderLayout({
    title: pageTitle,
    description: recipe.summary,
    assetBase: "../",
    bodyHtml,
    scriptPath: "client/recipe.js",
    navMode: "recipe",
    seoHtml,
    gaMeasurementId: siteConfig.gaMeasurementId,
  });
}
