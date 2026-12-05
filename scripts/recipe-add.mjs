import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as inputStream, stdout as outputStream } from "node:process";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_DB_PATH,
  DEFAULT_SEED_PATH,
  ROOT_DIR,
  getRecipeBySlug,
  insertRecipe,
  openDb,
  slugify,
  upsertRecipeTranslation,
} from "./db.mjs";
import { dumpDatabase } from "./db-dump.mjs";
import { buildSite } from "./build.mjs";

function parseOptionalNonNegativeInt(value, fieldName) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new Error(`Invalid ${fieldName}: must be a non-negative integer.`);
  }
  return num;
}

function requireNonEmpty(value, fieldName) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    throw new Error(`Missing required field "${fieldName}".`);
  }
  return trimmed;
}

function parseStepLine(line) {
  const trimmed = line.trim();
  const match = trimmed.match(/^([^:\d][^:]{0,39}):\s+(.+)$/);
  if (match) {
    const title = match[1].trim();
    const instruction = match[2].trim();
    if (title && instruction && !/\d$/.test(title)) {
      return { title, instruction };
    }
  }
  return { title: null, instruction: trimmed };
}

export function createRecipeFromInput(
  input,
  {
    dbPath = DEFAULT_DB_PATH,
    seedPath = DEFAULT_SEED_PATH,
    imagesDir = path.join(ROOT_DIR, "images"),
    outDir = path.join(ROOT_DIR, "dist"),
    rebuild = true,
  } = {},
) {
  const title = requireNonEmpty(input.title, "title");
  const slug = slugify(input.slug || title);
  if (!slug) {
    throw new Error("Could not derive a valid kebab-case slug from title.");
  }

  const summary = requireNonEmpty(input.summary, "summary");
  const description = requireNonEmpty(input.description, "description");
  const category = requireNonEmpty(input.category, "category");
  const imagePath = requireNonEmpty(input.imagePath, "imagePath");
  const imageAlt = requireNonEmpty(input.imageAlt, "imageAlt");

  const resolvedImagesDir = path.resolve(imagesDir);
  const resolvedImageFile = path.resolve(resolvedImagesDir, imagePath);
  if (
    !resolvedImageFile.startsWith(resolvedImagesDir + path.sep) ||
    !existsSync(resolvedImageFile)
  ) {
    throw new Error(
      `Image file "${imagePath}" was not found under ${imagesDir}.`,
    );
  }

  const prepMinutes = parseOptionalNonNegativeInt(
    input.prepMinutes,
    "prepMinutes",
  );
  const cookMinutes = parseOptionalNonNegativeInt(
    input.cookMinutes,
    "cookMinutes",
  );
  const calories = parseOptionalNonNegativeInt(input.calories, "calories");

  const ingredients = (input.ingredients ?? [])
    .map((item) => {
      if (typeof item === "string") {
        return { text: item.trim(), grams: null };
      }
      return {
        text: String(item?.text ?? "").trim(),
        grams: item?.grams ? String(item.grams).trim() : null,
      };
    })
    .filter((item) => item.text.length > 0);
  if (ingredients.length === 0) {
    throw new Error("At least one ingredient is required.");
  }

  const steps = (input.steps ?? [])
    .map((step) =>
      typeof step === "string"
        ? parseStepLine(step)
        : {
            title: step?.title ? String(step.title).trim() : null,
            instruction: String(step?.instruction ?? "").trim(),
          },
    )
    .filter((s) => s.instruction.length > 0);
  if (steps.length === 0) {
    throw new Error("At least one step is required.");
  }

  const tags = (input.tags ?? [])
    .map((t) => String(t).trim())
    .filter(Boolean);

  const db = openDb(dbPath);
  let created;
  try {
    if (getRecipeBySlug(db, slug)) {
      throw new Error(`A recipe with slug "${slug}" already exists.`);
    }

    created = insertRecipe(db, {
      slug,
      title,
      summary,
      description,
      category,
      cuisine: input.cuisine ? String(input.cuisine).trim() : null,
      difficulty: input.difficulty ? String(input.difficulty).trim() : null,
      prepMinutes,
      cookMinutes,
      servings: input.servings ? String(input.servings).trim() : null,
      calories,
      notes: input.notes ? String(input.notes).trim() : null,
      sourceUrl: input.sourceUrl ? String(input.sourceUrl).trim() : null,
      variantGroup: input.variantGroup ? String(input.variantGroup).trim() : null,
      variantGroupTitle: input.variantGroupTitle
        ? String(input.variantGroupTitle).trim()
        : null,
      variantLabel: input.variantLabel ? String(input.variantLabel).trim() : null,
      imagePath,
      imageAlt,
      imageWidth: input.imageWidth ?? 1200,
      imageHeight: input.imageHeight ?? 896,
      ingredients,
      steps,
      tags,
    });

    if (input.translations && typeof input.translations === "object") {
      for (const [lang, trInput] of Object.entries(input.translations)) {
        if (lang && lang !== "en" && trInput) {
          upsertRecipeTranslation(db, created.id, lang, trInput);
        }
      }
    }

    if (seedPath) {
      dumpDatabase(db, seedPath);
    }
  } finally {
    db.close();
  }

  if (rebuild) {
    buildSite({ dbPath, outDir, imagesDir });
  }

  return created;
}

