import { escapeHtml } from "./layout.mjs";
import { getMessages } from "../i18n/index.mjs";

export function toAbsoluteUrl(siteUrl, relativePath = "") {
  const base = siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`;
  const cleanRel = String(relativePath).replace(/^\/+/, "");
  return new URL(cleanRel, base).href;
}

export function formatIsoDuration(minutes) {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) {
    return null;
  }
  const whole = Math.max(0, Math.round(minutes));
  if (whole === 0) return "PT0M";
  const hrs = Math.floor(whole / 60);
  const mins = whole % 60;
  if (hrs === 0) return `PT${mins}M`;
  if (mins === 0) return `PT${hrs}H`;
  return `PT${hrs}H${mins}M`;
}

export function toIsoDate(timestamp) {
  if (!timestamp) return null;
  const match = String(timestamp).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildExploreJsonLd({
  recipes,
  siteUrl,
  siteName,
  lang = "en",
  pagePath = "",
  recipeBasePath = "recipes/",
}) {
  const msg = getMessages(lang);
  const homeUrl = toAbsoluteUrl(siteUrl, pagePath);
  const cleanRecipeBase = recipeBasePath.endsWith("/")
    ? recipeBasePath
    : `${recipeBasePath}/`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${homeUrl}#website`,
        inLanguage: lang,
        name: siteName || msg.brandName,
        url: homeUrl,
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${homeUrl}?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ItemList",
        "@id": `${homeUrl}#recipes`,
        inLanguage: lang,
        name: lang === "en" && siteName ? `${siteName} Catalog` : msg.catalogName,
        numberOfItems: recipes.length,
        itemListElement: recipes.map((recipe, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: recipe.title,
          url: toAbsoluteUrl(
            siteUrl,
            `${cleanRecipeBase}${encodeURIComponent(recipe.slug)}.html`,
          ),
        })),
      },
    ],
  };
}

export function buildRecipeJsonLd({
  recipe,
  siteUrl,
  siteName,
  lang = "en",
  recipePath = null,
  defaultUnit = "original",
}) {
  const relPath =
    recipePath ?? `recipes/${encodeURIComponent(recipe.slug)}.html`;
  const recipeUrl = toAbsoluteUrl(siteUrl, relPath);
  const imageUrl = toAbsoluteUrl(
    siteUrl,
    `images/${encodeURIComponent(recipe.imagePath)}`,
  );

  const schema = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    inLanguage: lang,
    name: recipe.title,
    description: recipe.description || recipe.summary,
    url: recipeUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": recipeUrl,
    },
    image: [imageUrl],
    author: {
      "@type": "Organization",
      name: siteName,
    },
  };

  const published = toIsoDate(recipe.createdAt);
  if (published) schema.datePublished = published;

  const prep = formatIsoDuration(recipe.prepMinutes);
  const cook = formatIsoDuration(recipe.cookMinutes);
  const total = formatIsoDuration(recipe.totalMinutes);
  if (prep) schema.prepTime = prep;
  if (cook) schema.cookTime = cook;
  if (total) schema.totalTime = total;

  if (recipe.servings) schema.recipeYield = recipe.servings;
  if (recipe.category) schema.recipeCategory = recipe.category;
  if (recipe.cuisine) schema.recipeCuisine = recipe.cuisine;

  if (Array.isArray(recipe.tags) && recipe.tags.length > 0) {
    schema.keywords = recipe.tags.map((t) => t.name).join(", ");
  }

  if (recipe.calories !== null && recipe.calories !== undefined) {
    schema.nutrition = {
      "@type": "NutritionInformation",
      calories: `${recipe.calories} calories`,
      servingSize: "100 g",
    };
  }

  if (
    defaultUnit === "grams" &&
    Array.isArray(recipe.ingredientItems) &&
    recipe.ingredientItems.length > 0
  ) {
    schema.recipeIngredient = recipe.ingredientItems.map(
      (item) => item.grams || item.text,
    );
  } else if (Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0) {
    schema.recipeIngredient = recipe.ingredients;
  }

  if (Array.isArray(recipe.steps) && recipe.steps.length > 0) {
    schema.recipeInstructions = recipe.steps.map((step, index) => {
      const howToStep = {
        "@type": "HowToStep",
        position: index + 1,
        text: step.instruction,
      };
      if (step.title) {
        howToStep.name = step.title;
      }
      return howToStep;
    });
  }

  return schema;
}

