PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  cuisine TEXT,
  difficulty TEXT,
  prep_minutes INTEGER,
  cook_minutes INTEGER,
  servings TEXT,
  calories INTEGER,
  notes TEXT,
  source_url TEXT,
  variant_group TEXT,
  variant_group_title TEXT,
  variant_label TEXT,
  image_path TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  image_width INTEGER NOT NULL DEFAULT 1200,
  image_height INTEGER NOT NULL DEFAULT 896,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_recipes_variant_group
  ON recipes (variant_group);

CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  item_text TEXT NOT NULL,
  item_text_grams TEXT
);

CREATE INDEX IF NOT EXISTS idx_ingredients_recipe_pos
  ON ingredients (recipe_id, position);

CREATE TABLE IF NOT EXISTS steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  title TEXT,
  instruction TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_steps_recipe_pos
  ON steps (recipe_id, position);

CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS recipe_tags (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (recipe_id, tag_id)
);

CREATE TABLE IF NOT EXISTS recipe_translations (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  cuisine TEXT,
  difficulty TEXT,
  servings TEXT,
  notes TEXT,
  variant_group_title TEXT,
  variant_label TEXT,
  image_alt TEXT NOT NULL,
  PRIMARY KEY (recipe_id, lang),
  UNIQUE (lang, slug)
);

CREATE TABLE IF NOT EXISTS ingredient_translations (
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  item_text TEXT NOT NULL,
  item_text_grams TEXT,
  PRIMARY KEY (ingredient_id, lang)
);

CREATE TABLE IF NOT EXISTS step_translations (
  step_id INTEGER NOT NULL REFERENCES steps(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  title TEXT,
  instruction TEXT NOT NULL,
  PRIMARY KEY (step_id, lang)
);

CREATE TABLE IF NOT EXISTS tag_translations (
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  lang TEXT NOT NULL,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  PRIMARY KEY (tag_id, lang),
  UNIQUE (lang, slug),
  UNIQUE (lang, name)
);
