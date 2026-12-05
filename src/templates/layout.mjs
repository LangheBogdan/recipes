import { icons } from "./icons.mjs";

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined) return null;
  if (minutes === 0) return "0 min";
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} hr` : `${hrs} hr ${mins} min`;
}

function renderConversionDialog() {
  return `    <dialog
      id="conversion-dialog"
      class="conversion-dialog"
      closedby="any"
      aria-labelledby="conversion-dialog-title"
    >
      <div class="conversion-dialog__header">
        <div>
          <p class="conversion-dialog__eyebrow">Kitchen Reference</p>
          <h1 id="conversion-dialog-title" class="conversion-dialog__title">
            Measurement Conversion Guide
          </h1>
        </div>
        <form method="dialog">
          <button
            class="btn-icon"
            type="submit"
            aria-label="Close conversion guide"
          >
            ${icons.close}
          </button>
        </form>
      </div>

      <div class="conversion-dialog__body">
        <section class="conv-calc" aria-labelledby="conv-calc-heading">
          <h2 id="conv-calc-heading" class="conv-section__title">Quick Converter</h2>
          <div class="conv-calc__grid">
            <label class="conv-field" for="conv-amount">
              <span class="conv-field__label">Amount</span>
              <input
                id="conv-amount"
                name="conv_amount"
                type="number"
                class="conv-field__input tabular-nums"
                value="1"
                min="0.05"
                step="0.25"
                inputmode="decimal"
                data-conv-amount
              />
            </label>
            <label class="conv-field" for="conv-unit">
              <span class="conv-field__label">Unit</span>
              <select
                id="conv-unit"
                name="conv_unit"
                class="control-select control-select--compact"
                data-conv-unit
              ></select>
            </label>
            <label class="conv-field conv-field--wide" for="conv-ingredient">
              <span class="conv-field__label">Ingredient</span>
              <select
                id="conv-ingredient"
                name="conv_ingredient"
                class="control-select control-select--compact"
                data-conv-ingredient
              ></select>
            </label>
          </div>
          <div class="conv-calc__output" aria-live="polite">
            <span class="conv-calc__value tabular-nums" data-conv-result>125 g</span>
            <span class="conv-calc__note" data-conv-rounded>Exact kitchen weight</span>
          </div>
        </section>

        <section class="conv-section" aria-labelledby="conv-chart-heading">
          <div class="conv-section__head">
            <h2 id="conv-chart-heading" class="conv-section__title">Common Ingredients (per 1 cup)</h2>
            <label class="sr-only" for="conv-filter">Filter ingredients</label>
            <input
              id="conv-filter"
              type="search"
              class="conv-filter__input"
              placeholder="Filter ingredients…"
              autocomplete="off"
              data-conv-filter
            />
          </div>
          <div class="conv-groups" data-conv-tables></div>
        </section>

        <section class="conv-section" aria-labelledby="conv-volume-heading">
          <h2 id="conv-volume-heading" class="conv-section__title">Volume Ratios</h2>
          <div class="conv-table-wrap">
            <table class="conv-table tabular-nums">
              <thead>
                <tr>
                  <th scope="col">Measure</th>
                  <th scope="col">Tablespoons</th>
                  <th scope="col">Teaspoons</th>
                  <th scope="col">Metric</th>
                </tr>
              </thead>
              <tbody data-conv-volume-body></tbody>
            </table>
          </div>
        </section>

        <section class="conv-section" aria-labelledby="conv-tips-heading">
          <h2 id="conv-tips-heading" class="conv-section__title">Kitchen Tips</h2>
          <ul class="conv-tips" data-conv-tips></ul>
        </section>
      </div>
    </dialog>`;
}

export function renderLayout({
  title,
  description,
  assetBase,
  bodyHtml,
  scriptPath,
  navMode = "explore",
  totalRecipes = null,
  seoHtml = "",
  gaMeasurementId = "",
}) {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const homeHref = assetBase;
  const hasAnalytics = Boolean(gaMeasurementId);

  const navRight =
    navMode === "explore" && totalRecipes !== null
      ? `<button type="button" class="site-nav__btn" data-open-conversions="header">${icons.scale}<span>Conversions</span></button>
          <span class="site-nav__badge tabular-nums">${totalRecipes} ${totalRecipes === 1 ? "recipe" : "recipes"}</span>`
      : `<button type="button" class="site-nav__btn" data-open-conversions="header">${icons.scale}<span>Conversions</span></button>
          <a class="site-nav__link" href="${homeHref}">${icons.arrowLeft}<span>All Recipes</span></a>`;

  const scriptTag = scriptPath
    ? `\n    <script type="module" src="${assetBase}${scriptPath}"></script>`
    : "";

  const seoBlock = seoHtml ? `\n${seoHtml}` : "";
  const bodyAttrs = hasAnalytics
    ? ` data-ga-id="${escapeHtml(gaMeasurementId)}"`
    : "";

  const privacyButton = hasAnalytics
    ? `\n          <button type="button" class="site-footer__btn" data-consent-open>Privacy</button>`
    : "";

  const footerActions = `<div class="site-footer__actions">
          <button type="button" class="site-footer__btn" data-open-conversions="footer">Conversions</button>${privacyButton}
          <a href="${homeHref}">All Recipes</a>
        </div>`;

  const consentBanner = hasAnalytics
    ? `\n    <aside
      class="consent-banner"
      role="region"
      aria-label="Analytics preferences"
      data-consent-banner
      hidden
    >
      <div class="consent-banner__inner">
        <p class="consent-banner__text">
          We use Google Analytics to see which recipes are visited and searched. No ads or cross-site tracking.
        </p>
        <div class="consent-banner__actions">
          <button type="button" class="btn-ghost" data-consent-decline>Decline</button>
          <button type="button" class="btn-primary" data-consent-accept>Accept</button>
        </div>
      </div>
    </aside>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${safeDesc}" />${seoBlock}
    <link
      rel="icon"
      type="image/svg+xml"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237D2B00' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 12h13a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z'/%3E%3Cpath d='M16 12h5'/%3E%3C/svg%3E"
    />
    <link rel="stylesheet" href="${assetBase}styles/reset.css" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Fraunces:ital,opsz,wght@0,9..144,500..700;1,9..144,500..700&display=swap"
    />
    <link rel="stylesheet" href="${assetBase}styles/styles.css" />
    <title>${safeTitle}</title>
  </head>
  <body${bodyAttrs}>
    <header class="site-header">
      <div class="site-header__inner">
        <a class="site-brand" href="${homeHref}">
          <span class="site-brand__mark">${icons.lblLogo}</span>
          <span class="site-brand__icon">${icons.skillet}</span>
          <span class="site-brand__name">Recipes by LBL</span>
        </a>
        <nav class="site-nav" aria-label="Main navigation">
          ${navRight}
        </nav>
      </div>
    </header>
${bodyHtml}
    <footer class="site-footer">
      <div class="site-footer__inner">
        <p>&copy; 2026 Recipes by LBL</p>
        ${footerActions}
      </div>
    </footer>
${renderConversionDialog()}${consentBanner}${scriptTag}
  </body>
</html>
`;
}
