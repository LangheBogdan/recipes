import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  DEFAULT_SCHEMA_PATH,
  DEFAULT_SEED_PATH,
  ROOT_DIR,
  getAllRecipes,
  openDb,
} from "../scripts/db.mjs";
import { seedDatabase } from "../scripts/db-seed.mjs";
import { createRecipeFromInput } from "../scripts/recipe-add.mjs";

function makeTempDir() {
  return mkdtempSync(path.join(tmpdir(), "recipes-add-test-"));
}

test("createRecipeFromInput inserts recipe, updates seed.sql, and rebuilds dist/", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "recipes.sqlite");
    const seedPath = path.join(dir, "seed.sql");
    const outDir = path.join(dir, "dist");
    const imagesDir = path.join(ROOT_DIR, "images");

    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    let initialCount;
    const beforeDb = openDb(dbPath);
    try {
      initialCount = getAllRecipes(beforeDb).length;
    } finally {
      beforeDb.close();
    }

    const created = createRecipeFromInput(
      {
        title: "Garlic Herb Flatbread",
        summary: "Warm skillet flatbread brushed with garlic butter.",
        description: "Soft yogurt flatbread cooked in a hot cast-iron skillet.",
        category: "Sides",
        cuisine: "Mediterranean",
        prepMinutes: 15,
        cookMinutes: 10,
        servings: "4 flatbreads",
        calories: 240,
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Warm skillet flatbread",
        tags: ["Quick & Easy", "Savory"],
        ingredients: ["250g flour", "150g Greek yogurt", "1 tsp salt"],
        steps: [
          { title: "Mix Dough", instruction: "Combine flour, yogurt, and salt." },
          { title: null, instruction: "Cook in a dry hot skillet for 2 minutes per side." },
        ],
      },
      { dbPath, seedPath, imagesDir, outDir, rebuild: true },
    );

    assert.equal(created.slug, "garlic-herb-flatbread");
    assert.ok(existsSync(seedPath));
    assert.ok(existsSync(path.join(outDir, "recipes", "garlic-herb-flatbread.html")));

    const rebuiltDbPath = path.join(dir, "rebuilt.sqlite");
    seedDatabase({
      dbPath: rebuiltDbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath,
    });

    const db1 = openDb(dbPath);
    const db2 = openDb(rebuiltDbPath);
    try {
      assert.equal(getAllRecipes(db1).length, initialCount + 1);
      assert.deepEqual(getAllRecipes(db1), getAllRecipes(db2));
    } finally {
      db1.close();
      db2.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects duplicate slug, missing image, empty ingredients/steps, and invalid negative time", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "recipes.sqlite");
    const seedPath = path.join(dir, "seed.sql");
    const imagesDir = path.join(ROOT_DIR, "images");

    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    let initialCount;
    const beforeDb = openDb(dbPath);
    try {
      initialCount = getAllRecipes(beforeDb).length;
    } finally {
      beforeDb.close();
    }

    const base = {
      title: "Valid Title",
      summary: "Summary",
      description: "Description",
      category: "Dinner",
      imagePath: "pancakes_in_skillet_and_plate.webp",
      imageAlt: "Dish",
      ingredients: ["Salt"],
      steps: [{ title: null, instruction: "Serve." }],
      tags: [],
    };

    assert.throws(
      () => createRecipeFromInput({ ...base, slug: "pancakes" }, { dbPath, seedPath, imagesDir, rebuild: false }),
      /already exists/i,
    );

    assert.throws(
      () => createRecipeFromInput({ ...base, imagePath: "nope.webp" }, { dbPath, seedPath, imagesDir, rebuild: false }),
      /nope\.webp/,
    );

    assert.throws(
      () => createRecipeFromInput({ ...base, ingredients: [] }, { dbPath, seedPath, imagesDir, rebuild: false }),
      /ingredient/i,
    );

    assert.throws(
      () => createRecipeFromInput({ ...base, steps: [] }, { dbPath, seedPath, imagesDir, rebuild: false }),
      /step/i,
    );

    assert.throws(
      () => createRecipeFromInput({ ...base, prepMinutes: -5 }, { dbPath, seedPath, imagesDir, rebuild: false }),
      /prepMinutes/i,
    );

    const db = openDb(dbPath);
    try {
      assert.equal(getAllRecipes(db).length, initialCount);
    } finally {
      db.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("parseStepLine preserves ratios and clock times without misparsing them as step titles", () => {
  const dir = makeTempDir();
  try {
    const dbPath = path.join(dir, "recipes.sqlite");
    const seedPath = path.join(dir, "seed.sql");
    const imagesDir = path.join(ROOT_DIR, "images");

    seedDatabase({
      dbPath,
      schemaPath: DEFAULT_SCHEMA_PATH,
      seedPath: DEFAULT_SEED_PATH,
    });

    const created = createRecipeFromInput(
      {
        title: "Honey Vinegar Glaze",
        summary: "Tangy glaze.",
        description: "Simple pantry glaze.",
        category: "Sauces",
        imagePath: "pancakes_in_skillet_and_plate.webp",
        imageAlt: "Glaze",
        ingredients: ["Honey", "Vinegar"],
        steps: [
          "Mix in a 1:2 ratio of honey to vinegar.",
          "Rest until 12:30 before baking.",
          "Simmer Slowly: Reduce for 5 minutes until glossy.",
        ],
        tags: [],
      },
      { dbPath, seedPath, imagesDir, rebuild: false },
    );

    assert.deepEqual(created.steps, [
      { title: null, instruction: "Mix in a 1:2 ratio of honey to vinegar." },
      { title: null, instruction: "Rest until 12:30 before baking." },
      { title: "Simmer Slowly", instruction: "Reduce for 5 minutes until glossy." },
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
