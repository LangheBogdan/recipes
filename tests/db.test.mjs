import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  DEFAULT_DB_PATH,
  DEFAULT_SCHEMA_PATH,
  DEFAULT_SEED_PATH,
  openDb,
  getAllRecipes,
  getRecipeBySlug,
  getAllCategories,
  getAllTags,
  getRecipeVariants,
  getRelatedRecipes,
  insertRecipe,
  upsertRecipeTranslation,
  assertCompleteTranslations,
  slugify,
} from "../scripts/db.mjs";
import { seedDatabase } from "../scripts/db-seed.mjs";
import { dumpDatabase } from "../scripts/db-dump.mjs";

function makeTempDir() {
  return mkdtempSync(path.join(tmpdir(), "recipes-db-test-"));
}

test("schema and seed load all committed recipes accurately", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "recipes.sqlite");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    try {
      const recipes = getAllRecipes(db);
      assert.equal(recipes.length, 27);

      const slugs = recipes.map((r) => r.slug);
      for (const expectedSlug of [
        "blueberry-lime-mint-fizz",
        "creamed-spinach",
        "honey-glazed-chicken-thighs",
        "pancakes",
        "classic-berry-parfait",
        "fluffy-romanian-doughnuts-gogosi",
        "scovergi-vegan-romanian-doughnuts",
        "brown-bone-stock",
        "basic-chicken-stock",
      ]) {
        assert.ok(slugs.includes(expectedSlug), `Missing slug ${expectedSlug}`);
      }

      const pancakes = getRecipeBySlug(db, "pancakes");
      assert.ok(pancakes);
      assert.equal(pancakes.category, "Breakfast");
      assert.equal(pancakes.prepMinutes, 10);
      assert.equal(pancakes.cookMinutes, 15);
      assert.equal(pancakes.servings, "4 servings");
      assert.equal(pancakes.ingredients.length, 7);
      assert.equal(pancakes.steps.length, 5);
      assert.equal(pancakes.steps[0].title, "Mix Dry Ingredients");

      const chicken = getRecipeBySlug(db, "honey-glazed-chicken-thighs");
      assert.ok(chicken);
      assert.equal(chicken.category, "Dinner");
      assert.equal(chicken.cuisine, "Mediterranean");
      assert.equal(chicken.ingredients.length, 8);
      assert.equal(chicken.steps.length, 15);

      const fizz = getRecipeBySlug(db, "blueberry-lime-mint-fizz");
      assert.ok(fizz);
      assert.equal(fizz.category, "Drinks");
      assert.equal(fizz.ingredients.length, 5);
      assert.equal(fizz.steps.length, 5);

      const spinach = getRecipeBySlug(db, "creamed-spinach");
      assert.ok(spinach);
      assert.equal(spinach.category, "Sides");
      assert.equal(spinach.prepMinutes, 15);
      assert.equal(spinach.cookMinutes, 10);
      assert.equal(spinach.servings, "4 servings");
      assert.equal(spinach.ingredients.length, 7);
      assert.equal(spinach.steps.length, 3);
      assert.equal(spinach.imagePath, "creamed_spinach.webp");

      const categories = getAllCategories(db);
      for (const expectedCat of ["Breakfast", "Dinner", "Drinks", "Sides"]) {
        assert.ok(categories.includes(expectedCat), `Missing category ${expectedCat}`);
      }
      const tagNames = getAllTags(db).map((t) => t.name);
      assert.ok(tagNames.includes("Quick & Easy"));
      assert.ok(tagNames.includes("Sweet"));
      assert.ok(tagNames.includes("Roasted"));
      assert.ok(tagNames.includes("Vegetarian"));

      const related = getRelatedRecipes(db, pancakes, 3);
      assert.equal(related.length, 3);
      assert.ok(related.every((r) => r.slug !== pancakes.slug));
      assert.equal(related[0].category, "Breakfast");

      const berryParfait = getRecipeBySlug(db, "classic-berry-parfait");
      assert.ok(berryParfait);
      const parfaitVariants = getRecipeVariants(db, berryParfait);
      assert.equal(parfaitVariants.length, 5);
      const parfaitRelated = getRelatedRecipes(db, berryParfait, 3);
      assert.ok(
        parfaitRelated.every((r) => r.variantGroup !== "yogurt-parfait"),
        "Related recipes should exclude sibling variations already shown in switcher",
      );

      assert.equal(getRecipeVariants(db, pancakes).length, 0);
      assert.equal(
        getRecipeVariants(db, getRecipeBySlug(db, "fluffy-romanian-doughnuts-gogosi")).length,
        2,
      );
      assert.equal(
        getRecipeVariants(db, getRecipeBySlug(db, "brown-bone-stock")).length,
        2,
      );
      assert.ok(
        pancakes.ingredientItems.every((i) => typeof i.grams === "string" && i.grams.length > 0),
      );
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("enforces unique slug and cascades deletes on foreign keys", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "recipes.sqlite");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    try {
      assert.throws(() => {
        insertRecipe(db, {
          slug: "pancakes",
          title: "Duplicate Pancakes",
          summary: "Duplicate",
          description: "Duplicate",
          category: "Breakfast",
          imagePath: "pancakes_in_skillet_and_plate.webp",
          imageAlt: "Pancakes",
          ingredients: ["1 cup flour"],
          steps: [{ title: null, instruction: "Cook." }],
          tags: ["Sweet"],
        });
      });

      const pancakes = getRecipeBySlug(db, "pancakes");
      db.prepare("DELETE FROM recipes WHERE id = ?").run(pancakes.id);

      const ingCount = db
        .prepare("SELECT COUNT(*) AS c FROM ingredients WHERE recipe_id = ?")
        .get(pancakes.id).c;
      const stepCount = db
        .prepare("SELECT COUNT(*) AS c FROM steps WHERE recipe_id = ?")
        .get(pancakes.id).c;
      const tagLinkCount = db
        .prepare("SELECT COUNT(*) AS c FROM recipe_tags WHERE recipe_id = ?")
        .get(pancakes.id).c;

      assert.equal(ingCount, 0);
      assert.equal(stepCount, 0);
      assert.equal(tagLinkCount, 0);
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("db:dump and db:seed round-trip preserves SQL-special characters and Unicode", () => {
  const dir = makeTempDir();
  try {
    const dbPath1 = path.join(dir, "db1.sqlite");
    const dbPath2 = path.join(dir, "db2.sqlite");
    const dumpedSeedPath = path.join(dir, "dumped-seed.sql");

    seedDatabase({
      dbPath: dbPath1,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db1 = openDb(dbPath1);
    let expected;
    try {
      assert.equal(slugify("Grandma's Ciorbă & Cozonac"), "grandma-s-ciorba-cozonac");
      insertRecipe(db1, {
        slug: slugify("Grandma's Ciorbă & Cozonac"),
        title: "Grandma's Ciorbă & Cozonac",
        summary: "Warm comfort food with 'quotes' & diacritics: ș ț ă î â.",
        description: "Line one with 'single quotes'.\nLine two with ș, ț, ă, î, â.",
        category: "Dinner",
        cuisine: "Romanian",
        difficulty: "Medium",
        prepMinutes: 25,
        cookMinutes: 60,
        servings: "6 servings",
        calories: 180,
        notes: "! Don't boil.\nServe warm with 'fresh' bread.",
        sourceUrl: "https://example.com/grandma-recipe",
        variantGroup: "solo-group",
        variantGroupTitle: "Solo Group",
        variantLabel: "Classic",
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Grandma's dish",
        ingredients: [
          { text: "250g făină 'tip 000'\n(sifted)", grams: "Făină 'tip 000': 250 g" },
          { text: "Pinch of salt", grams: null },
        ],
        steps: [
          {
            title: "Prep 'Dough'",
            instruction: "Stir gently — don't boil.",
          },
        ],
        tags: ["Family's Best", "Și Dulce"],
      });

      expected = getAllRecipes(db1);
      dumpDatabase(db1, dumpedSeedPath);
    } finally {
      db1.close();
    }

    seedDatabase({
      dbPath: dbPath2,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: dumpedSeedPath,
    });

    const db2 = openDb(dbPath2);
    try {
      const actual = getAllRecipes(db2);
      assert.deepEqual(actual, expected);
      const solo = getRecipeBySlug(db2, "grandma-s-ciorba-cozonac");
      assert.equal(
        getRecipeVariants(db2, solo).length,
        0,
        "Single-recipe variant group should not return switcher variants",
      );
    } finally {
      db2.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("committed data/recipes.sqlite matches data/schema.sql + data/seed.sql with zero drift", () => {
  const dir = makeTempDir();
  try {
    const rebuiltPath = path.join(dir, "rebuilt.sqlite");
    seedDatabase({
      dbPath: rebuiltPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const committedDb = openDb(DEFAULT_DB_PATH);
    const rebuiltDb = openDb(rebuiltPath);
    try {
      assert.deepEqual(
        getAllRecipes(committedDb),
        getAllRecipes(rebuiltDb),
        "Run npm run db:dump to update seed.sql or npm run db:seed to rebuild recipes.sqlite",
      );
      assert.deepEqual(
        getAllRecipes(committedDb, { lang: "ro" }),
        getAllRecipes(rebuiltDb, { lang: "ro" }),
        "Romanian translations drifted between data/recipes.sqlite and data/seed.sql",
      );
      assert.equal(getAllRecipes(committedDb, { lang: "ro" }).length, 27);
    } finally {
      committedDb.close();
      rebuiltDb.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("translation tables hydrate Romanian recipes, exclude untranslated recipes, enforce UNIQUE(lang, slug), and cascade on delete", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "bilingual.sqlite");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    try {
      const r1 = insertRecipe(db, {
        slug: "test-doughnuts-en",
        title: "Test Doughnuts",
        summary: "Fluffy test doughnuts.",
        description: "Full English description.",
        category: "Desserts",
        cuisine: "Romanian",
        difficulty: "Medium",
        prepMinutes: 20,
        cookMinutes: 15,
        servings: "12 doughnuts",
        calories: 320,
        notes: "! Fry gently.\nDust with sugar.",
        variantGroup: "test-doughnuts",
        variantGroupTitle: "Test Doughnuts",
        variantLabel: "Classic",
        imagePath: "fluffy-romanian-doughnuts-gogosi.webp",
        imageAlt: "Plate of doughnuts",
        ingredients: [
          { text: "2 cups flour", grams: "250 g all-purpose flour" },
          { text: "1 lemon zest", grams: "1 lemon zest (5 g)" },
        ],
        steps: [
          { title: "Mix Dough", instruction: "Knead until smooth." },
          { title: "Fry", instruction: "Fry until golden." },
        ],
        tags: ["Sweet", "Vegetarian"],
      });

      const r2 = insertRecipe(db, {
        slug: "untranslated-soup-en",
        title: "Untranslated Soup",
        summary: "English only soup.",
        description: "No Romanian translation yet.",
        category: "Dinner",
        imagePath: "brown-bone-stock.webp",
        imageAlt: "Soup bowl",
        ingredients: [{ text: "1 cup stock", grams: "240 g stock" }],
        steps: [{ title: null, instruction: "Simmer." }],
        tags: ["Savory"],
      });

      upsertRecipeTranslation(db, r1.id, "ro", {
        slug: "gogosi-de-test",
        title: "Gogoși de test",
        summary: "Gogoși pufoase cu făină și lămâie.",
        description: "Descriere completă în română cu ă â î ș ț.",
        category: "Deserturi",
        cuisine: "Românească",
        difficulty: "Mediu",
        servings: "12 gogoși",
        notes: "! Prăjește la foc potrivit.\nPudrează cu zahăr.",
        variantGroupTitle: "Gogoși de test",
        variantLabel: "Clasic",
        imageAlt: "Farfurie cu gogoși",
        ingredients: [
          { text: "2 căni făină", grams: "250 g făină albă" },
          { text: "Coaja de la 1 lămâie", grams: "Coaja de la 1 lămâie (5 g)" },
        ],
        steps: [
          { title: "Frământă aluatul", instruction: "Frământă până devine elastic." },
          { title: "Prăjește", instruction: "Prăjește până devin aurii." },
        ],
        tags: [
          { canonicalSlug: "sweet", slug: "dulce", name: "Dulce" },
          { canonicalSlug: "vegetarian", slug: "vegetarian", name: "Vegetarian" },
        ],
      });

      const roRecipes = getAllRecipes(db, { lang: "ro" });
      assert.ok(roRecipes.some((r) => r.slug === "gogosi-de-test"));
      assert.ok(!roRecipes.some((r) => r.canonicalSlug === r2.slug));

      const roDoughnuts = getRecipeBySlug(db, "gogosi-de-test", { lang: "ro" });
      assert.ok(roDoughnuts);
      assert.equal(roDoughnuts.lang, "ro");
      assert.equal(roDoughnuts.title, "Gogoși de test");
      assert.equal(roDoughnuts.category, "Deserturi");
      assert.equal(roDoughnuts.canonicalSlug, "test-doughnuts-en");
      assert.equal(roDoughnuts.canonicalCategory, "Desserts");
      assert.deepEqual(roDoughnuts.alternateSlugs, { en: "test-doughnuts-en" });
      assert.equal(roDoughnuts.ingredientItems[0].grams, "250 g făină albă");
      assert.equal(roDoughnuts.steps[0].title, "Frământă aluatul");
      assert.deepEqual(
        roDoughnuts.tags.map((t) => t.name),
        ["Dulce", "Vegetarian"],
      );

      const enDoughnuts = getRecipeBySlug(db, "test-doughnuts-en", { lang: "en" });
      assert.equal(enDoughnuts.alternateSlugs.ro, "gogosi-de-test");

      const enUntranslated = getRecipeBySlug(db, "untranslated-soup-en", { lang: "en" });
      assert.equal(enUntranslated.alternateSlugs.ro, undefined);

      // UNIQUE(lang, slug) constraint
      assert.throws(() => {
        upsertRecipeTranslation(db, r2.id, "ro", {
          slug: "gogosi-de-test",
          title: "Duplicat",
          summary: "Duplicat",
          description: "Duplicat",
          category: "Cină",
          imageAlt: "Supă",
          ingredients: [{ text: "240 g supă", grams: "240 g supă" }],
          steps: [{ title: null, instruction: "Fierbe." }],
          tags: [{ canonicalSlug: "savory", slug: "sarat", name: "Sărat" }],
        });
      });

      // Cascade delete removes all translation rows
      db.prepare("DELETE FROM recipes WHERE id = ?").run(r1.id);
      assert.equal(
        db.prepare("SELECT COUNT(*) AS c FROM recipe_translations WHERE recipe_id = ?").get(r1.id).c,
        0,
      );
      assert.equal(
        db
          .prepare(
            "SELECT COUNT(*) AS c FROM ingredient_translations WHERE ingredient_id NOT IN (SELECT id FROM ingredients)",
          )
          .get().c,
        0,
      );
      assert.equal(
        db
          .prepare(
            "SELECT COUNT(*) AS c FROM step_translations WHERE step_id NOT IN (SELECT id FROM steps)",
          )
          .get().c,
        0,
      );
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("assertCompleteTranslations throws when a translated recipe is missing a child ingredient, step, or tag translation", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "partial.sqlite");
    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db = openDb(dbPath);
    try {
      const r1 = insertRecipe(db, {
        slug: "partial-check-en",
        title: "Partial Check",
        summary: "Summary",
        description: "Desc",
        category: "Snacks",
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Alt",
        ingredients: [{ text: "100 g oats", grams: "100 g oats" }],
        steps: [{ title: null, instruction: "Mix." }],
        tags: ["Quick & Easy"],
      });

      upsertRecipeTranslation(db, r1.id, "ro", {
        slug: "verificare-partiala",
        title: "Verificare parțială",
        summary: "Rezumat",
        description: "Descriere",
        category: "Gustări",
        imageAlt: "Alt RO",
        ingredients: [{ text: "100 g ovăz", grams: "100 g ovăz" }],
        steps: [{ title: null, instruction: "Amestecă." }],
        tags: [{ canonicalSlug: "quick-easy", slug: "rapid-si-usor", name: "Rapid și ușor" }],
      });

      assert.doesNotThrow(() => assertCompleteTranslations(db, "ro"));

      db.prepare(
        "INSERT INTO ingredients (recipe_id, position, item_text, item_text_grams) VALUES (?, 2, 'Pinch of salt', '1 g salt')",
      ).run(r1.id);

      assert.throws(
        () => assertCompleteTranslations(db, "ro"),
        /missing.*ingredient.*translation/i,
      );
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("dumpDatabase and seedDatabase round-trip preserves translation tables and Romanian diacritics", () => {
  const dir = makeTempDir();
  try {
    const dbPath1 = path.join(dir, "db1.sqlite");
    const dbPath2 = path.join(dir, "db2.sqlite");
    const dumpedSeedPath = path.join(dir, "dumped.sql");

    seedDatabase({
      dbPath: dbPath1,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const db1 = openDb(dbPath1);
    let expectedRo;
    try {
      const r = insertRecipe(db1, {
        slug: "diacritics-roundtrip-en",
        title: "Diacritics Roundtrip",
        summary: "Summary",
        description: "Desc",
        category: "Desserts",
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Alt",
        ingredients: [{ text: "1 cup flour", grams: "125 g flour" }],
        steps: [{ title: "Bake", instruction: "Bake well." }],
        tags: ["Sweet"],
      });
      upsertRecipeTranslation(db1, r.id, "ro", {
        slug: "gogosi-pufoase-roundtrip",
        title: "Gogoși pufoase — 'test'",
        summary: "Cu făină, lămâie și scorțișoară.",
        description: "Linia 1 cu ă â î ș ț.\nLinia 2 cu 'ghilimele'.",
        category: "Deserturi",
        imageAlt: "Gogoși calde",
        ingredients: [{ text: "1 cană făină", grams: "125 g făină" }],
        steps: [{ title: "Coacere", instruction: "Coace bine." }],
        tags: [{ canonicalSlug: "sweet", slug: "dulce", name: "Dulce" }],
      });

      expectedRo = getRecipeBySlug(db1, "gogosi-pufoase-roundtrip", { lang: "ro" });
      dumpDatabase(db1, dumpedSeedPath);
    } finally {
      db1.close();
    }

    seedDatabase({
      dbPath: dbPath2,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: dumpedSeedPath,
    });

    const db2 = openDb(dbPath2);
    try {
      const actualRo = getRecipeBySlug(db2, "gogosi-pufoase-roundtrip", { lang: "ro" });
      assert.deepEqual(actualRo, expectedRo);
    } finally {
      db2.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
