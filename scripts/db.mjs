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

function getAlternateSlugs(db, recipeId, canonicalSlug, activeLang) {
  const alternates = {};
  if (activeLang !== "en") {
    alternates.en = canonicalSlug;
  }
  const rows = db
    .prepare("SELECT lang, slug FROM recipe_translations WHERE recipe_id = ?")
    .all(recipeId);
  for (const row of rows) {
    if (row.lang !== activeLang) {
      alternates[row.lang] = row.slug;
    }
  }
  return alternates;
}

function hydrateRecipe(db, row, lang = "en") {
  const isDefault = lang === "en";
  const tr = isDefault
    ? null
    : db
        .prepare(
          "SELECT * FROM recipe_translations WHERE recipe_id = ? AND lang = ?",
        )
        .get(row.id, lang);

  if (!isDefault && !tr) {
    return null;
  }

  const ingredientItems = isDefault
    ? db
        .prepare(
          "SELECT item_text, item_text_grams FROM ingredients WHERE recipe_id = ? ORDER BY position ASC, id ASC",
        )
        .all(row.id)
        .map((r) => ({
          text: r.item_text,
          grams: r.item_text_grams ?? null,
        }))
    : db
        .prepare(
          `SELECT
             COALESCE(it.item_text, i.item_text) AS item_text,
             CASE
               WHEN it.ingredient_id IS NOT NULL THEN it.item_text_grams
               ELSE i.item_text_grams
             END AS item_text_grams
           FROM ingredients i
           LEFT JOIN ingredient_translations it
             ON it.ingredient_id = i.id AND it.lang = ?
           WHERE i.recipe_id = ?
           ORDER BY i.position ASC, i.id ASC`,
        )
        .all(lang, row.id)
        .map((r) => ({
          text: r.item_text,
          grams: r.item_text_grams ?? null,
        }));

  const ingredients = ingredientItems.map((i) => i.text);

  const steps = isDefault
    ? db
        .prepare(
          "SELECT title, instruction FROM steps WHERE recipe_id = ? ORDER BY position ASC, id ASC",
        )
        .all(row.id)
        .map((r) => ({
          title: r.title ?? null,
          instruction: r.instruction,
        }))
    : db
        .prepare(
          `SELECT
             CASE
               WHEN st.step_id IS NOT NULL THEN st.title
               ELSE s.title
             END AS title,
             COALESCE(st.instruction, s.instruction) AS instruction
           FROM steps s
           LEFT JOIN step_translations st
             ON st.step_id = s.id AND st.lang = ?
           WHERE s.recipe_id = ?
           ORDER BY s.position ASC, s.id ASC`,
        )
        .all(lang, row.id)
        .map((r) => ({
          title: r.title ?? null,
          instruction: r.instruction,
        }));

  const tags = isDefault
    ? db
        .prepare(
          `SELECT t.slug, t.name
           FROM tags t
           INNER JOIN recipe_tags rt ON rt.tag_id = t.id
           WHERE rt.recipe_id = ?
           ORDER BY t.name COLLATE NOCASE ASC, t.id ASC`,
        )
        .all(row.id)
        .map((r) => ({ slug: r.slug, name: r.name }))
    : db
        .prepare(
          `SELECT
             COALESCE(tt.slug, t.slug) AS slug,
             COALESCE(tt.name, t.name) AS name
           FROM tags t
           INNER JOIN recipe_tags rt ON rt.tag_id = t.id
           LEFT JOIN tag_translations tt
             ON tt.tag_id = t.id AND tt.lang = ?
           WHERE rt.recipe_id = ?
           ORDER BY COALESCE(tt.name, t.name) COLLATE NOCASE ASC, t.id ASC`,
        )
        .all(lang, row.id)
        .map((r) => ({ slug: r.slug, name: r.name }));

  const prepMinutes = row.prep_minutes ?? null;
  const cookMinutes = row.cook_minutes ?? null;
  const totalMinutes =
    prepMinutes === null && cookMinutes === null
      ? null
      : (prepMinutes ?? 0) + (cookMinutes ?? 0);

  return {
    id: row.id,
    lang,
    slug: isDefault ? row.slug : tr.slug,
    canonicalSlug: row.slug,
    canonicalCategory: row.category,
    alternateSlugs: getAlternateSlugs(db, row.id, row.slug, lang),
    title: isDefault ? row.title : tr.title,
    summary: isDefault ? row.summary : tr.summary,
    description: isDefault ? row.description : tr.description,
    category: isDefault ? row.category : tr.category,
    cuisine: isDefault ? (row.cuisine ?? null) : (tr.cuisine ?? null),
    difficulty: isDefault ? (row.difficulty ?? null) : (tr.difficulty ?? null),
    prepMinutes,
    cookMinutes,
    totalMinutes,
    servings: isDefault ? (row.servings ?? null) : (tr.servings ?? null),
    calories: row.calories ?? null,
    notes: isDefault ? (row.notes ?? null) : (tr.notes ?? null),
    sourceUrl: row.source_url ?? null,
    variantGroup: row.variant_group ?? null,
    variantGroupTitle: isDefault
      ? (row.variant_group_title ?? null)
      : (tr.variant_group_title ?? null),
    variantLabel: isDefault
      ? (row.variant_label ?? null)
      : (tr.variant_label ?? null),
    imagePath: row.image_path,
    imageAlt: isDefault ? row.image_alt : tr.image_alt,
    imageWidth: row.image_width,
    imageHeight: row.image_height,
    createdAt: row.created_at,
    ingredients,
    ingredientItems,
    steps,
    tags,
  };
}

