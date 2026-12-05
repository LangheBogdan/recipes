import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { DEFAULT_DB_PATH } from "../scripts/db.mjs";
import { buildSite } from "../scripts/build.mjs";
import { getSiteConfig } from "../src/site-config.mjs";
import {
  buildExploreJsonLd,
  buildRecipeJsonLd,
  formatIsoDuration,
  renderRobotsTxt,
  renderSeoHead,
  renderSitemapXml,
  serializeJsonLd,
} from "../src/templates/seo.mjs";

function makeTempDir() {
  return mkdtempSync(path.join(tmpdir(), "recipes-seo-test-"));
}

test("formatIsoDuration converts minutes to ISO 8601 durations", () => {
  assert.equal(formatIsoDuration(null), null);
  assert.equal(formatIsoDuration(undefined), null);
  assert.equal(formatIsoDuration(0), "PT0M");
  assert.equal(formatIsoDuration(15), "PT15M");
  assert.equal(formatIsoDuration(60), "PT1H");
  assert.equal(formatIsoDuration(70), "PT1H10M");
});

test("buildRecipeJsonLd generates valid Schema.org Recipe and escapes script close tags", () => {
  const schema = buildRecipeJsonLd({
    siteUrl: "https://example.com/recipes/",
    siteName: "Recipes by LBL",
    recipe: {
      slug: "creamed-spinach",
      title: "Creamed Spinach </script>",
      summary: "Rich winter side dish.",
      description: "Blanched spinach folded into reduced cream.",
      category: "Sides",
      cuisine: null,
      prepMinutes: 15,
      cookMinutes: 10,
      totalMinutes: 25,
      servings: "4 servings",
      calories: 220,
      imagePath: "creamed_spinach.webp",
      imageAlt: "Creamed spinach bowl",
      createdAt: "2026-12-05 06:38:05",
      ingredients: ["450 g spinach", "360 ml cream"],
      steps: [
        { title: "Blanch", instruction: "Blanch spinach for 30 seconds." },
        { title: null, instruction: "Fold into reduced cream." },
      ],
      tags: [{ slug: "quick-and-easy", name: "Quick & Easy" }],
    },
  });

  assert.equal(schema["@type"], "Recipe");
  assert.equal(schema.url, "https://example.com/recipes/recipes/creamed-spinach.html");
  assert.deepEqual(schema.image, [
    "https://example.com/recipes/images/creamed_spinach.webp",
  ]);
  assert.equal(schema.prepTime, "PT15M");
  assert.equal(schema.cookTime, "PT10M");
  assert.equal(schema.totalTime, "PT25M");
  assert.equal(schema.datePublished, "2026-12-05");
  assert.equal(schema.recipeCategory, "Sides");
  assert.equal(schema.recipeCuisine, undefined);
  assert.equal(schema.nutrition.calories, "220 calories");
  assert.equal(schema.nutrition.servingSize, "100 g");
  assert.equal(schema.recipeInstructions.length, 2);
  assert.equal(schema.recipeInstructions[0].name, "Blanch");
  assert.equal(schema.recipeInstructions[1].name, undefined);

  const serialized = serializeJsonLd(schema);
  assert.ok(!serialized.includes("</script>"));
  assert.ok(serialized.includes("\\u003c/script>"));
});

