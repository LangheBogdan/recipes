import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, "..");
export const DEFAULT_DB_PATH = path.join(ROOT_DIR, "data", "recipes.sqlite");
export const DEFAULT_SCHEMA_PATH = path.join(ROOT_DIR, "data", "schema.sql");
export const DEFAULT_SEED_PATH = path.join(ROOT_DIR, "data", "seed.sql");

export function slugify(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function openDb(dbPath = DEFAULT_DB_PATH) {
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

function hydrateRecipe(db, row) {
  const ingredients = db
    .prepare(
      "SELECT item_text FROM ingredients WHERE recipe_id = ? ORDER BY position ASC, id ASC",
    )
    .all(row.id)
    .map((r) => r.item_text);

  const steps = db
    .prepare(
      "SELECT title, instruction FROM steps WHERE recipe_id = ? ORDER BY position ASC, id ASC",
    )
    .all(row.id)
    .map((r) => ({
      title: r.title ?? null,
      instruction: r.instruction,
    }));

  const tags = db
    .prepare(
      `SELECT t.slug, t.name
       FROM tags t
       INNER JOIN recipe_tags rt ON rt.tag_id = t.id
       WHERE rt.recipe_id = ?
       ORDER BY t.name COLLATE NOCASE ASC, t.id ASC`,
    )
    .all(row.id)
    .map((r) => ({ slug: r.slug, name: r.name }));

  const prepMinutes = row.prep_minutes ?? null;
  const cookMinutes = row.cook_minutes ?? null;
  const totalMinutes =
    prepMinutes === null && cookMinutes === null
      ? null
      : (prepMinutes ?? 0) + (cookMinutes ?? 0);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    category: row.category,
    cuisine: row.cuisine ?? null,
    prepMinutes,
    cookMinutes,
    totalMinutes,
    servings: row.servings ?? null,
    calories: row.calories ?? null,
    imagePath: row.image_path,
    imageAlt: row.image_alt,
    imageWidth: row.image_width,
    imageHeight: row.image_height,
    createdAt: row.created_at,
    ingredients,
    steps,
    tags,
  };
}

export function getAllRecipes(db) {
  const rows = db
    .prepare("SELECT * FROM recipes ORDER BY created_at DESC, id DESC")
    .all();
  return rows.map((row) => hydrateRecipe(db, row));
}

export function getRecipeBySlug(db, slug) {
  const row = db.prepare("SELECT * FROM recipes WHERE slug = ?").get(slug);
  return row ? hydrateRecipe(db, row) : null;
}

export function getAllCategories(db) {
  return db
    .prepare(
      "SELECT DISTINCT category FROM recipes ORDER BY category COLLATE NOCASE ASC",
    )
    .all()
    .map((r) => r.category);
}

export function getAllTags(db) {
  return db
    .prepare(
      `SELECT t.slug, t.name, COUNT(rt.recipe_id) AS count
       FROM tags t
       INNER JOIN recipe_tags rt ON rt.tag_id = t.id
       GROUP BY t.id
       HAVING count > 0
       ORDER BY t.name COLLATE NOCASE ASC`,
    )
    .all()
    .map((r) => ({ slug: r.slug, name: r.name, count: Number(r.count) }));
}

export function getRelatedRecipes(db, recipe, limit = 3) {
  const all = getAllRecipes(db).filter((r) => r.slug !== recipe.slug);
  const targetTagSlugs = new Set(recipe.tags.map((t) => t.slug));

  const scored = all.map((candidate) => {
    let score = 0;
    if (candidate.category === recipe.category) {
      score += 2;
    }
    for (const tag of candidate.tags) {
      if (targetTagSlugs.has(tag.slug)) {
        score += 3;
      }
    }
    return { candidate, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.candidate.createdAt !== a.candidate.createdAt) {
      return b.candidate.createdAt.localeCompare(a.candidate.createdAt);
    }
    return b.candidate.id - a.candidate.id;
  });

  return scored.slice(0, limit).map((s) => s.candidate);
}

export function insertRecipe(db, input) {
  const slug = input.slug || slugify(input.title);
  if (!slug) {
    throw new Error("Recipe slug cannot be empty.");
  }

  db.exec("BEGIN");
  try {
    const createdAt =
      input.createdAt ?? new Date().toISOString().replace("T", " ").slice(0, 19);

    const result = db
      .prepare(
        `INSERT INTO recipes (
          slug, title, summary, description, category, cuisine,
          prep_minutes, cook_minutes, servings, calories,
          image_path, image_alt, image_width, image_height, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        slug,
        input.title,
        input.summary,
        input.description,
        input.category,
        input.cuisine ?? null,
        input.prepMinutes ?? null,
        input.cookMinutes ?? null,
        input.servings ?? null,
        input.calories ?? null,
        input.imagePath,
        input.imageAlt,
        input.imageWidth ?? 1200,
        input.imageHeight ?? 896,
        createdAt,
      );

    const recipeId = Number(result.lastInsertRowid);

    const insertIngredient = db.prepare(
      "INSERT INTO ingredients (recipe_id, position, item_text) VALUES (?, ?, ?)",
    );
    (input.ingredients ?? []).forEach((item, index) => {
      insertIngredient.run(recipeId, index + 1, item);
    });

    const insertStep = db.prepare(
      "INSERT INTO steps (recipe_id, position, title, instruction) VALUES (?, ?, ?, ?)",
    );
    (input.steps ?? []).forEach((step, index) => {
      const normalized =
        typeof step === "string" ? { title: null, instruction: step } : step;
      insertStep.run(
        recipeId,
        index + 1,
        normalized.title ?? null,
        normalized.instruction,
      );
    });

    const findTag = db.prepare(
      "SELECT id FROM tags WHERE slug = ? OR lower(name) = lower(?)",
    );
    const insertTag = db.prepare("INSERT INTO tags (slug, name) VALUES (?, ?)");
    const linkTag = db.prepare(
      "INSERT OR IGNORE INTO recipe_tags (recipe_id, tag_id) VALUES (?, ?)",
    );

    const seenTagSlugs = new Set();
    for (const rawTag of input.tags ?? []) {
      const name = String(rawTag).trim();
      const tagSlug = slugify(name);
      if (!name || !tagSlug || seenTagSlugs.has(tagSlug)) continue;
      seenTagSlugs.add(tagSlug);

      let tagRow = findTag.get(tagSlug, name);
      if (!tagRow) {
        const tagRes = insertTag.run(tagSlug, name);
        tagRow = { id: Number(tagRes.lastInsertRowid) };
      }
      linkTag.run(recipeId, tagRow.id);
    }

    db.exec("COMMIT");
    return getRecipeBySlug(db, slug);
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