export function getAllRecipes(db, { lang = "en" } = {}) {
  const rows =
    lang === "en"
      ? db
          .prepare("SELECT * FROM recipes ORDER BY created_at DESC, id DESC")
          .all()
      : db
          .prepare(
            `SELECT r.*
             FROM recipes r
             INNER JOIN recipe_translations rt
               ON rt.recipe_id = r.id AND rt.lang = ?
             ORDER BY r.created_at DESC, r.id DESC`,
          )
          .all(lang);
  return rows.map((row) => hydrateRecipe(db, row, lang)).filter(Boolean);
}

export function getRecipeBySlug(db, slug, { lang = "en" } = {}) {
  const row =
    lang === "en"
      ? db.prepare("SELECT * FROM recipes WHERE slug = ?").get(slug)
      : db
          .prepare(
            `SELECT r.*
             FROM recipes r
             INNER JOIN recipe_translations rt
               ON rt.recipe_id = r.id AND rt.lang = ?
             WHERE rt.slug = ?`,
          )
          .get(lang, slug);
  return row ? hydrateRecipe(db, row, lang) : null;
}

export function getAllCategories(db, { lang = "en" } = {}) {
  if (lang === "en") {
    return db
      .prepare(
        "SELECT DISTINCT category FROM recipes ORDER BY category COLLATE NOCASE ASC",
      )
      .all()
      .map((r) => r.category);
  }
  return db
    .prepare(
      `SELECT DISTINCT category
       FROM recipe_translations
       WHERE lang = ?
       ORDER BY category COLLATE NOCASE ASC`,
    )
    .all(lang)
    .map((r) => r.category);
}

