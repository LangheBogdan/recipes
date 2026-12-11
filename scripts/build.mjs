import {
  cpSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_DB_PATH,
  ROOT_DIR,
  assertCompleteTranslations,
  getAllCategories,
  getAllRecipes,
  getAllTags,
  getRecipeVariants,
  getRelatedRecipes,
  openDb,
} from "./db.mjs";
import { renderExplorePage } from "../src/templates/explore.mjs";
import { renderHomePage } from "../src/templates/home.mjs";
import { renderRecipePage } from "../src/templates/recipe.mjs";
import {
  renderRobotsTxt,
  renderSitemapXml,
  toAbsoluteUrl,
  toIsoDate,
} from "../src/templates/seo.mjs";
import { getSiteConfig } from "../src/site-config.mjs";

function toSearchIndexEntry(recipe) {
  return {
    slug: recipe.slug,
    title: recipe.title,
    summary: recipe.summary,
    category: recipe.category,
    cuisine: recipe.cuisine,
    difficulty: recipe.difficulty,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    totalMinutes: recipe.totalMinutes,
    servings: recipe.servings,
    calories: recipe.calories,
    variantGroup: recipe.variantGroup,
    variantGroupTitle: recipe.variantGroupTitle,
    variantLabel: recipe.variantLabel,
    tags: recipe.tags,
    ingredients: recipe.ingredients,
    createdAt: recipe.createdAt,
  };
}

