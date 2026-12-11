import { icons } from "./icons.mjs";
import { formatMinutes as formatMinutesI18n, getMessages } from "../i18n/index.mjs";

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatMinutes(minutes, lang = "en") {
  return formatMinutesI18n(minutes, lang);
}

export function renderConversionDialog(msg) {
  const c = msg.conversions;
  return `    <dialog
      id="conversion-dialog"
      class="conversion-dialog"
      closedby="any"
      aria-labelledby="conversion-dialog-title"
    >
      <div class="conversion-dialog__header">
        <div>
          <p class="conversion-dialog__eyebrow">${escapeHtml(c.eyebrow)}</p>
          <h1 id="conversion-dialog-title" class="conversion-dialog__title">
            ${escapeHtml(c.title)}
          </h1>
        </div>
        <form method="dialog">
          <button
            class="btn-icon"
            type="submit"
            aria-label="${escapeHtml(c.closeAria)}"
          >
            ${icons.close}
          </button>
        </form>
      </div>

      <div class="conversion-dialog__body">
        <section class="conv-calc" aria-labelledby="conv-calc-heading">
          <h2 id="conv-calc-heading" class="conv-section__title">${escapeHtml(c.quickConverter)}</h2>
          <div class="conv-calc__grid">
            <label class="conv-field" for="conv-amount">
              <span class="conv-field__label">${escapeHtml(c.amount)}</span>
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
              <span class="conv-field__label">${escapeHtml(c.unit)}</span>
              <select
                id="conv-unit"
                name="conv_unit"
                class="control-select control-select--compact"
                data-conv-unit
              ></select>
            </label>
            <label class="conv-field conv-field--wide" for="conv-ingredient">
              <span class="conv-field__label">${escapeHtml(c.ingredient)}</span>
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
            <span class="conv-calc__note" data-conv-rounded>${escapeHtml(c.exactWeight)}</span>
          </div>
        </section>

        <section class="conv-section" aria-labelledby="conv-chart-heading">
          <div class="conv-section__head">
            <h2 id="conv-chart-heading" class="conv-section__title">${escapeHtml(c.commonIngredients)}</h2>
            <label class="sr-only" for="conv-filter">${escapeHtml(c.filterLabel)}</label>
            <input
              id="conv-filter"
              type="search"
              class="conv-filter__input"
              placeholder="${escapeHtml(c.filterPlaceholder)}"
              autocomplete="off"
              data-conv-filter
            />
          </div>
          <div class="conv-groups" data-conv-tables></div>
        </section>

        <section class="conv-section" aria-labelledby="conv-volume-heading">
          <h2 id="conv-volume-heading" class="conv-section__title">${escapeHtml(c.volumeRatios)}</h2>
          <div class="conv-table-wrap">
            <table class="conv-table tabular-nums">
              <thead>
                <tr>
                  <th scope="col">${escapeHtml(c.colMeasure)}</th>
                  <th scope="col">${escapeHtml(c.colTablespoons)}</th>
                  <th scope="col">${escapeHtml(c.colTeaspoons)}</th>
                  <th scope="col">${escapeHtml(c.colMetric)}</th>
                </tr>
              </thead>
              <tbody data-conv-volume-body></tbody>
            </table>
          </div>
        </section>

        <section class="conv-section" aria-labelledby="conv-tips-heading">
          <h2 id="conv-tips-heading" class="conv-section__title">${escapeHtml(c.kitchenTips)}</h2>
          <ul class="conv-tips" data-conv-tips></ul>
        </section>
      </div>
    </dialog>`;
}

