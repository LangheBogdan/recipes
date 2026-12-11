import { icons } from "./icons.mjs";
import { escapeHtml, renderConversionDialog } from "./layout.mjs";
import {
  buildExploreJsonLd,
  renderSeoHead,
  toAbsoluteUrl,
} from "./seo.mjs";
import { getSiteConfig } from "../site-config.mjs";
import { getMessages } from "../i18n/index.mjs";

function resolveRecipeHref(recipes, canonicalSlug, recipeLinkBase) {
  const match =
    recipes.find(
      (r) => r.canonicalSlug === canonicalSlug || r.slug === canonicalSlug,
    ) ?? recipes[0];
  if (!match) return recipeLinkBase;
  return `${recipeLinkBase}${encodeURIComponent(match.slug)}.html`;
}

export function renderHomePage({
  recipes,
  searchIndexJson,
  siteConfig = getSiteConfig(),
  lang = "en",
  assetBase = "./",
  exploreHref = "./explore.html",
  alternateLangHref = null,
  pagePath = "",
  recipeBasePath = "recipes/",
  recipeLinkBase = "./recipes/",
  alternates = null,
}) {
  const msg = getMessages(lang);
  const h = msg.home;
  const safeEmbeddedJson = searchIndexJson.replace(/</g, "\\u003c");
  const targetLang = lang === "ro" ? "en" : "ro";
  const hasAnalytics = Boolean(siteConfig.gaMeasurementId);
  const bodyAttrs = hasAnalytics
    ? ` data-ga-id="${escapeHtml(siteConfig.gaMeasurementId)}"`
    : "";

  const pancakesHref = resolveRecipeHref(recipes, "pancakes", recipeLinkBase);
  const entrecoteHref = resolveRecipeHref(
    recipes,
    "beef-entrecote-cast-iron",
    recipeLinkBase,
  );
  const gogosiHref = resolveRecipeHref(
    recipes,
    "fluffy-romanian-doughnuts-gogosi",
    recipeLinkBase,
  );

  const pageTitle = msg.homePageTitle;
  const pageDescription = msg.homePageDescription;
  const seoHtml = renderSeoHead({
    title: pageTitle,
    description: pageDescription,
    canonicalUrl: toAbsoluteUrl(siteConfig.siteUrl, pagePath),
    ogType: "website",
    imageUrl: toAbsoluteUrl(
      siteConfig.siteUrl,
      "layers/s1-scene-3840.webp",
    ),
    imageAlt: msg.brandName,
    imageWidth: 3840,
    imageHeight: 2160,
    siteName: siteConfig.siteName,
    lang,
    alternates,
    jsonLd: buildExploreJsonLd({
      recipes,
      siteUrl: siteConfig.siteUrl,
      siteName: siteConfig.siteName,
      lang,
      pagePath,
      recipeBasePath,
    }),
    googleSiteVerification: siteConfig.googleSiteVerification,
  });

  const langSwitchHtml = alternateLangHref
    ? `<a
          class="corner-nav__lang"
          href="${escapeHtml(alternateLangHref)}"
          hreflang="${targetLang}"
          aria-label="${escapeHtml(msg.nav.switchLangAria)}"
          data-lang-switch
          data-from-lang="${escapeHtml(lang)}"
          data-to-lang="${targetLang}"
          data-page-type="home"
        >${escapeHtml(msg.nav.switchLangCode)}</a>`
    : "";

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

  const layerBase = `${assetBase}layers/`;

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="description" content="${escapeHtml(pageDescription)}" />
${seoHtml}
    <link rel="icon" type="image/svg+xml" href="${assetBase}favicon.svg" />
    <link rel="stylesheet" href="${assetBase}styles/reset.css" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Fraunces:ital,opsz,wght@0,9..144,500..700;1,9..144,500..700&display=swap"
    />
    <link rel="stylesheet" href="${assetBase}styles/styles.css" />
    <link rel="stylesheet" href="${assetBase}styles/home.css" />
    <title>${escapeHtml(pageTitle)}</title>
  </head>
  <body class="home-body" data-recipe-link-base="${escapeHtml(recipeLinkBase)}" data-explore-href="${escapeHtml(exploreHref)}"${bodyAttrs}>
    <div id="stage-loader" class="stage-loader" role="status" aria-live="polite">
      <div class="stage-loader__inner">
        <span class="stage-loader__mark">${escapeHtml(msg.brandName)}</span>
        <span class="stage-loader__text">${escapeHtml(h.loadingLabel)}</span>
      </div>
    </div>

    <header id="corner-header" class="corner-header is-hidden is-light-scene" inert>
      <button
        type="button"
        id="brand-top-btn"
        class="corner-brand"
        aria-label="${escapeHtml(h.topHomeAria)}"
      >
        ${escapeHtml(msg.brandName)}
      </button>
      <div class="corner-actions">
        ${langSwitchHtml}
        <button
          type="button"
          class="corner-btn corner-btn--outline"
          data-open-quick-search
        >
          ${escapeHtml(h.topSearch)}
        </button>
        <a class="corner-btn corner-btn--solid" href="${escapeHtml(exploreHref)}">
          ${escapeHtml(h.topExplore)}
        </a>
      </div>
    </header>

    <div id="scroll-track" class="scroll-track" aria-hidden="true"></div>

    <main id="parallax-stage" class="parallax-stage" aria-label="${escapeHtml(msg.brandName)}">
      <div id="stage-canvas" class="stage-canvas">
        <!-- Scene 1: Opening Cover (Z-sandwiched monumental title) -->
        <section class="scene" id="scene-1" data-scene="1">
          <img
            class="layer layer--scene"
            id="s1-scene"
            src="${layerBase}s1-scene-3840.webp"
            alt=""
            width="3840"
            height="2160"
            fetchpriority="high"
          />
          <div class="cover-title-layer" id="cover-title-layer">
            <h1 class="cover-title" id="cover-title">${escapeHtml(h.coverTitle)}</h1>
          </div>
          <img
            class="layer layer--mid"
            id="s1-mid"
            src="${layerBase}s1-mid-3840.webp"
            alt=""
            width="3840"
            height="2160"
            fetchpriority="high"
          />
          <img
            class="layer layer--near"
            id="s1-near"
            src="${layerBase}s1-near-3840.webp"
            alt=""
            width="3840"
            height="2160"
            fetchpriority="high"
          />
        </section>

        <!-- Scene 2: Morning Table -->
        <section class="scene" id="scene-2" data-scene="2">
          <img
            class="layer layer--scene"
            id="s2-scene"
            src="${layerBase}s2-scene-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--mid"
            id="s2-mid"
            src="${layerBase}s2-mid-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--near"
            id="s2-near"
            src="${layerBase}s2-near-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
        </section>

        <!-- Scene 3: Cast Iron & Hearth -->
        <section class="scene" id="scene-3" data-scene="3">
          <img
            class="layer layer--scene"
            id="s3-scene"
            src="${layerBase}s3-scene-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--mid"
            id="s3-mid"
            src="${layerBase}s3-mid-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--near"
            id="s3-near"
            src="${layerBase}s3-near-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
        </section>

        <!-- Scene 4: Romanian Bakery & Comfort -->
        <section class="scene" id="scene-4" data-scene="4">
          <img
            class="layer layer--scene"
            id="s4-scene"
            src="${layerBase}s4-scene-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--mid"
            id="s4-mid"
            src="${layerBase}s4-mid-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--near"
            id="s4-near"
            src="${layerBase}s4-near-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
        </section>

        <!-- Scene 5: Finale Kitchen Notebook -->
        <section class="scene" id="scene-5" data-scene="5">
          <img
            class="layer layer--scene"
            id="s5-scene"
            src="${layerBase}s5-scene-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--mid"
            id="s5-mid"
            src="${layerBase}s5-mid-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
          <img
            class="layer layer--near"
            id="s5-near"
            src="${layerBase}s5-near-3840.webp"
            alt=""
            width="3840"
            height="2160"
          />
        </section>

        <!-- One-way physical transition wipes -->
        <img
          class="layer layer--wipe"
          id="w1-pillar"
          src="${layerBase}w1-pillar-3840.webp"
          alt=""
          width="3840"
          height="2160"
        />
        <img
          class="layer layer--wipe"
          id="w2-counter"
          src="${layerBase}w2-counter-3840.webp"
          alt=""
          width="3840"
          height="2160"
        />
        <img
          class="layer layer--wipe layer--shutter-left"
          id="w3-shutter-left"
          src="${layerBase}w3-shutter-left-3840.webp"
          alt=""
          width="3840"
          height="2160"
        />
        <img
          class="layer layer--wipe layer--shutter-right"
          id="w3-shutter-right"
          src="${layerBase}w3-shutter-right-3840.webp"
          alt=""
          width="3840"
          height="2160"
        />
        <img
          class="layer layer--wipe"
          id="w4-linen"
          src="${layerBase}w4-linen-3840.webp"
          alt=""
          width="3840"
          height="2160"
        />
      </div>

      <!-- Story Copy Overlays (positioned cleanly in viewport open pockets) -->
      <div class="copy-layer" id="copy-layer">
        <article class="story-beat story-beat--s1 story-beat--dark-ink" id="beat-1" inert>
          <h2 class="story-beat__headline">${escapeHtml(h.s1Headline)}</h2>
          <p class="story-beat__body">${escapeHtml(h.s1Body)}</p>
          <div class="story-beat__actions">
            <a class="story-cta story-cta--terracotta" href="${escapeHtml(exploreHref)}">
              <span>${escapeHtml(h.s1Cta)}</span>
              ${icons.arrowRight}
            </a>
          </div>
        </article>

        <article class="story-beat story-beat--s2 story-beat--dark-ink" id="beat-2" inert>
          <h2 class="story-beat__headline">${escapeHtml(h.s2Headline)}</h2>
          <p class="story-beat__body">${escapeHtml(h.s2Body)}</p>
          <div class="story-beat__actions">
            <a class="story-cta story-cta--terracotta" href="${escapeHtml(pancakesHref)}">
              <span>${escapeHtml(h.s2Cta)}</span>
              ${icons.arrowRight}
            </a>
          </div>
        </article>

        <article class="story-beat story-beat--s3 story-beat--light-ink" id="beat-3" inert>
          <h2 class="story-beat__headline">${escapeHtml(h.s3Headline)}</h2>
          <p class="story-beat__body">${escapeHtml(h.s3Body)}</p>
          <div class="story-beat__actions">
            <a class="story-cta story-cta--terracotta" href="${escapeHtml(entrecoteHref)}">
              <span>${escapeHtml(h.s3Cta)}</span>
              ${icons.arrowRight}
            </a>
          </div>
        </article>

        <article class="story-beat story-beat--s4 story-beat--dark-ink" id="beat-4" inert>
          <h2 class="story-beat__headline">${escapeHtml(h.s4Headline)}</h2>
          <p class="story-beat__body">${escapeHtml(h.s4Body)}</p>
          <div class="story-beat__actions">
            <a class="story-cta story-cta--terracotta" href="${escapeHtml(gogosiHref)}">
              <span>${escapeHtml(h.s4Cta)}</span>
              ${icons.arrowRight}
            </a>
          </div>
        </article>

        <article class="story-beat story-beat--s5 story-beat--light-ink" id="beat-5" inert>
          <h2 class="story-beat__headline">${escapeHtml(h.s5Headline)}</h2>
          <p class="story-beat__body">${escapeHtml(h.s5Body)}</p>
          <div class="story-beat__actions story-beat__actions--finale">
            <a class="story-cta story-cta--terracotta" href="${escapeHtml(exploreHref)}">
              <span>${escapeHtml(h.s5PrimaryCta)}</span>
              ${icons.arrowRight}
            </a>
            <button type="button" class="story-cta story-cta--outline-light" data-open-quick-search>
              ${escapeHtml(h.s5SearchCta)}
            </button>
            <button type="button" class="story-cta story-cta--outline-light" data-open-conversions="finale">
              ${escapeHtml(h.s5ConversionsCta)}
            </button>
          </div>
        </article>
      </div>
    </main>

    <!-- Quick Recipe Search Native Dialog -->
    <dialog
      id="quick-search-dialog"
      class="quick-search-dialog"
      closedby="any"
      aria-labelledby="quick-search-title"
    >
      <div class="quick-search-dialog__header">
        <h2 id="quick-search-title" class="quick-search-dialog__title">${escapeHtml(h.dialogTitle)}</h2>
        <form method="dialog">
          <button
            class="btn-icon"
            type="submit"
            aria-label="${escapeHtml(h.dialogCloseAria)}"
          >
            ${icons.close}
          </button>
        </form>
      </div>
      <div class="quick-search-dialog__body">
        <div class="search-field">
          <span class="search-field__icon">${icons.search}</span>
          <label class="sr-only" for="quick-search-input">${escapeHtml(h.dialogTitle)}</label>
          <input
            id="quick-search-input"
            class="search-field__input"
            type="search"
            placeholder="${escapeHtml(h.dialogPlaceholder)}"
            autocomplete="off"
            data-quick-search-input
          />
        </div>
        <ul class="quick-search-list" data-quick-search-list></ul>
        <p class="quick-search-empty" data-quick-search-empty hidden>${escapeHtml(h.dialogEmpty)}</p>
        <div class="quick-search-dialog__footer">
          <a class="story-cta story-cta--terracotta" href="${escapeHtml(exploreHref)}">
            <span>${escapeHtml(h.dialogBrowseAll)}</span>
            ${icons.arrowRight}
          </a>
        </div>
      </div>
    </dialog>

${renderConversionDialog(msg)}${consentBanner}
    <script id="recipe-index-data" type="application/json">${safeEmbeddedJson}</script>
    <script type="module" src="${assetBase}client/home.js"></script>
  </body>
</html>
`;
}