export function renderSeoHead({
  title,
  description,
  canonicalUrl,
  ogType = "website",
  imageUrl = null,
  imageAlt = null,
  imageWidth = null,
  imageHeight = null,
  siteName = "Recipes by LBL",
  jsonLd = null,
  googleSiteVerification = "",
  lang = "en",
  alternates = null,
}) {
  const msg = getMessages(lang);
  const tags = [
    `<meta name="referrer" content="strict-origin-when-cross-origin" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  ];

  if (alternates) {
    if (alternates.en) {
      tags.push(
        `<link rel="alternate" hreflang="en" href="${escapeHtml(alternates.en)}" />`,
      );
    }
    if (alternates.ro) {
      tags.push(
        `<link rel="alternate" hreflang="ro" href="${escapeHtml(alternates.ro)}" />`,
      );
    }
    if (alternates.xDefault) {
      tags.push(
        `<link rel="alternate" hreflang="x-default" href="${escapeHtml(alternates.xDefault)}" />`,
      );
    }
  }

  if (googleSiteVerification) {
    tags.push(
      `<meta name="google-site-verification" content="${escapeHtml(googleSiteVerification)}" />`,
    );
  }

  tags.push(
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:locale" content="${escapeHtml(msg.ogLocale)}" />`,
  );
  if (alternates && ((lang === "en" && alternates.ro) || (lang === "ro" && alternates.en))) {
    tags.push(
      `<meta property="og:locale:alternate" content="${escapeHtml(msg.ogLocaleAlternate)}" />`,
    );
  }
  tags.push(
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
  );

  if (imageUrl) {
    tags.push(`<meta property="og:image" content="${escapeHtml(imageUrl)}" />`);
    if (imageWidth) {
      tags.push(
        `<meta property="og:image:width" content="${escapeHtml(imageWidth)}" />`,
      );
    }
    if (imageHeight) {
      tags.push(
        `<meta property="og:image:height" content="${escapeHtml(imageHeight)}" />`,
      );
    }
    if (imageAlt) {
      tags.push(
        `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`,
      );
    }
  }

  tags.push(
    `<meta name="twitter:card" content="${imageUrl ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  );

  if (imageUrl) {
    tags.push(
      `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    );
    if (imageAlt) {
      tags.push(
        `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />`,
      );
    }
  }

  if (jsonLd) {
    tags.push(
      `<script type="application/ld+json">${serializeJsonLd(jsonLd)}</script>`,
    );
  }

  return tags.map((line) => `    ${line}`).join("\n");
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function renderSitemapXml({ entries = null, recipes = [], siteUrl = "" }) {
  let resolvedEntries = entries;
  if (!resolvedEntries) {
    const homeUrl = toAbsoluteUrl(siteUrl, "");
    const dates = recipes
      .map((r) => toIsoDate(r.createdAt))
      .filter(Boolean)
      .sort();
    const latestDate = dates.length > 0 ? dates[dates.length - 1] : null;

    resolvedEntries = [
      {
        loc: homeUrl,
        lastmod: latestDate,
        changefreq: "weekly",
        priority: "1.0",
      },
      ...recipes.map((recipe) => ({
        loc: toAbsoluteUrl(
          siteUrl,
          `recipes/${encodeURIComponent(recipe.slug)}.html`,
        ),
        lastmod: toIsoDate(recipe.createdAt),
        changefreq: "monthly",
        priority: "0.8",
      })),
    ];
  }

  const hasAlternates = resolvedEntries.some((entry) => Boolean(entry.alternates));
  const urlsetAttrs = hasAlternates
    ? 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"'
    : 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

  const urlsXml = resolvedEntries
    .map((entry) => {
      const lines = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.alternates) {
        if (entry.alternates.en) {
          lines.push(
            `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(entry.alternates.en)}" />`,
          );
        }
        if (entry.alternates.ro) {
          lines.push(
            `    <xhtml:link rel="alternate" hreflang="ro" href="${escapeXml(entry.alternates.ro)}" />`,
          );
        }
        if (entry.alternates.xDefault) {
          lines.push(
            `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(entry.alternates.xDefault)}" />`,
          );
        }
      }
      if (entry.lastmod) {
        lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      }
      lines.push(
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        `  </url>`,
      );
      return lines.join("\n");
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${urlsetAttrs}>\n${urlsXml}\n</urlset>\n`;
}

export function renderRobotsTxt({ siteUrl }) {
  const sitemapUrl = toAbsoluteUrl(siteUrl, "sitemap.xml");
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
}