test("buildExploreJsonLd, sitemap.xml, and robots.txt produce valid absolute URLs", () => {
  const siteUrl = "https://langhebogdan.github.io/recipes/";
  const recipes = [
    { slug: "creamed-spinach", title: "Creamed Spinach", createdAt: "2026-12-05 06:38:05" },
    { slug: "pancakes", title: "Pancakes", createdAt: "2026-11-10 09:00:00" },
  ];

  const graph = buildExploreJsonLd({
    recipes,
    siteUrl,
    siteName: "Recipes by LBL",
  });
  assert.equal(graph["@graph"][0]["@type"], "WebSite");
  assert.equal(
    graph["@graph"][0].potentialAction.target.urlTemplate,
    "https://langhebogdan.github.io/recipes/?q={search_term_string}",
  );
  assert.equal(graph["@graph"][1].numberOfItems, 2);

  const sitemap = renderSitemapXml({ recipes, siteUrl });
  assert.ok(sitemap.includes("<loc>https://langhebogdan.github.io/recipes/</loc>"));
  assert.ok(
    sitemap.includes(
      "<loc>https://langhebogdan.github.io/recipes/recipes/creamed-spinach.html</loc>",
    ),
  );
  assert.ok(sitemap.includes("<lastmod>2026-12-05</lastmod>"));

  const robots = renderRobotsTxt({ siteUrl });
  assert.ok(robots.includes("Allow: /"));
  assert.ok(
    robots.includes("Sitemap: https://langhebogdan.github.io/recipes/sitemap.xml"),
  );
});

