import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DEFAULT_DB_PATH, DEFAULT_SEED_PATH, openDb } from "./db.mjs";

function sqlLiteral(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);

  const str = String(value);
  if (!str.includes("\n") && !str.includes("\r")) {
    return `'${str.replace(/'/g, "''")}'`;
  }

  const parts = [];
  let buffer = "";
  for (const ch of str) {
    if (ch === "\n") {
      if (buffer) {
        parts.push(`'${buffer.replace(/'/g, "''")}'`);
        buffer = "";
      }
      parts.push("char(10)");
    } else if (ch === "\r") {
      if (buffer) {
        parts.push(`'${buffer.replace(/'/g, "''")}'`);
        buffer = "";
      }
      parts.push("char(13)");
    } else {
      buffer += ch;
    }
  }
  if (buffer) {
    parts.push(`'${buffer.replace(/'/g, "''")}'`);
  }
  return parts.join(" || ");
}

function buildInsertBlock(table, columns, rows) {
  if (rows.length === 0) return "";
  const values = rows.map(
    (row) => `  (${columns.map((col) => sqlLiteral(row[col])).join(", ")})`,
  );
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${values.join(",\n")};\n`;
}

export function dumpDatabase(db, seedPath) {
  const recipes = db.prepare("SELECT * FROM recipes ORDER BY id ASC").all();
  const ingredients = db
    .prepare("SELECT * FROM ingredients ORDER BY id ASC")
    .all();
  const steps = db.prepare("SELECT * FROM steps ORDER BY id ASC").all();
  const tags = db.prepare("SELECT * FROM tags ORDER BY id ASC").all();
  const recipeTags = db
    .prepare("SELECT * FROM recipe_tags ORDER BY recipe_id ASC, tag_id ASC")
    .all();
  const recipeTranslations = db
    .prepare(
      "SELECT * FROM recipe_translations ORDER BY recipe_id ASC, lang ASC",
    )
    .all();
  const ingredientTranslations = db
    .prepare(
      "SELECT * FROM ingredient_translations ORDER BY ingredient_id ASC, lang ASC",
    )
    .all();
  const stepTranslations = db
    .prepare("SELECT * FROM step_translations ORDER BY step_id ASC, lang ASC")
    .all();
  const tagTranslations = db
    .prepare("SELECT * FROM tag_translations ORDER BY tag_id ASC, lang ASC")
    .all();

  const sections = [
    "PRAGMA foreign_keys = ON;",
    "",
    "BEGIN TRANSACTION;",
    "",
    buildInsertBlock(
      "recipes",
      [
        "id",
        "slug",
        "title",
        "summary",
        "description",
        "category",
        "cuisine",
        "difficulty",
        "prep_minutes",
        "cook_minutes",
        "servings",
        "calories",
        "notes",
        "source_url",
        "variant_group",
        "variant_group_title",
        "variant_label",
        "image_path",
        "image_alt",
        "image_width",
        "image_height",
        "created_at",
      ],
      recipes,
    ),
    buildInsertBlock(
      "ingredients",
      ["id", "recipe_id", "position", "item_text", "item_text_grams"],
      ingredients,
    ),
    buildInsertBlock(
      "steps",
      ["id", "recipe_id", "position", "title", "instruction"],
      steps,
    ),
    buildInsertBlock("tags", ["id", "slug", "name"], tags),
    buildInsertBlock("recipe_tags", ["recipe_id", "tag_id"], recipeTags),
    buildInsertBlock(
      "recipe_translations",
      [
        "recipe_id",
        "lang",
        "slug",
        "title",
        "summary",
        "description",
        "category",
        "cuisine",
        "difficulty",
        "servings",
        "notes",
        "variant_group_title",
        "variant_label",
        "image_alt",
      ],
      recipeTranslations,
    ),
    buildInsertBlock(
      "ingredient_translations",
      ["ingredient_id", "lang", "item_text", "item_text_grams"],
      ingredientTranslations,
    ),
    buildInsertBlock(
      "step_translations",
      ["step_id", "lang", "title", "instruction"],
      stepTranslations,
    ),
    buildInsertBlock(
      "tag_translations",
      ["tag_id", "lang", "slug", "name"],
      tagTranslations,
    ),
    "COMMIT;",
    "",
  ];

  const sql = sections
    .filter((s, idx) => s !== "" || idx === 1 || idx === 3 || idx === sections.length - 1)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");

  if (seedPath) {
    writeFileSync(seedPath, sql, "utf8");
  }
  return sql;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const db = openDb(DEFAULT_DB_PATH);
  try {
    dumpDatabase(db, DEFAULT_SEED_PATH);
    console.log(`Dumped ${DEFAULT_DB_PATH} to ${DEFAULT_SEED_PATH}`);
  } finally {
    db.close();
  }
}
