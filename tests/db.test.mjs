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
  getRelatedRecipes,
  insertRecipe,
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
      assert.ok(recipes.length >= 4);

      const slugs = recipes.map((r) => r.slug);
      for (const expectedSlug of [
        "blueberry-lime-mint-fizz",
        "creamed-spinach",
        "honey-glazed-chicken-thighs",
        "pancakes",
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
      assert.equal(related.length, Math.min(3, recipes.length - 1));
      assert.ok(related.every((r) => r.slug !== pancakes.slug));
      assert.equal(related[0].slug, "creamed-spinach");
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
        prepMinutes: 25,
        cookMinutes: 60,
        servings: "6 servings",
        calories: null,
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Grandma's dish",
        ingredients: ["250g făină 'tip 000'\n(sifted)"],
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
    } finally {
      committedDb.close();
      rebuiltDb.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