export function getAllTags(db, { lang = "en" } = {}) {
  if (lang === "en") {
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
  return db
    .prepare(
      `SELECT
         COALESCE(tt.slug, t.slug) AS slug,
         COALESCE(tt.name, t.name) AS name,
         COUNT(rt.recipe_id) AS count
       FROM tags t
       INNER JOIN recipe_tags rt ON rt.tag_id = t.id
       INNER JOIN recipe_translations rtr
         ON rtr.recipe_id = rt.recipe_id AND rtr.lang = ?
       LEFT JOIN tag_translations tt
         ON tt.tag_id = t.id AND tt.lang = ?
       GROUP BY t.id
       HAVING count > 0
       ORDER BY COALESCE(tt.name, t.name) COLLATE NOCASE ASC`,
    )
    .all(lang, lang)
    .map((r) => ({ slug: r.slug, name: r.name, count: Number(r.count) }));
}

export function getRecipeVariants(db, recipe, { lang = "en" } = {}) {
  if (!recipe?.variantGroup) return [];
  const rows =
    lang === "en"
      ? db
          .prepare(
            "SELECT * FROM recipes WHERE variant_group = ? ORDER BY id ASC",
          )
          .all(recipe.variantGroup)
      : db
          .prepare(
            `SELECT r.*
             FROM recipes r
             INNER JOIN recipe_translations rt
               ON rt.recipe_id = r.id AND rt.lang = ?
             WHERE r.variant_group = ?
             ORDER BY r.id ASC`,
          )
          .all(lang, recipe.variantGroup);
  if (rows.length < 2) return [];
  return rows.map((row) => hydrateRecipe(db, row, lang)).filter(Boolean);
}

export function getRelatedRecipes(db, recipe, limit = 3, { lang = "en" } = {}) {
  const all = getAllRecipes(db, { lang }).filter((r) => {
    if (r.id === recipe.id || r.slug === recipe.slug) return false;
    if (recipe.variantGroup && r.variantGroup === recipe.variantGroup) {
      return false;
    }
    return true;
  });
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

export function assertCompleteTranslations(db, lang) {
  if (!lang || lang === "en") return;

  const missingIngredients = db
    .prepare(
      `SELECT r.slug, i.position
       FROM recipe_translations rt
       INNER JOIN recipes r ON r.id = rt.recipe_id
       INNER JOIN ingredients i ON i.recipe_id = r.id
       LEFT JOIN ingredient_translations it
         ON it.ingredient_id = i.id AND it.lang = rt.lang
       WHERE rt.lang = ? AND it.ingredient_id IS NULL
       ORDER BY r.id ASC, i.position ASC`,
    )
    .all(lang);
  if (missingIngredients.length > 0) {
    const sample = missingIngredients
      .slice(0, 5)
      .map((m) => `${m.slug}#${m.position}`)
      .join(", ");
    throw new Error(
      `Missing ${lang} ingredient translation(s) for translated recipe(s): ${sample}`,
    );
  }

  const missingSteps = db
    .prepare(
      `SELECT r.slug, s.position
       FROM recipe_translations rt
       INNER JOIN recipes r ON r.id = rt.recipe_id
       INNER JOIN steps s ON s.recipe_id = r.id
       LEFT JOIN step_translations st
         ON st.step_id = s.id AND st.lang = rt.lang
       WHERE rt.lang = ? AND st.step_id IS NULL
       ORDER BY r.id ASC, s.position ASC`,
    )
    .all(lang);
  if (missingSteps.length > 0) {
    const sample = missingSteps
      .slice(0, 5)
      .map((m) => `${m.slug}#${m.position}`)
      .join(", ");
    throw new Error(
      `Missing ${lang} step translation(s) for translated recipe(s): ${sample}`,
    );
  }

  const missingTags = db
    .prepare(
      `SELECT DISTINCT r.slug, t.slug AS tag_slug
       FROM recipe_translations rt
       INNER JOIN recipes r ON r.id = rt.recipe_id
       INNER JOIN recipe_tags rtg ON rtg.recipe_id = r.id
       INNER JOIN tags t ON t.id = rtg.tag_id
       LEFT JOIN tag_translations tt
         ON tt.tag_id = t.id AND tt.lang = rt.lang
       WHERE rt.lang = ? AND tt.tag_id IS NULL
       ORDER BY r.id ASC, t.slug ASC`,
    )
    .all(lang);
  if (missingTags.length > 0) {
    const sample = missingTags
      .slice(0, 5)
      .map((m) => `${m.slug}:${m.tag_slug}`)
      .join(", ");
    throw new Error(
      `Missing ${lang} tag translation(s) for translated recipe(s): ${sample}`,
    );
  }
}

export function upsertRecipeTranslation(db, recipeId, lang, input) {
  if (!lang || lang === "en") {
    throw new Error("Translation lang must be a non-empty non-default locale.");
  }
  const canonical = db
    .prepare("SELECT * FROM recipes WHERE id = ?")
    .get(recipeId);
  if (!canonical) {
    throw new Error(`Recipe id=${recipeId} does not exist.`);
  }

  const trSlug = input.slug || slugify(input.title);
  if (!trSlug) {
    throw new Error("Translated recipe slug cannot be empty.");
  }

  const canonicalIngredients = db
    .prepare(
      "SELECT id, position FROM ingredients WHERE recipe_id = ? ORDER BY position ASC, id ASC",
    )
    .all(recipeId);
  const canonicalSteps = db
    .prepare(
      "SELECT id, position FROM steps WHERE recipe_id = ? ORDER BY position ASC, id ASC",
    )
    .all(recipeId);

  if (
    Array.isArray(input.ingredients) &&
    input.ingredients.length !== canonicalIngredients.length
  ) {
    throw new Error(
      `Ingredient translation count (${input.ingredients.length}) must match canonical count (${canonicalIngredients.length}) for recipe "${canonical.slug}".`,
    );
  }
  if (
    Array.isArray(input.steps) &&
    input.steps.length !== canonicalSteps.length
  ) {
    throw new Error(
      `Step translation count (${input.steps.length}) must match canonical count (${canonicalSteps.length}) for recipe "${canonical.slug}".`,
    );
  }

  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO recipe_translations (
        recipe_id, lang, slug, title, summary, description, category,
        cuisine, difficulty, servings, notes, variant_group_title,
        variant_label, image_alt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(recipe_id, lang) DO UPDATE SET
        slug = excluded.slug,
        title = excluded.title,
        summary = excluded.summary,
        description = excluded.description,
        category = excluded.category,
        cuisine = excluded.cuisine,
        difficulty = excluded.difficulty,
        servings = excluded.servings,
        notes = excluded.notes,
        variant_group_title = excluded.variant_group_title,
        variant_label = excluded.variant_label,
        image_alt = excluded.image_alt`,
    ).run(
      recipeId,
      lang,
      trSlug,
      input.title,
      input.summary,
      input.description,
      input.category,
      input.cuisine ?? null,
      input.difficulty ?? null,
      input.servings ?? null,
      input.notes ?? null,
      input.variantGroupTitle ?? null,
      input.variantLabel ?? null,
      input.imageAlt,
    );

    if (Array.isArray(input.ingredients)) {
      const upsertIng = db.prepare(
        `INSERT INTO ingredient_translations (ingredient_id, lang, item_text, item_text_grams)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(ingredient_id, lang) DO UPDATE SET
           item_text = excluded.item_text,
           item_text_grams = excluded.item_text_grams`,
      );
      canonicalIngredients.forEach((ingRow, index) => {
        const item = input.ingredients[index];
        const normalized =
          typeof item === "string"
            ? { text: item, grams: null }
            : { text: item.text, grams: item.grams ?? null };
        upsertIng.run(ingRow.id, lang, normalized.text, normalized.grams);
      });
    }

    if (Array.isArray(input.steps)) {
      const upsertStep = db.prepare(
        `INSERT INTO step_translations (step_id, lang, title, instruction)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(step_id, lang) DO UPDATE SET
           title = excluded.title,
           instruction = excluded.instruction`,
      );
      canonicalSteps.forEach((stepRow, index) => {
        const step = input.steps[index];
        const normalized =
          typeof step === "string" ? { title: null, instruction: step } : step;
        upsertStep.run(
          stepRow.id,
          lang,
          normalized.title ?? null,
          normalized.instruction,
        );
      });
    }

    if (Array.isArray(input.tags)) {
      const findTag = db.prepare(
        "SELECT id FROM tags WHERE slug = ? OR lower(name) = lower(?)",
      );
      const upsertTag = db.prepare(
        `INSERT INTO tag_translations (tag_id, lang, slug, name)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(tag_id, lang) DO UPDATE SET
           slug = excluded.slug,
           name = excluded.name`,
      );
      for (const tagInput of input.tags) {
        const canonicalKey = tagInput.canonicalSlug || tagInput.canonicalName;
        if (!canonicalKey) continue;
        const tagRow = findTag.get(slugify(canonicalKey), canonicalKey);
        if (!tagRow) continue;
        const tagSlug = tagInput.slug || slugify(tagInput.name);
        upsertTag.run(tagRow.id, lang, tagSlug, tagInput.name);
      }
    }

    db.exec("COMMIT");
    return getRecipeBySlug(db, trSlug, { lang });
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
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
          slug, title, summary, description, category, cuisine, difficulty,
          prep_minutes, cook_minutes, servings, calories, notes, source_url,
          variant_group, variant_group_title, variant_label,
          image_path, image_alt, image_width, image_height, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        slug,
        input.title,
        input.summary,
        input.description,
        input.category,
        input.cuisine ?? null,
        input.difficulty ?? null,
        input.prepMinutes ?? null,
        input.cookMinutes ?? null,
        input.servings ?? null,
        input.calories ?? null,
        input.notes ?? null,
        input.sourceUrl ?? null,
        input.variantGroup ?? null,
        input.variantGroupTitle ?? null,
        input.variantLabel ?? null,
        input.imagePath,
        input.imageAlt,
        input.imageWidth ?? 1200,
        input.imageHeight ?? 896,
        createdAt,
      );

    const recipeId = Number(result.lastInsertRowid);

    const insertIngredient = db.prepare(
      "INSERT INTO ingredients (recipe_id, position, item_text, item_text_grams) VALUES (?, ?, ?, ?)",
    );
    (input.ingredients ?? []).forEach((item, index) => {
      const normalized =
        typeof item === "string"
          ? { text: item, grams: null }
          : { text: item.text, grams: item.grams ?? null };
      insertIngredient.run(
        recipeId,
        index + 1,
        normalized.text,
        normalized.grams,
      );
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
