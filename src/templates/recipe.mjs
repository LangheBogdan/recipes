import { icons } from "./icons.mjs";
import { escapeHtml, formatMinutes, renderLayout } from "./layout.mjs";
import {
  buildRecipeJsonLd,
  renderSeoHead,
  toAbsoluteUrl,
} from "./seo.mjs";
import { getSiteConfig } from "../site-config.mjs";

function safeExternalUrl(rawUrl) {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return {
      href: parsed.href,
      host: parsed.hostname.replace(/^www\./i, ""),
    };
  } catch {
    return null;
  }
}

function renderVariantSwitcher(recipe, variants) {
  if (!variants || variants.length < 2) return "";

  const groupTitle = recipe.variantGroupTitle || "Recipe Variations";
  const pills = variants
    .map((variant) => {
      const isCurrent = variant.slug === recipe.slug;
      const label = variant.variantLabel || variant.title;
      const href = `./${encodeURIComponent(variant.slug)}.html`;
      if (isCurrent) {
        return `          <a
            class="variant-pill"
            href="${href}"
            aria-current="page"
            data-variant-link
            data-variant-target="${escapeHtml(variant.slug)}"
          >${escapeHtml(label)}</a>`;
      }
      return `          <a
            class="variant-pill"
            href="${href}"
            data-variant-link
            data-variant-target="${escapeHtml(variant.slug)}"
          >${escapeHtml(label)}</a>`;
    })
    .join("\n");

  return `        <nav
          class="variant-switcher"
          aria-label="Recipe variations"
          data-variant-switcher
          data-variant-group="${escapeHtml(recipe.variantGroup || "")}"
        >
          <div class="variant-switcher__header">
            <span class="variant-switcher__label">${icons.layers}<span>${escapeHtml(groupTitle)}</span></span>
            <span class="variant-switcher__count tabular-nums">${variants.length} variations</span>
          </div>
          <div class="variant-switcher__pills">
${pills}
          </div>
        </nav>`;
}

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
  if (recipe.difficulty) {
    items.push({ label: "Difficulty", value: recipe.difficulty });
  }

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

  if (prep) rows.push({ term: "Prep Time", value: escapeHtml(prep) });
  if (cook) rows.push({ term: "Cook Time", value: escapeHtml(cook) });
  if (total) rows.push({ term: "Total Time", value: escapeHtml(total) });
  if (recipe.servings) {
    rows.push({ term: "Servings", value: escapeHtml(recipe.servings) });
  }
  if (recipe.difficulty) {
    rows.push({ term: "Difficulty", value: escapeHtml(recipe.difficulty) });
  }
  if (recipe.category) {
    rows.push({ term: "Category", value: escapeHtml(recipe.category) });
  }
  if (recipe.cuisine) {
    rows.push({ term: "Cuisine", value: escapeHtml(recipe.cuisine) });
  }
  if (recipe.calories !== null && recipe.calories !== undefined) {
    rows.push({
      term: "Calories",
      value: `${escapeHtml(recipe.calories)} kcal / 100g`,
    });
  }

  const safeSource = safeExternalUrl(recipe.sourceUrl);
  if (safeSource) {
    rows.push({
      term: "Source",
      value: `<a class="specs-list__link" href="${escapeHtml(safeSource.href)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(safeSource.host)}</span>${icons.externalLink}</a>`,
    });
  }

  return rows
    .map(
      ({ term, value }) => `            <div class="specs-list__row">
              <dt class="specs-list__term">${escapeHtml(term)}</dt>
              <dd class="specs-list__value tabular-nums">${value}</dd>
            </div>`,
    )
    .join("\n");
}

function renderNotesSection(notes) {
  if (!notes) return "";
  const lines = String(notes)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return "";

  const itemsHtml = lines
    .map((line) => {
      const isWarning = line.startsWith("! ");
      const text = isWarning ? line.slice(2).trim() : line;
      if (isWarning) {
        return `                <li class="notes-item notes-item--warning">
                  <span class="notes-item__icon">${icons.alert}</span>
                  <span>${escapeHtml(text)}</span>
                </li>`;
      }
      return `                <li class="notes-item">
                  <span>${escapeHtml(text)}</span>
                </li>`;
    })
    .join("\n");

  return `            <section class="panel panel--padded" aria-labelledby="notes-heading">
              <h2 id="notes-heading" class="panel__title--lg">Chef&rsquo;s Notes &amp; Tips</h2>
              <ul class="notes-list">
${itemsHtml}
              </ul>
            </section>`;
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
          <a href="../">View All</a>
        </div>
        <div class="related-grid">
${cards}
        </div>
      </section>`;
}

export function renderRecipePage({
  recipe,
  variants = [],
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

  const ingredientItems =
    Array.isArray(recipe.ingredientItems) && recipe.ingredientItems.length > 0
      ? recipe.ingredientItems
      : (recipe.ingredients ?? []).map((text) => ({ text, grams: null }));

  const hasGrams = ingredientItems.some(
    (item) => typeof item.grams === "string" && item.grams.trim().length > 0,
  );

  const unitToggleHtml = hasGrams
    ? `<div class="unit-toggle" role="group" aria-label="Ingredient measurement units">
                  <button
                    type="button"
                    class="unit-toggle__btn"
                    data-unit-toggle="original"
                    aria-pressed="true"
                  >Original</button>
                  <button
                    type="button"
                    class="unit-toggle__btn"
                    data-unit-toggle="grams"
                    aria-pressed="false"
                  >Grams (g)</button>
                </div>`
    : "";

  const ingredientsHtml = ingredientItems
    .map((item, index) => {
      const gramsText =
        typeof item.grams === "string" && item.grams.trim().length > 0
          ? item.grams
          : item.text;
      return `            <li class="ingredient-item">
              <label class="ingredient-item__label" for="ing-${index + 1}">
                <input
                  id="ing-${index + 1}"
                  class="ingredient-item__checkbox"
                  type="checkbox"
                  data-ingredient-check
                />
                <span
                  class="ingredient-item__text tabular-nums"
                  data-ingredient-text
                  data-unit-original="${escapeHtml(item.text)}"
                  data-unit-grams="${escapeHtml(gramsText)}"
                >${escapeHtml(item.text)}</span>
              </label>
            </li>`;
    })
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

  const notesHtml = renderNotesSection(recipe.notes);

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

${renderVariantSwitcher(recipe, variants)}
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
              <div class="panel__header">
                <h2 id="ingredients-heading" class="panel__title">Ingredients</h2>
                <button
                  type="button"
                  class="btn-inline"
                  data-open-conversions="ingredients"
                >${icons.scale}<span>Guide</span></button>
              </div>
              ${unitToggleHtml ? `<div class="ingredients-controls">${unitToggleHtml}</div>` : ""}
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
${notesHtml ? `\n${notesHtml}` : ""}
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