export function buildSite({
  dbPath = DEFAULT_DB_PATH,
  outDir = path.join(ROOT_DIR, "dist"),
  imagesDir = path.join(ROOT_DIR, "images"),
  srcDir = path.join(ROOT_DIR, "src"),
  publicDir = path.join(ROOT_DIR, "public"),
  siteConfig = getSiteConfig(),
} = {}) {
  const db = openDb(dbPath);
  let enRecipes;
  let enCategories;
  let enTags;
  let enRelatedMap;
  let enVariantsMap;

  let roRecipes;
  let roCategories;
  let roTags;
  let roRelatedMap;
  let roVariantsMap;

  try {
    assertCompleteTranslations(db, "ro");

    enRecipes = getAllRecipes(db, { lang: "en" });
    enCategories = getAllCategories(db, { lang: "en" });
    enTags = getAllTags(db, { lang: "en" });

    for (const recipe of enRecipes) {
      if (!recipe.slug || !recipe.title || !recipe.category) {
        throw new Error(
          `Invalid recipe record (id=${recipe.id}): missing required fields.`,
        );
      }
      const imageFile = path.join(imagesDir, recipe.imagePath);
      if (!existsSync(imageFile)) {
        throw new Error(
          `Recipe "${recipe.slug}" references missing image file "${recipe.imagePath}" (expected at ${imageFile}).`,
        );
      }
    }

    enRelatedMap = new Map(
      enRecipes.map((recipe) => [
        recipe.slug,
        getRelatedRecipes(db, recipe, 3, { lang: "en" }),
      ]),
    );
    enVariantsMap = new Map(
      enRecipes.map((recipe) => [
        recipe.slug,
        getRecipeVariants(db, recipe, { lang: "en" }),
      ]),
    );

    roRecipes = getAllRecipes(db, { lang: "ro" });
    roCategories = getAllCategories(db, { lang: "ro" });
    roTags = getAllTags(db, { lang: "ro" });

    roRelatedMap = new Map(
      roRecipes.map((recipe) => [
        recipe.slug,
        getRelatedRecipes(db, recipe, 3, { lang: "ro" }),
      ]),
    );
    roVariantsMap = new Map(
      roRecipes.map((recipe) => [
        recipe.slug,
        getRecipeVariants(db, recipe, { lang: "ro" }),
      ]),
    );
  } finally {
    db.close();
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(path.join(outDir, "recipes"), { recursive: true });
  mkdirSync(path.join(outDir, "ro", "retete"), { recursive: true });

  const hasRoEdition = roRecipes.length > 0;
  const enHomeAbs = toAbsoluteUrl(siteConfig.siteUrl, "");
  const roHomeAbs = toAbsoluteUrl(siteConfig.siteUrl, "ro/");
  const homeAlternates = hasRoEdition
    ? { en: enHomeAbs, ro: roHomeAbs, xDefault: enHomeAbs }
    : null;

  const enExploreAbs = toAbsoluteUrl(siteConfig.siteUrl, "explore.html");
  const roExploreAbs = toAbsoluteUrl(siteConfig.siteUrl, "ro/exploreaza.html");
  const exploreAlternates = hasRoEdition
    ? { en: enExploreAbs, ro: roExploreAbs, xDefault: enExploreAbs }
    : null;

  // EN Home + Explore + Search Index
  const enSearchIndexJson = JSON.stringify(
    enRecipes.map(toSearchIndexEntry),
    null,
    2,
  );
  writeFileSync(
    path.join(outDir, "search-index.json"),
    enSearchIndexJson,
    "utf8",
  );

  const enHomeHtml = renderHomePage({
    recipes: enRecipes,
    searchIndexJson: enSearchIndexJson,
    siteConfig,
    lang: "en",
    assetBase: "./",
    exploreHref: "./explore.html",
    alternateLangHref: hasRoEdition ? "./ro/" : null,
    pagePath: "",
    recipeBasePath: "recipes/",
    recipeLinkBase: "./recipes/",
    alternates: homeAlternates,
  });
  writeFileSync(path.join(outDir, "index.html"), enHomeHtml, "utf8");

  const enExploreHtml = renderExplorePage({
    recipes: enRecipes,
    categories: enCategories,
    tags: enTags,
    searchIndexJson: enSearchIndexJson,
    siteConfig,
    lang: "en",
    assetBase: "./",
    homeHref: "./",
    exploreHref: "./explore.html",
    alternateLangHref: hasRoEdition ? "./ro/exploreaza.html" : null,
    pagePath: "explore.html",
    recipeBasePath: "recipes/",
    recipeLinkBase: "./recipes/",
    alternates: exploreAlternates,
  });
  writeFileSync(path.join(outDir, "explore.html"), enExploreHtml, "utf8");

  const pages = ["index.html", "explore.html"];
  const sitemapEntries = [];

  const enDates = enRecipes
    .map((r) => toIsoDate(r.createdAt))
    .filter(Boolean)
    .sort();
  const latestEnDate = enDates.length > 0 ? enDates[enDates.length - 1] : null;

  sitemapEntries.push({
    loc: enHomeAbs,
    lastmod: latestEnDate,
    changefreq: "weekly",
    priority: "1.0",
    alternates: homeAlternates,
  });
  sitemapEntries.push({
    loc: enExploreAbs,
    lastmod: latestEnDate,
    changefreq: "weekly",
    priority: "0.9",
    alternates: exploreAlternates,
  });

  // EN Recipe pages
  for (const recipe of enRecipes) {
    const roSlug = recipe.alternateSlugs?.ro ?? null;
    const enRelPath = `recipes/${encodeURIComponent(recipe.slug)}.html`;
    const enAbsUrl = toAbsoluteUrl(siteConfig.siteUrl, enRelPath);
    const roAbsUrl = roSlug
      ? toAbsoluteUrl(
          siteConfig.siteUrl,
          `ro/retete/${encodeURIComponent(roSlug)}.html`,
        )
      : null;
    const alternates = roAbsUrl
      ? { en: enAbsUrl, ro: roAbsUrl, xDefault: enAbsUrl }
      : null;

    const html = renderRecipePage({
      recipe,
      variants: enVariantsMap.get(recipe.slug) ?? [],
      relatedRecipes: enRelatedMap.get(recipe.slug) ?? [],
      siteConfig,
      lang: "en",
      assetBase: "../",
      homeHref: "../",
      exploreHref: "../explore.html",
      alternateLangHref: roSlug
        ? `../ro/retete/${encodeURIComponent(roSlug)}.html`
        : null,
      recipePath: enRelPath,
      alternates,
    });
    const relPage = path.join("recipes", `${recipe.slug}.html`);
    writeFileSync(path.join(outDir, relPage), html, "utf8");
    pages.push(relPage);

    sitemapEntries.push({
      loc: enAbsUrl,
      lastmod: toIsoDate(recipe.createdAt),
      changefreq: "monthly",
      priority: "0.8",
      alternates,
    });
  }

  // RO Explore + Recipe pages
  const roSearchIndexJson = JSON.stringify(
    roRecipes.map(toSearchIndexEntry),
    null,
    2,
  );
  writeFileSync(
    path.join(outDir, "ro", "search-index.json"),
    roSearchIndexJson,
    "utf8",
  );

  const roHomeHtml = renderHomePage({
    recipes: roRecipes,
    searchIndexJson: roSearchIndexJson,
    siteConfig,
    lang: "ro",
    assetBase: "../",
    exploreHref: "./exploreaza.html",
    alternateLangHref: "../",
    pagePath: "ro/",
    recipeBasePath: "ro/retete/",
    recipeLinkBase: "./retete/",
    alternates: homeAlternates,
  });
  writeFileSync(path.join(outDir, "ro", "index.html"), roHomeHtml, "utf8");
  pages.push(path.join("ro", "index.html"));

  const roExploreHtml = renderExplorePage({
    recipes: roRecipes,
    categories: roCategories,
    tags: roTags,
    searchIndexJson: roSearchIndexJson,
    siteConfig,
    lang: "ro",
    assetBase: "../",
    homeHref: "./",
    exploreHref: "./exploreaza.html",
    alternateLangHref: "../explore.html",
    pagePath: "ro/exploreaza.html",
    recipeBasePath: "ro/retete/",
    recipeLinkBase: "./retete/",
    alternates: exploreAlternates,
  });
  writeFileSync(
    path.join(outDir, "ro", "exploreaza.html"),
    roExploreHtml,
    "utf8",
  );
  pages.push(path.join("ro", "exploreaza.html"));

  if (hasRoEdition) {
    const roDates = roRecipes
      .map((r) => toIsoDate(r.createdAt))
      .filter(Boolean)
      .sort();
    const latestRoDate = roDates.length > 0 ? roDates[roDates.length - 1] : null;
    sitemapEntries.push({
      loc: roHomeAbs,
      lastmod: latestRoDate,
      changefreq: "weekly",
      priority: "1.0",
      alternates: homeAlternates,
    });
    sitemapEntries.push({
      loc: roExploreAbs,
      lastmod: latestRoDate,
      changefreq: "weekly",
      priority: "0.9",
      alternates: exploreAlternates,
    });
  }

  for (const recipe of roRecipes) {
    const enSlug = recipe.alternateSlugs?.en ?? recipe.canonicalSlug;
    const roRelPath = `ro/retete/${encodeURIComponent(recipe.slug)}.html`;
    const roAbsUrl = toAbsoluteUrl(siteConfig.siteUrl, roRelPath);
    const enAbsUrl = toAbsoluteUrl(
      siteConfig.siteUrl,
      `recipes/${encodeURIComponent(enSlug)}.html`,
    );
    const alternates = { en: enAbsUrl, ro: roAbsUrl, xDefault: enAbsUrl };

    const html = renderRecipePage({
      recipe,
      variants: roVariantsMap.get(recipe.slug) ?? [],
      relatedRecipes: roRelatedMap.get(recipe.slug) ?? [],
      siteConfig,
      lang: "ro",
      assetBase: "../../",
      homeHref: "../",
      exploreHref: "../exploreaza.html",
      alternateLangHref: `../../recipes/${encodeURIComponent(enSlug)}.html`,
      recipePath: roRelPath,
      alternates,
    });
    const relPage = path.join("ro", "retete", `${recipe.slug}.html`);
    writeFileSync(path.join(outDir, relPage), html, "utf8");
    pages.push(relPage);

    sitemapEntries.push({
      loc: roAbsUrl,
      lastmod: toIsoDate(recipe.createdAt),
      changefreq: "monthly",
      priority: "0.8",
      alternates,
    });
  }

  writeFileSync(
    path.join(outDir, "sitemap.xml"),
    renderSitemapXml({ entries: sitemapEntries }),
    "utf8",
  );
  writeFileSync(
    path.join(outDir, "robots.txt"),
    renderRobotsTxt({ siteUrl: siteConfig.siteUrl }),
    "utf8",
  );

  cpSync(path.join(srcDir, "styles"), path.join(outDir, "styles"), {
    recursive: true,
  });
  cpSync(path.join(srcDir, "client"), path.join(outDir, "client"), {
    recursive: true,
  });
  cpSync(imagesDir, path.join(outDir, "images"), { recursive: true });
  if (publicDir && existsSync(publicDir)) {
    cpSync(publicDir, outDir, { recursive: true });
  }
  writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

  return {
    recipeCount: enRecipes.length,
    roRecipeCount: roRecipes.length,
    pages,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const result = buildSite();
  console.log(
    `Built ${result.recipeCount} EN + ${result.roRecipeCount} RO recipes (${result.pages.length} HTML pages) into dist/`,
  );
}
