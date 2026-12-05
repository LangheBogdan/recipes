import { escapeHtml } from "./layout.mjs";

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

export function buildExploreJsonLd({ recipes, siteUrl, siteName }) {
  const homeUrl = toAbsoluteUrl(siteUrl, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${homeUrl}#website`,
        name: siteName,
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
        name: `${siteName} Catalog`,
        numberOfItems: recipes.length,
        itemListElement: recipes.map((recipe, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: recipe.title,
          url: toAbsoluteUrl(
            siteUrl,
            `recipes/${encodeURIComponent(recipe.slug)}.html`,
          ),
        })),
      },
    ],
  };
}

export function buildRecipeJsonLd({ recipe, siteUrl, siteName }) {
  const recipeUrl = toAbsoluteUrl(
    siteUrl,
    `recipes/${encodeURIComponent(recipe.slug)}.html`,
  );
  const imageUrl = toAbsoluteUrl(
    siteUrl,
    `images/${encodeURIComponent(recipe.imagePath)}`,
  );

  const schema = {
    "@context": "https://schema.org",
    "@type": "Recipe",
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

  if (Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0) {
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
}) {
  const tags = [
    `<meta name="referrer" content="strict-origin-when-cross-origin" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  ];

  if (googleSiteVerification) {
    tags.push(
      `<meta name="google-site-verification" content="${escapeHtml(googleSiteVerification)}" />`,
    );
  }

  tags.push(
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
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

export function renderSitemapXml({ recipes, siteUrl }) {
  const homeUrl = toAbsoluteUrl(siteUrl, "");
  const dates = recipes.map((r) => toIsoDate(r.createdAt)).filter(Boolean).sort();
  const latestDate = dates.length > 0 ? dates[dates.length - 1] : null;

  const entries = [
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

  const urlsXml = entries
    .map((entry) => {
      const lines = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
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

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

export function renderRobotsTxt({ siteUrl }) {
  const sitemapUrl = toAbsoluteUrl(siteUrl, "sitemap.xml");
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
}