async function runCli() {
  const rl = createInterface({ input: inputStream, output: outputStream });
  const imagesDir = path.join(ROOT_DIR, "images");
  const availableImages = existsSync(imagesDir) ? readdirSync(imagesDir).sort() : [];

  try {
    console.log("\nAdd a new recipe to data/recipes.sqlite\n");
    const title = await rl.question("Title: ");
    const defaultSlug = slugify(title);
    const slugInput = await rl.question(`Slug [${defaultSlug}]: `);
    const summary = await rl.question("Short 1-line summary: ");
    const description = await rl.question("Full description: ");
    const category = await rl.question("Category (e.g. Breakfast, Dinner, Drinks): ");
    const cuisine = await rl.question("Cuisine (optional): ");
    const prepMinutes = await rl.question("Prep time in minutes (optional): ");
    const cookMinutes = await rl.question("Cook time in minutes (optional): ");
    const servings = await rl.question("Servings (optional, e.g. 4 servings): ");
    const calories = await rl.question("Calories per serving (optional): ");

    if (availableImages.length > 0) {
      console.log(`Available images: ${availableImages.join(", ")}`);
    }
    const imagePath = await rl.question("Image filename in images/: ");
    const imageAlt = await rl.question("Image alt text: ");
    const tagsRaw = await rl.question("Tags (comma-separated, optional): ");

    console.log("Enter ingredients one per line (blank line to finish):");
    const ingredients = [];
    while (true) {
      const line = await rl.question(`  Ingredient ${ingredients.length + 1}: `);
      if (!line.trim()) break;
      ingredients.push(line.trim());
    }

    console.log(
      'Enter steps one per line, optional "Title: instruction" format (blank line to finish):',
    );
    const steps = [];
    while (true) {
      const line = await rl.question(`  Step ${steps.length + 1}: `);
      if (!line.trim()) break;
      steps.push(parseStepLine(line));
    }

    const created = createRecipeFromInput({
      title,
      slug: slugInput.trim() || defaultSlug,
      summary,
      description,
      category,
      cuisine: cuisine.trim() || null,
      prepMinutes: prepMinutes.trim() || null,
      cookMinutes: cookMinutes.trim() || null,
      servings: servings.trim() || null,
      calories: calories.trim() || null,
      imagePath,
      imageAlt,
      tags: tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      ingredients,
      steps,
    });

    console.log(
      `\nAdded "${created.title}" (${created.slug}), synced data/seed.sql, and rebuilt dist/.`,
    );
  } finally {
    rl.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli().catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exitCode = 1;
  });
}
