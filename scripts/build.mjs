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
  getAllCategories,
  getAllRecipes,
  getAllTags,
  getRecipeVariants,
  getRelatedRecipes,
  openDb,
} from "./db.mjs";
import { renderExplorePage } from "../src/templates/explore.mjs";
import { renderRecipePage } from "../src/templates/recipe.mjs";
import { renderRobotsTxt, renderSitemapXml } from "../src/templates/seo.mjs";
import { getSiteConfig } from "../src/site-config.mjs";

export function buildSite({
  dbPath = DEFAULT_DB_PATH,
  outDir = path.join(ROOT_DIR, "dist"),
  imagesDir = path.join(ROOT_DIR, "images"),
  srcDir = path.join(ROOT_DIR, "src"),
  publicDir = path.join(ROOT_DIR, "public"),
  siteConfig = getSiteConfig(),
} = {}) {
  const db = openDb(dbPath);
  let recipes;
  let categories;
  let tags;
  let relatedMap;
  let variantsMap;

  try {
    recipes = getAllRecipes(db);
    categories = getAllCategories(db);
    tags = getAllTags(db);

    for (const recipe of recipes) {
      if (!recipe.slug || !recipe.title || !recipe.category) {
        throw new Error(`Invalid recipe record (id=${recipe.id}): missing required fields.`);
      }
      const imageFile = path.join(imagesDir, recipe.imagePath);
      if (!existsSync(imageFile)) {
        throw new Error(
          `Recipe "${recipe.slug}" references missing image file "${recipe.imagePath}" (expected at ${imageFile}).`,
        );
      }
    }

    relatedMap = new Map(
      recipes.map((recipe) => [recipe.slug, getRelatedRecipes(db, recipe, 3)]),
    );
    variantsMap = new Map(
      recipes.map((recipe) => [recipe.slug, getRecipeVariants(db, recipe)]),
    );
  } finally {
    db.close();
  }

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(path.join(outDir, "recipes"), { recursive: true });

  const searchIndex = recipes.map((recipe) => ({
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
  }));

  const searchIndexJson = JSON.stringify(searchIndex, null, 2);
  writeFileSync(path.join(outDir, "search-index.json"), searchIndexJson, "utf8");

  const exploreHtml = renderExplorePage({
    recipes,
    categories,
    tags,
    searchIndexJson,
    siteConfig,
  });
  writeFileSync(path.join(outDir, "index.html"), exploreHtml, "utf8");

  const pages = ["index.html"];
  for (const recipe of recipes) {
    const html = renderRecipePage({
      recipe,
      variants: variantsMap.get(recipe.slug) ?? [],
      relatedRecipes: relatedMap.get(recipe.slug) ?? [],
      siteConfig,
    });
    const relPage = path.join("recipes", `${recipe.slug}.html`);
    writeFileSync(path.join(outDir, relPage), html, "utf8");
    pages.push(relPage);
  }

  writeFileSync(
    path.join(outDir, "sitemap.xml"),
    renderSitemapXml({ recipes, siteUrl: siteConfig.siteUrl }),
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

  return { recipeCount: recipes.length, pages };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = buildSite();
  console.log(`Built ${result.recipeCount} recipes (${result.pages.length} HTML pages) into dist/`);
}