export function renderLayout({
  title,
  description,
  assetBase,
  homeHref = assetBase,
  exploreHref = homeHref,
  lang = "en",
  alternateLangHref = null,
  pageType = "explore",
  bodyHtml,
  scriptPath,
  navMode = "explore",
  totalRecipes = null,
  seoHtml = "",
  gaMeasurementId = "",
}) {
  const msg = getMessages(lang);
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const hasAnalytics = Boolean(gaMeasurementId);
  const targetLang = lang === "ro" ? "en" : "ro";

  const langSwitcherHtml = alternateLangHref
    ? `<a
            class="site-nav__lang"
            href="${escapeHtml(alternateLangHref)}"
            hreflang="${targetLang}"
            aria-label="${escapeHtml(msg.nav.switchLangAria)}"
            data-lang-switch
            data-from-lang="${escapeHtml(lang)}"
            data-to-lang="${targetLang}"
            data-page-type="${escapeHtml(pageType)}"
          >${escapeHtml(msg.nav.switchLangCode)}</a>
          `
    : "";

  const navRight =
    navMode === "explore" && totalRecipes !== null
      ? `${langSwitcherHtml}<button type="button" class="site-nav__btn" data-open-conversions="header">${icons.scale}<span>${escapeHtml(msg.nav.conversions)}</span></button>
          <span class="site-nav__badge tabular-nums">${escapeHtml(msg.nav.recipeCount(totalRecipes))}</span>`
      : `${langSwitcherHtml}<button type="button" class="site-nav__btn" data-open-conversions="header">${icons.scale}<span>${escapeHtml(msg.nav.conversions)}</span></button>
          <a class="site-nav__link" href="${escapeHtml(exploreHref)}">${icons.arrowLeft}<span class="site-nav__link-full">${escapeHtml(msg.nav.allRecipes)}</span><span class="site-nav__link-short">${escapeHtml(msg.nav.allRecipesShort)}</span></a>`;

  const scriptTag = scriptPath
    ? `\n    <script type="module" src="${assetBase}${scriptPath}"></script>`
    : "";

  const seoBlock = seoHtml ? `\n${seoHtml}` : "";
  const bodyAttrs = hasAnalytics
    ? ` data-ga-id="${escapeHtml(gaMeasurementId)}"`
    : "";

  const privacyButton = hasAnalytics
    ? `\n          <button type="button" class="site-footer__btn" data-consent-open>${escapeHtml(msg.nav.privacy)}</button>`
    : "";

  const footerActions = `<div class="site-footer__actions">
          <button type="button" class="site-footer__btn" data-open-conversions="footer">${escapeHtml(msg.nav.conversions)}</button>${privacyButton}
          <a href="${escapeHtml(exploreHref)}">${escapeHtml(msg.nav.allRecipes)}</a>
        </div>`;

  const consentBanner = hasAnalytics
    ? `\n    <aside
      class="consent-banner"
      role="region"
      aria-label="${escapeHtml(msg.consent.ariaLabel)}"
      data-consent-banner
      hidden
    >
      <div class="consent-banner__inner">
        <p class="consent-banner__text">
          ${escapeHtml(msg.consent.text)}
        </p>
        <div class="consent-banner__actions">
          <button type="button" class="btn-ghost" data-consent-decline>${escapeHtml(msg.consent.decline)}</button>
          <button type="button" class="btn-primary" data-consent-accept>${escapeHtml(msg.consent.accept)}</button>
        </div>
      </div>
    </aside>`
    : "";

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${safeDesc}" />${seoBlock}
    <link rel="icon" type="image/svg+xml" href="${assetBase}favicon.svg" />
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
        <a class="site-brand" href="${escapeHtml(homeHref)}">
          <span class="site-brand__mark">${icons.lblLogo}</span>
          <span class="sr-only">${escapeHtml(msg.brandName)}</span>
        </a>
        <nav class="site-nav" aria-label="${escapeHtml(msg.nav.mainLabel)}">
          ${navRight}
        </nav>
      </div>
    </header>
${bodyHtml}
    <footer class="site-footer">
      <div class="site-footer__inner">
        <p>&copy; 2026 ${escapeHtml(msg.brandName)}</p>
        ${footerActions}
      </div>
    </footer>
${renderConversionDialog(msg)}${consentBanner}${scriptTag}
  </body>
</html>
`;
}
