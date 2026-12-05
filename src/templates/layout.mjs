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
  const homeHref = `${assetBase}index.html`;
  const hasAnalytics = Boolean(gaMeasurementId);

  const navRight =
    navMode === "explore" && totalRecipes !== null
      ? `<span class="site-nav__badge tabular-nums">${totalRecipes} ${totalRecipes === 1 ? "recipe" : "recipes"}</span>`
      : `<a class="site-nav__link" href="${homeHref}">${icons.arrowLeft}<span>All Recipes</span></a>`;

  const scriptTag = scriptPath
    ? `\n    <script type="module" src="${assetBase}${scriptPath}"></script>`
    : "";

  const seoBlock = seoHtml ? `\n${seoHtml}` : "";
  const bodyAttrs = hasAnalytics
    ? ` data-ga-id="${escapeHtml(gaMeasurementId)}"`
    : "";

  const footerActions = hasAnalytics
    ? `<div class="site-footer__actions">
          <button type="button" class="site-footer__btn" data-consent-open>Privacy</button>
          <a href="${homeHref}">All Recipes</a>
        </div>`
    : `<a href="${homeHref}">All Recipes</a>`;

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
    </footer>${consentBanner}${scriptTag}
  </body>
</html>
`;
}
