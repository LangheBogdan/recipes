import test from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  DEFAULT_DB_PATH,
  DEFAULT_SCHEMA_PATH,
  DEFAULT_SEED_PATH,
  getAllRecipes,
  openDb,
  insertRecipe,
  upsertRecipeTranslation,
} from "../scripts/db.mjs";
import { seedDatabase } from "../scripts/db-seed.mjs";
import { buildSite } from "../scripts/build.mjs";

function makeTempDir() {
  return mkdtempSync(path.join(tmpdir(), "recipes-build-test-"));
}

function collectHtmlFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectHtmlFiles(full));
    } else if (entry.name.endsWith(".html")) {
      results.push(full);
    }
  }
  return results;
}

test("buildSite generates complete static dist/ with valid search-index.json and .nojekyll", () => {
  const dir = makeTempDir();
  try {
    const outDir = path.join(dir, "dist");
    const db = openDb(DEFAULT_DB_PATH);
    let recipes;
    try {
      recipes = getAllRecipes(db);
    } finally {
      db.close();
    }

    const result = buildSite({ dbPath: DEFAULT_DB_PATH, outDir });

    assert.equal(result.recipeCount, recipes.length);
    assert.ok(recipes.length >= 4);
    assert.ok(existsSync(path.join(outDir, "index.html")));
    assert.ok(existsSync(path.join(outDir, ".nojekyll")));
    assert.ok(existsSync(path.join(outDir, "search-index.json")));
    assert.ok(existsSync(path.join(outDir, "styles", "reset.css")));
    assert.ok(existsSync(path.join(outDir, "styles", "styles.css")));
    assert.ok(existsSync(path.join(outDir, "client", "search-core.mjs")));
    assert.ok(existsSync(path.join(outDir, "client", "explore.js")));
    assert.ok(existsSync(path.join(outDir, "client", "recipe.js")));
    assert.ok(existsSync(path.join(outDir, "favicon.svg")));
    assert.ok(existsSync(path.join(outDir, "google632d87e6f444d7a9.html")));

    const recipePages = readdirSync(path.join(outDir, "recipes")).sort();
    const expectedPages = recipes.map((r) => `${r.slug}.html`).sort();
    assert.deepEqual(recipePages, expectedPages);

    const index = JSON.parse(
      readFileSync(path.join(outDir, "search-index.json"), "utf8"),
    );
    assert.equal(index.length, recipes.length);
    assert.ok(index.every((r) => typeof r.slug === "string" && Array.isArray(r.ingredients)));

    for (const recipe of recipes) {
      assert.ok(
        existsSync(path.join(outDir, "images", recipe.imagePath)),
        `Missing ${recipe.imagePath}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("no generated HTML contains root-absolute URLs and all local href/src targets exist in dist/", () => {
  const dir = makeTempDir();
  try {
    const outDir = path.join(dir, "dist");
    const result = buildSite({ dbPath: DEFAULT_DB_PATH, outDir });

    const htmlFiles = collectHtmlFiles(outDir).filter(
      (file) => !/^google[a-f0-9]+\.html$/i.test(path.basename(file)),
    );
    assert.equal(htmlFiles.length, result.recipeCount + 2 + result.roRecipeCount + 2);

    const attrRe = /\b(?:href|src)="([^"]+)"/g;
    for (const file of htmlFiles) {
      const html = readFileSync(file, "utf8");
      let match;
      while ((match = attrRe.exec(html)) !== null) {
        const ref = match[1];
        if (
          ref.startsWith("http://") ||
          ref.startsWith("https://") ||
          ref.startsWith("data:") ||
          ref.startsWith("#") ||
          ref.startsWith("mailto:")
        ) {
          continue;
        }
        assert.ok(
          !ref.startsWith("/"),
          `Root-absolute URL "${ref}" found in ${path.relative(outDir, file)}`,
        );

        const cleanRef = ref.split("#")[0].split("?")[0];
        if (!cleanRef) continue;
        const resolved = path.resolve(path.dirname(file), cleanRef);
        assert.ok(
          existsSync(resolved),
          `Broken local asset/link "${ref}" in ${path.relative(outDir, file)}`,
        );
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("escapes HTML entities safely and omits null optional specs without rendering null/NaN", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "test.sqlite");
    const outDir = path.join(dir, "dist");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    try {
      insertRecipe(db, {
        slug: "sweet-spicy-tacos",
        title: 'Sweet & <Spicy> "Tacos"',
        summary: 'Summary with <script>alert(1)</script> & "quotes"',
        description: 'Description with <b>bold</b> tag.',
        category: "Dinner",
        cuisine: null,
        prepMinutes: 10,
        cookMinutes: null,
        servings: "2 servings",
        calories: null,
        sourceUrl: "javascript:alert(1)",
        notes: "! Watch heat closely.\nRegular tip with <script>x</script>.",
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: 'Alt with "quotes" & <angle>',
        ingredients: [
          { text: '1 cup <fresh> herbs & "salt"', grams: null },
        ],
        steps: [{ title: "Step <1>", instruction: "Serve <hot> & fresh." }],
        tags: ["Test & Tag"],
      });
    } finally {
      db.close();
    }

    buildSite({ dbPath, outDir });

    const recipeHtml = readFileSync(
      path.join(outDir, "recipes", "sweet-spicy-tacos.html"),
      "utf8",
    );
    assert.ok(!recipeHtml.includes("<Spicy>"));
    assert.ok(!recipeHtml.includes("<script>alert(1)</script>"));
    assert.ok(!recipeHtml.includes("javascript:alert(1)"));
    assert.ok(recipeHtml.includes("Sweet &amp; &lt;Spicy&gt; &quot;Tacos&quot;"));
    assert.ok(recipeHtml.includes("&lt;fresh&gt; herbs &amp; &quot;salt&quot;"));
    assert.ok(recipeHtml.includes("notes-item--warning"));
    assert.ok(recipeHtml.includes("Watch heat closely."));
    assert.ok(recipeHtml.includes('data-unit-grams="1 cup &lt;fresh&gt; herbs &amp; &quot;salt&quot;"'));
    assert.ok(!recipeHtml.includes('data-unit-grams="null"'));
    assert.ok(!recipeHtml.includes("NaN"));
    assert.ok(!recipeHtml.includes(">null<"));

    const dlMatch = recipeHtml.match(/<dl[^>]*>([\s\S]*?)<\/dl>/);
    assert.ok(dlMatch, "Expected specifications <dl>");
    assert.ok(!dlMatch[1].includes("Calories"));
    assert.ok(!dlMatch[1].includes("Cuisine"));
    assert.ok(!dlMatch[1].includes("Cook Time"));
    assert.ok(!dlMatch[1].includes("Source"));

    const indexHtml = readFileSync(path.join(outDir, "index.html"), "utf8");
    assert.ok(!indexHtml.includes("<script>alert(1)</script>"));
    assert.ok(indexHtml.includes('id="parallax-stage"'));
    assert.ok(indexHtml.includes("Recipes by LBL"));
    assert.ok(indexHtml.includes('id="conversion-dialog"'));
    assert.ok(indexHtml.includes('id="quick-search-dialog"'));
    assert.ok(indexHtml.includes('closedby="any"'));

    const exploreHtml = readFileSync(path.join(outDir, "explore.html"), "utf8");
    assert.ok(!exploreHtml.includes("<script>alert(1)</script>"));
    assert.ok(exploreHtml.includes("site-brand__logo"));
    assert.ok(exploreHtml.includes("Recipes by LBL"));
    assert.ok(exploreHtml.includes('id="conversion-dialog"'));
    assert.ok(exploreHtml.includes('closedby="any"'));
    assert.ok(exploreHtml.includes("5 variations"));
    assert.ok(exploreHtml.includes("2 variations"));

    const parfaitHtml = readFileSync(
      path.join(outDir, "recipes", "classic-berry-parfait.html"),
      "utf8",
    );
    assert.ok(parfaitHtml.includes("data-variant-switcher"));
    assert.ok(parfaitHtml.includes('aria-current="page"'));
    assert.ok(parfaitHtml.includes("Tropical Mango"));
    assert.ok(parfaitHtml.includes('data-unit-toggle="grams"'));

    const scovergiHtml = readFileSync(
      path.join(outDir, "recipes", "scovergi-vegan-romanian-doughnuts.html"),
      "utf8",
    );
    assert.ok(!scovergiHtml.includes("youtu.be"));
    assert.ok(!scovergiHtml.includes("JamilaCuisine"));
    assert.ok(scovergiHtml.includes("Milk &amp; Eggs (Gogoși)"));

    const chickenStockHtml = readFileSync(
      path.join(outDir, "recipes", "basic-chicken-stock.html"),
      "utf8",
    );
    assert.ok(!chickenStockHtml.includes("Mozza"));

    const grilledCheeseHtml = readFileSync(
      path.join(outDir, "recipes", "classic-grilled-cheese-sandwich.html"),
      "utf8",
    );
    assert.ok(!grilledCheeseHtml.includes("frescocooks.com"));

    const pancakesHtml = readFileSync(
      path.join(outDir, "recipes", "pancakes.html"),
      "utf8",
    );
    assert.ok(!pancakesHtml.includes("data-variant-switcher"));
    assert.ok(pancakesHtml.includes("200 kcal / 100g"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildSite omits all third-party links and removed chef/cookbook attributions from seeded pages", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "clean-site.sqlite");
    const outDir = path.join(dir, "dist");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });
    buildSite({ dbPath, outDir });

    const htmlFiles = [
      path.join(outDir, "index.html"),
      path.join(outDir, "ro", "index.html"),
      ...readdirSync(path.join(outDir, "recipes"))
        .filter((f) => f.endsWith(".html"))
        .map((f) => path.join(outDir, "recipes", f)),
      ...readdirSync(path.join(outDir, "ro", "retete"))
        .filter((f) => f.endsWith(".html"))
        .map((f) => path.join(outDir, "ro", "retete", f)),
    ];

    for (const file of htmlFiles) {
      const html = readFileSync(file, "utf8");
      const externalAnchors = [...html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)].map(
        (m) => m[1],
      );
      assert.deepEqual(
        externalAnchors,
        [],
        `Unexpected external link in ${file}: ${externalAnchors.join(", ")}`,
      );
      assert.ok(
        !/\b(?:JamilaCuisine|Mozza)\b|youtu\.be|frescocooks\.com/i.test(html),
        `Removed attribution leaked into ${file}`,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildSite throws a descriptive error if a recipe references a missing image file", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "missing-img.sqlite");
    const outDir = path.join(dir, "dist");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    try {
      insertRecipe(db, {
        slug: "broken-image-recipe",
        title: "Broken Image",
        summary: "Test",
        description: "Test",
        category: "Dinner",
        imagePath: "does_not_exist.webp",
        imageAlt: "Missing",
        ingredients: ["Salt"],
        steps: [{ title: null, instruction: "Serve." }],
        tags: [],
      });
    } finally {
      db.close();
    }

    assert.throws(
      () => buildSite({ dbPath, outDir }),
      /does_not_exist\.webp/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildSite generates full Romanian edition under dist/ro/ with localized slugs, Grame (g) default, hreflang, and multilingual sitemap", () => {
  const dir = makeTempDir();
  try {
    const outDir = path.join(dir, "dist");
    const result = buildSite({ dbPath: DEFAULT_DB_PATH, outDir });

    assert.equal(result.roRecipeCount, result.recipeCount);
    assert.equal(result.roRecipeCount, 36);
    assert.ok(existsSync(path.join(outDir, "ro", "index.html")));
    assert.ok(existsSync(path.join(outDir, "ro", "exploreaza.html")));
    assert.ok(existsSync(path.join(outDir, "explore.html")));
    assert.ok(existsSync(path.join(outDir, "ro", "search-index.json")));

    const roPages = readdirSync(path.join(outDir, "ro", "retete"));
    assert.equal(roPages.length, 36);
    assert.ok(roPages.includes("scovergi-de-post.html"));
    assert.ok(roPages.includes("gogosi-pufoase-cu-lapte-oua-si-lamaie.html"));

    const roHome = readFileSync(path.join(outDir, "ro", "index.html"), "utf8");
    assert.ok(roHome.includes('<html lang="ro">'));
    assert.ok(roHome.includes("Recipes by LBL - Rețete testate acasă"));
    assert.ok(roHome.includes('id="parallax-stage"'));
    assert.ok(roHome.includes('href="../favicon.svg"'));
    assert.ok(roHome.includes('hreflang="en"'));
    assert.ok(roHome.includes('hreflang="ro"'));
    assert.ok(roHome.includes('hreflang="x-default"'));
    assert.ok(roHome.includes("data-lang-switch"));
    assert.ok(roHome.includes('aria-label="Schimbă în engleză"'));

    const roExplore = readFileSync(path.join(outDir, "ro", "exploreaza.html"), "utf8");
    assert.ok(roExplore.includes('<html lang="ro">'));
    assert.ok(roExplore.includes("Recipes by LBL — Explorează rețete"));
    assert.ok(roExplore.includes('href="../favicon.svg"'));
    assert.ok(roExplore.includes('hreflang="en"'));
    assert.ok(roExplore.includes('hreflang="ro"'));
    assert.ok(roExplore.includes('hreflang="x-default"'));
    assert.ok(roExplore.includes("data-lang-switch"));
    assert.ok(roExplore.includes('aria-label="Schimbă în engleză"'));
    assert.ok(!roExplore.includes('hreflang="en"\n            lang="en"'));

    const enHome = readFileSync(path.join(outDir, "index.html"), "utf8");
    assert.ok(enHome.includes('aria-label="Switch to Romanian"'));
    assert.ok(!enHome.includes('hreflang="ro"\n            lang="ro"'));

    const enExplore = readFileSync(path.join(outDir, "explore.html"), "utf8");
    assert.ok(enExplore.includes('aria-label="Switch to Romanian"'));
    assert.ok(!enExplore.includes('hreflang="ro"\n            lang="ro"'));

    const roScovergi = readFileSync(
      path.join(outDir, "ro", "retete", "scovergi-de-post.html"),
      "utf8",
    );
    assert.ok(roScovergi.includes('<html lang="ro">'));
    assert.ok(roScovergi.includes('data-default-unit="grams"'));
    assert.ok(roScovergi.includes('data-unit-toggle="grams"'));
    assert.match(roScovergi, /data-unit-toggle="grams"[\s\S]{0,60}aria-pressed="true"/);
    assert.ok(roScovergi.includes("../../images/scovergi-vegan-romanian-doughnuts.webp"));
    assert.ok(roScovergi.includes("../../recipes/scovergi-vegan-romanian-doughnuts.html"));
    assert.ok(roScovergi.includes("Recipes by LBL"));

    const enScovergi = readFileSync(
      path.join(outDir, "recipes", "scovergi-vegan-romanian-doughnuts.html"),
      "utf8",
    );
    assert.ok(enScovergi.includes("../ro/retete/scovergi-de-post.html"));
    assert.ok(enScovergi.includes('data-default-unit="original"'));

    const sitemap = readFileSync(path.join(outDir, "sitemap.xml"), "utf8");
    assert.ok(sitemap.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
    assert.ok(sitemap.includes("/ro/retete/scovergi-de-post.html"));
    assert.ok(sitemap.includes("/recipes/scovergi-vegan-romanian-doughnuts.html"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildSite omits untranslated new EN recipe from /ro/ and throws on partial child translations", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "partial-build.sqlite");
    const outDir = path.join(dir, "dist");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    let inserted;
    try {
      inserted = insertRecipe(db, {
        slug: "english-only-toast",
        title: "English Only Toast",
        summary: "Simple toast.",
        description: "Toast bread.",
        category: "Breakfast",
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Toast",
        ingredients: [{ text: "2 slices bread", grams: "60 g bread" }],
        steps: [{ title: null, instruction: "Toast." }],
        tags: ["Quick & Easy"],
      });
    } finally {
      db.close();
    }

    const res = buildSite({ dbPath, outDir });
    assert.equal(res.recipeCount, 37);
    assert.equal(res.roRecipeCount, 36);
    const enHtml = readFileSync(
      path.join(outDir, "recipes", "english-only-toast.html"),
      "utf8",
    );
    assert.ok(!enHtml.includes('hreflang="ro"'));
    assert.ok(!enHtml.includes("data-lang-switch"));

    // Now add partial RO translation (recipe_translations without ingredient_translations)
    const db2 = openDb(dbPath);
    try {
      upsertRecipeTranslation(db2, inserted.id, "ro", {
        slug: "paine-prajita-partial",
        title: "Pâine prăjită",
        summary: "Pâine simplă.",
        description: "Prăjește pâinea.",
        category: "Mic dejun",
        imageAlt: "Pâine",
      });
    } finally {
      db2.close();
    }

    assert.throws(
      () => buildSite({ dbPath, outDir }),
      /missing ro ingredient translation/i,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