test("buildSite writes SEO files and conditionally renders GA4 consent markup only when configured", () => {
  const dir = makeTempDir();
  try {
    const outNoGa = path.join(dir, "dist-no-ga");
    buildSite({
      dbPath: DEFAULT_DB_PATH,
      outDir: outNoGa,
      siteConfig: getSiteConfig({ gaMeasurementId: "" }, {}),
    });

    assert.ok(existsSync(path.join(outNoGa, "sitemap.xml")));
    assert.ok(existsSync(path.join(outNoGa, "robots.txt")));
    assert.ok(existsSync(path.join(outNoGa, "client", "analytics.mjs")));

    const recipeNoGa = readFileSync(
      path.join(outNoGa, "recipes", "creamed-spinach.html"),
      "utf8",
    );
    assert.ok(recipeNoGa.includes('<link rel="canonical" href="https://langhebogdan.github.io/recipes/recipes/creamed-spinach.html" />'));
    assert.ok(recipeNoGa.includes('property="og:image"'));
    assert.ok(recipeNoGa.includes('type="application/ld+json"'));
    assert.ok(!recipeNoGa.includes("data-ga-id="));
    assert.ok(!recipeNoGa.includes("data-consent-banner"));

    const outWithGa = path.join(dir, "dist-with-ga");
    buildSite({
      dbPath: DEFAULT_DB_PATH,
      outDir: outWithGa,
      siteConfig: getSiteConfig(
        {
          gaMeasurementId: "G-TEST12345",
          googleSiteVerification: "verify-token-abc",
        },
        {},
      ),
    });

    const indexWithGa = readFileSync(path.join(outWithGa, "index.html"), "utf8");
    assert.ok(indexWithGa.includes('data-ga-id="G-TEST12345"'));
    assert.ok(indexWithGa.includes("data-consent-banner"));
    assert.ok(indexWithGa.includes('name="google-site-verification" content="verify-token-abc"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("renderSeoHead emits bidirectional hreflang and og:locale tags for RO and EN pages", () => {
  const alternates = {
    en: "https://example.com/recipes/recipes/scovergi.html",
    ro: "https://example.com/recipes/ro/retete/scovergi-de-post.html",
    xDefault: "https://example.com/recipes/recipes/scovergi.html",
  };

  const roHead = renderSeoHead({
    title: "Scovergi de post — Recipes by LBL",
    description: "Gogoși tradiționale de post.",
    canonicalUrl: alternates.ro,
    lang: "ro",
    alternates,
  });

  assert.ok(roHead.includes(`<link rel="alternate" hreflang="en" href="${alternates.en}" />`));
  assert.ok(roHead.includes(`<link rel="alternate" hreflang="ro" href="${alternates.ro}" />`));
  assert.ok(roHead.includes(`<link rel="alternate" hreflang="x-default" href="${alternates.xDefault}" />`));
  assert.ok(roHead.includes('<meta property="og:locale" content="ro_RO" />'));
  assert.ok(roHead.includes('<meta property="og:locale:alternate" content="en_US" />'));

  const enNoAltHead = renderSeoHead({
    title: "Solo Recipe — Recipes by LBL",
    description: "EN only.",
    canonicalUrl: "https://example.com/recipes/recipes/solo.html",
    lang: "en",
  });
  assert.ok(!enNoAltHead.includes('hreflang="ro"'));
  assert.ok(enNoAltHead.includes('<meta property="og:locale" content="en_US" />'));
  assert.ok(!enNoAltHead.includes('og:locale:alternate'));
});

test("buildRecipeJsonLd and buildExploreJsonLd include inLanguage, unified brand name, and RO grams ingredients", () => {
  const siteUrl = "https://example.com/recipes/";
  const roExplore = buildExploreJsonLd({
    recipes: [{ slug: "scovergi-de-post", title: "Scovergi de post" }],
    siteUrl,
    siteName: "Recipes by LBL",
    lang: "ro",
    pagePath: "ro/",
    recipeBasePath: "ro/retete/",
  });
  assert.equal(roExplore["@graph"][0].inLanguage, "ro");
  assert.equal(roExplore["@graph"][0].name, "Recipes by LBL");
  assert.equal(
    roExplore["@graph"][0].potentialAction.target.urlTemplate,
    "https://example.com/recipes/ro/?q={search_term_string}",
  );
  assert.equal(roExplore["@graph"][1].name, "Catalog Recipes by LBL");
  assert.equal(
    roExplore["@graph"][1].itemListElement[0].url,
    "https://example.com/recipes/ro/retete/scovergi-de-post.html",
  );

  const roRecipe = buildRecipeJsonLd({
    siteUrl,
    siteName: "Recipes by LBL",
    lang: "ro",
    recipePath: "ro/retete/scovergi-de-post.html",
    defaultUnit: "grams",
    recipe: {
      slug: "scovergi-de-post",
      title: "Scovergi de post",
      summary: "Aluat pufos de post.",
      description: "Rețetă tradițională.",
      category: "Deserturi",
      cuisine: "Românească",
      servings: "12 bucăți",
      imagePath: "scovergi-vegan-romanian-doughnuts.webp",
      ingredients: ["4 căni făină"],
      ingredientItems: [{ text: "4 căni făină", grams: "500 g făină albă" }],
      steps: [{ title: "Frământă", instruction: "Frământă bine." }],
      tags: [{ slug: "de-post", name: "De post" }],
    },
  });
  assert.equal(roRecipe.inLanguage, "ro");
  assert.equal(roRecipe.author.name, "Recipes by LBL");
  assert.equal(roRecipe.url, "https://example.com/recipes/ro/retete/scovergi-de-post.html");
  assert.deepEqual(roRecipe.recipeIngredient, ["500 g făină albă"]);
});

test("renderSitemapXml emits xhtml namespace and alternate hreflang links for bilingual URL pairs", () => {
  const xml = renderSitemapXml({
    entries: [
      {
        loc: "https://example.com/recipes/",
        lastmod: "2026-12-05",
        changefreq: "weekly",
        priority: "1.0",
        alternates: {
          en: "https://example.com/recipes/",
          ro: "https://example.com/recipes/ro/",
          xDefault: "https://example.com/recipes/",
        },
      },
      {
        loc: "https://example.com/recipes/ro/",
        lastmod: "2026-12-05",
        changefreq: "weekly",
        priority: "1.0",
        alternates: {
          en: "https://example.com/recipes/",
          ro: "https://example.com/recipes/ro/",
          xDefault: "https://example.com/recipes/",
        },
      },
    ],
  });

  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
  assert.ok(
    xml.includes(
      '<xhtml:link rel="alternate" hreflang="ro" href="https://example.com/recipes/ro/" />',
    ),
  );
  assert.ok(
    xml.includes(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://example.com/recipes/" />',
    ),
  );
});
