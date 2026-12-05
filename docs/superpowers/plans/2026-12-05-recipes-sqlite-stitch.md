# Recipes by LBL — SQLite Static Site & Stitch Hearth Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fast, static, interactive personal recipe site (`Explore` homepage with instant search/filtering + uniform `Recipe Card` detail pages) generated from a local SQLite database (`node:sqlite`), styled from Stitch's `Hearth` `DESIGN.md`, and deployed free to GitHub Pages.

**Architecture:** Plain HTML, CSS custom properties (mapped 1:1 from `DESIGN.md`), and zero-dependency Vanilla ES modules on the client, built from `data/recipes.sqlite` by lightweight Node.js scripts using built-in `node:sqlite` and `node:test`. Output is a self-contained static `dist/` directory with relative paths, pre-rendered HTML cards for progressive enhancement, and `search-index.json` for instant client-side filtering.

**Tech Stack:** Node.js `>=22.13.0` (`node:sqlite`, `node:test`, `node:http`, `node:readline/promises`), SQLite, Vanilla HTML/CSS/JS, `@google/design.md` (`0.4.0`), Prettier (`3.10.1`), GitHub Actions (GitHub Pages).

**Spec:** [2026-12-05-recipes-sqlite-stitch-design.md](file:///home/bogdan/.gemini/antigravity/worktrees/recipes/recipes_sqlite_mcp_stitch/docs/superpowers/specs/2026-12-05-recipes-sqlite-stitch-design.md)

## Global Constraints

- Node.js runtime `>=22.13.0` (local `v26.13.0`; CI pinned to Node `24` LTS); built-in `node:sqlite` and `node:test` only — **zero runtime npm dependencies** (`dependencies` must stay empty/absent).
- Zero frontend frameworks, zero CSS build tools (no Tailwind compiler), zero cloned reference repositories (`~/Personal/the_one_weird_git/AGENTS.md` catalog policy).
- All code, file/branch names, schema identifiers, comments, CLI prompts, commit messages, and UI copy in English.
- All generated HTML links, scripts, stylesheets, images, and `search-index.json` fetches must use **relative paths** (`./` on `dist/index.html`, `../` on `dist/recipes/<slug>.html`) so `dist/` works at `/recipes/` on GitHub Pages and `/` on Firebase Hosting/local dev.
- Reuse the 3 existing `.webp` photos in `images/` verbatim; keep Stitch remote project (`projects/9472181132594525846`) strictly read-only; never commit API keys or MCP credentials.
- `DESIGN.md` must pass `npm run design:lint` (`designmd lint DESIGN.md`) with `0` errors.

## Review Focus

1. **HTML/XSS escaping in generated pages (Task 4):** Recipe text with `&`, `<`, `>`, or `"` (e.g. `1 kg mixed chicken thighs & drumsticks` already in the existing chicken recipe, or quotes in `alt` text) must be HTML-escaped everywhere without breaking rendering or attribute boundaries.
2. **SQL-special characters across `db:dump` → `db:seed` round-trip (Task 2):** Single quotes (`Grandma's`), newlines, and Unicode/Romanian diacritics (`ș`, `ț`, `ă`, `î`, `â`) must serialize safely to `data/seed.sql` and restore identically via `db:seed` with zero drift.
3. **Null optional recipe fields in sorting and templates (Task 3 & Task 4):** Nullable `prep_minutes`, `cook_minutes`, `cuisine`, `servings`, and `calories` must never display `null`/`NaN`, must omit empty rows from the specs `<dl>`, and must sort after timed recipes under `Quickest`.
4. **Relative-path & asset integrity for GitHub Pages subpath (Task 4):** No generated HTML file may contain root-absolute `href="/` or `src="/` URLs, and every referenced local stylesheet, script, image, and recipe link must exist inside `dist/`.
5. **Diacritic, whitespace, and punctuation safety in instant search (Task 3):** Queries with diacritics (`lămâie`), mixed case, extra spaces, or regex metacharacters (`1/4`, `(semi-skimmed)`, `+`, `*`, `?`) must filter safely via literal normalized substring matching without throwing.

## File Structure

- `DESIGN.md` — Hearth visual contract adapted to *Recipes by LBL*, validated by `@google/design.md`.
- `data/schema.sql`, `data/seed.sql`, `data/recipes.sqlite` — Relational SQLite schema, deterministic SQL dump/seed, and committed SQLite database.
- `scripts/db.mjs` — Shared `node:sqlite` connection, query helpers, slug helper, and transactional insert.
- `scripts/db-seed.mjs`, `scripts/db-dump.mjs` — Deterministic DB rebuild from SQL and SQL export from DB.
- `scripts/recipe-add.mjs` — Interactive terminal CLI + testable helper to insert recipes, sync `seed.sql`, and rebuild `dist/`.
- `scripts/build.mjs`, `scripts/dev.mjs` — Static site builder (`dist/`) and local `node:http` preview server.
- `src/styles/reset.css`, `src/styles/styles.css` — Modern reset + Hearth CSS custom properties, responsive layouts, and `@media print`.
- `src/templates/icons.mjs`, `src/templates/layout.mjs`, `src/templates/explore.mjs`, `src/templates/recipe.mjs` — Escaped HTML template modules.
- `src/client/search-core.mjs` — Pure ES module for normalization, multi-token search, ranking, filtering, sorting, and URL param state (shared by browser and `node:test`).
- `src/client/explore.js`, `src/client/recipe.js` — Progressive-enhancement browser scripts for Explore and Recipe Card pages.
- `tests/` — Built-in `node:test` suites (`design.test.mjs`, `db.test.mjs`, `search.test.mjs`, `build.test.mjs`, `recipe-add.test.mjs`).
- `.github/workflows/deploy-pages.yml`, `README.md` — Automated GitHub Pages deployment and project documentation.

---

### Task 1: Design System (`DESIGN.md`) & Package Tooling

**Files:**
- Create: `DESIGN.md`
- Modify: `package.json`
- Test: `tests/design.test.mjs`

**Interfaces:**
- Consumes: Stitch `Hearth` design tokens (recorded verbatim in Spec Section 6).
- Produces:
  - `DESIGN.md` at repo root with Hearth YAML tokens (`colors`, `typography`, `spacing`, `rounded`, `motion`, `components`) and prose sections in canonical spec order.
  - `package.json` with `"type": "module"`, `"engines": { "node": ">=22.13.0" }`, `devDependencies: { "@google/design.md": "0.4.0", "prettier": "3.10.1" }`, and scripts `design:lint`, `db:seed`, `db:dump`, `recipe:add`, `build`, `dev`, `test`.

- [ ] **Step 1: Update `package.json` and install `@google/design.md`**

Update `package.json` to ESM (`"type": "module"`), `"engines": { "node": ">=22.13.0" }`, scripts (`design:lint`: `"designmd lint DESIGN.md"`, `db:seed`: `"node scripts/db-seed.mjs"`, `db:dump`: `"node scripts/db-dump.mjs"`, `recipe:add`: `"node scripts/recipe-add.mjs"`, `build`: `"node scripts/build.mjs"`, `dev`: `"node scripts/dev.mjs"`, `test`: `"node --test tests/*.test.mjs"`), and install devDependency `@google/design.md@0.4.0` (no runtime `dependencies`).

Run: `npm install --save-dev @google/design.md@0.4.0`
Expected: `package-lock.json` updated, `npx designmd --help` succeeds.

- [ ] **Step 2: Write the failing test in `tests/design.test.mjs`**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

test("DESIGN.md passes @google/design.md lint with 0 errors and Hearth tokens", () => {
  const md = readFileSync("DESIGN.md", "utf8");
  assert.match(md, /name:\s*"?Hearth/);
  assert.match(md, /#7D2B00/i);
  assert.match(md, /#FAF4EB/i);
  assert.match(md, /Fraunces/);
  assert.match(md, /DM Sans/);
  assert.doesNotMatch(md, /50,?000\+?\s+community/i);

  const output = execFileSync("npx", ["designmd", "lint", "--format", "json", "DESIGN.md"], {
    encoding: "utf8",
  });
  const report = JSON.parse(output);
  assert.equal(report.summary.errors, 0, JSON.stringify(report.findings, null, 2));
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test tests/design.test.mjs`
Expected: FAIL with `ENOENT: no such file or directory, open 'DESIGN.md'`.

- [ ] **Step 4: Author `DESIGN.md` from Stitch Hearth tokens adapted for *Recipes by LBL***

Create `DESIGN.md` using the canonical section order from `LangheBogdan/design.md` (`Overview`, `Colors`, `Typography`, `Layout & Spacing`, `Elevation & Depth`, `Shapes`, `Motion & Micro-interaction`, `Voice & Content Strategy`, `Components`, `Do's and Don'ts`).
- Include exact Hearth YAML tokens from Spec Section 6 (`primary: "#7D2B00"`, `on-primary: "#FFFCF6"`, `primary-soft: "#FAE4DC"`, `on-primary-soft: "#2D201B"`, `secondary: "#007B76"`, `on-secondary: "#FFFCF6"`, `tertiary: "#388B88"`, `on-tertiary: "#161515"`, `background: "#FAF4EB"`, `on-background: "#2D201B"`, `surface: "#FFFDF9"`, `on-surface: "#2D201B"`, `surface-2: "#F2ECE1"`, `on-surface-2: "#2D201B"`, `ink: "#2D201B"`, `ink-2: "#67635C"`, `line: "#DFD9D0"`, `inverse: "#572B1A"`, `on-inverse: "#FFFCF6"`, `success: "#217B44"`, `on-success: "#FFFCF6"`, `warning: "#AB6C00"`, `on-warning: "#0E0D0D"`, `danger: "#BE423F"`, `on-danger: "#FFFCF6"`), typography (`Fraunces` + `DM Sans`), spacing (`xs`–`3xl`), rounded (`sm`–`full`), motion (`state-change`, `surface-enter`), and `components` definitions referencing the color tokens (for WCAG AA contrast checks and no orphaned-token/broken-ref errors).
- Tailor prose to *Recipes by LBL* (personal culinary journal, no community/review/newsletter references) and include explicit `Do's and Don'ts` (no glassmorphism, no heavy drop shadows, no dead mockup buttons, honor `prefers-reduced-motion`).

- [ ] **Step 5: Run lint and test to verify they pass**

Run: `npm run design:lint && node --test tests/design.test.mjs`
Expected: `summary.errors === 0` and test PASS.

- [ ] **Step 6: Commit**

```bash
git add DESIGN.md package.json package-lock.json tests/design.test.mjs
git commit -m "feat: add Hearth DESIGN.md and design lint tooling"
```

---

### Task 2: SQLite Schema, Seed Migration & Sync Tooling

**Files:**
- Create: `data/schema.sql`
- Create: `data/seed.sql`
- Create: `data/recipes.sqlite`
- Create: `scripts/db.mjs`
- Create: `scripts/db-seed.mjs`
- Create: `scripts/db-dump.mjs`
- Test: `tests/db.test.mjs`

**Interfaces:**
- Consumes: Existing recipe content from `recipes/pancakes.html`, `recipes/honey_glazed_chicken_thighs_baking.html`, `recipes/blueberry_lime_mint_fizz.html` and image filenames in `images/`.
- Produces (`scripts/db.mjs`):
  - `DEFAULT_DB_PATH`, `DEFAULT_SCHEMA_PATH`, `DEFAULT_SEED_PATH` (resolved relative to repo root via `import.meta.url`).
  - `slugify(text: string): string` — lowercase ASCII kebab-case (strips diacritics via NFD, replaces non-alphanumerics with `-`, trims leading/trailing `-`).
  - `openDb(dbPath?: string): DatabaseSync` — opens SQLite DB and executes `PRAGMA foreign_keys = ON`.
  - `getAllRecipes(db: DatabaseSync): RecipeRecord[]` — returns recipes ordered by `created_at DESC, id DESC`, each hydrated with `ingredients: string[]`, `steps: { title: string | null, instruction: string }[]`, and `tags: { slug: string, name: string }[]`.
  - `getRecipeBySlug(db: DatabaseSync, slug: string): RecipeRecord | null`.
  - `getAllCategories(db: DatabaseSync): string[]` — distinct sorted categories.
  - `getAllTags(db: DatabaseSync): { slug: string, name: string, count: number }[]` — distinct tags present on ≥1 recipe, sorted by name.
  - `getRelatedRecipes(db: DatabaseSync, recipe: RecipeRecord, limit?: number): RecipeRecord[]` — up to `limit` (default `3`) other recipes prioritizing shared category/tags, then newest.
  - `insertRecipe(db: DatabaseSync, input: NewRecipeInput): RecipeRecord` — inserts into `recipes`, `ingredients`, `steps`, `tags`, `recipe_tags` inside a transaction (`BEGIN` / `COMMIT` / `ROLLBACK`).
- Produces (`scripts/db-seed.mjs`): `seedDatabase({ dbPath, schemaPath, seedPath }): void`.
- Produces (`scripts/db-dump.mjs`): `dumpDatabase(db: DatabaseSync, seedPath?: string): string` (returns deterministic SQL text and writes to `seedPath` if provided).

- [ ] **Step 1: Write the failing test in `tests/db.test.mjs`**

Tests to include:
1. `schema and seed migrate all 3 existing recipes accurately` — seeds into a temp `.sqlite` file, asserts 3 recipes (`pancakes`, `honey-glazed-chicken-thighs`, `blueberry-lime-mint-fizz`), verifies exact ingredient counts (`7`, `8`, `5`) and step counts (`5`, `15`, `5`), verifies `Pancakes` step 1 has `title: "Mix Dry Ingredients"`, verifies categories (`Breakfast`, `Dinner`, `Drinks`), tags, and `getRelatedRecipes` excludes the current recipe and returns 2 others.
2. `enforces unique slug and cascades deletes on foreign keys` — inserting duplicate `slug` throws; deleting a recipe removes its `ingredients`, `steps`, and `recipe_tags` rows.
3. `db:dump and db:seed round-trip preserves SQL-special characters and Unicode (Review Focus #2)` — inserts a recipe with title `"Grandma's Ciorbă & Cozonac"`, ingredient `"250g făină 'tip 000'\n(sifted)"`, step `"Stir gently — don't boil."`, dumps to temp `seed.sql`, seeds into a second temp DB, and asserts deep equality of `getAllRecipes(db1)` vs `getAllRecipes(db2)`.
4. `committed data/recipes.sqlite matches data/schema.sql + data/seed.sql with zero drift` — seeds a fresh temp DB from `data/schema.sql` + `data/seed.sql`, compares `getAllRecipes` against `data/recipes.sqlite`, and fails with message `"Run npm run db:dump to update seed.sql or npm run db:seed to rebuild recipes.sqlite"` on any mismatch.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/db.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `scripts/db.mjs`).

- [ ] **Step 3: Create `data/schema.sql` and `data/seed.sql`**

- `data/schema.sql`: `PRAGMA foreign_keys = ON;` and `CREATE TABLE` DDL for `recipes`, `ingredients`, `steps`, `tags`, `recipe_tags` with exact column names/types from Spec Section 5, `ON DELETE CASCADE`, and indexes on `ingredients(recipe_id, position)` and `steps(recipe_id, position)`.
- `data/seed.sql`: deterministic SQL inserting the 3 migrated recipes verbatim from `recipes/*.html` with exact spec metadata (`Pancakes`: Breakfast, prep 10, cook 15, `4 servings`, tags `Quick & Easy`, `Sweet`; `Honey Glazed Chicken Thighs`: Dinner, Mediterranean, prep 15, cook 55, `4 servings`, tags `Roasted`, `Savory`; `Blueberry Lime Mint Fizz`: Drinks, prep 5, cook 0, `2 glasses`, tags `Quick & Easy`, `Refreshing`, `No-Cook`), explicit `id`s and deterministic ISO `created_at` timestamps so dumps/rebuilds are stable.

- [ ] **Step 4: Implement `scripts/db.mjs`, `scripts/db-seed.mjs`, and `scripts/db-dump.mjs`**

- `scripts/db.mjs`: implement all exported functions listed in Interfaces using `DatabaseSync` from `node:sqlite`. Use explicit `BEGIN` / `COMMIT` / `ROLLBACK` around `insertRecipe`.
- `scripts/db-seed.mjs`: `seedDatabase` removes existing target `.sqlite` file (if present), opens a fresh `DatabaseSync`, executes `schema.sql` and `seed.sql`. Runs automatically when invoked as CLI (`process.argv[1] === fileURLToPath(import.meta.url)`).
- `scripts/db-dump.mjs`: `dumpDatabase` escapes SQL strings by doubling `'` and converting newlines safely via `char(10)` concatenation (or `replace(...)`) so multi-line strings round-trip losslessly; exports rows ordered by `id` across `recipes`, `ingredients`, `steps`, `tags`, `recipe_tags`. Runs automatically when invoked as CLI.
- Generate `data/recipes.sqlite` by running `npm run db:seed`, then run `npm run db:dump` and `npm run db:seed` to guarantee exact canonical formatting.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm run db:seed && node --test tests/db.test.mjs`
Expected: All 4 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add data/schema.sql data/seed.sql data/recipes.sqlite scripts/db.mjs scripts/db-seed.mjs scripts/db-dump.mjs tests/db.test.mjs
git commit -m "feat: add SQLite schema, recipe migration seed, and DB sync scripts"
```

---

### Task 3: Client Search & Filtering Engine (`search-core.mjs`, `explore.js`, `recipe.js`)

**Files:**
- Create: `src/client/search-core.mjs`
- Create: `src/client/explore.js`
- Create: `src/client/recipe.js`
- Test: `tests/search.test.mjs`

**Interfaces:**
- Consumes: `search-index.json` item shape:
  ```js
  {
    slug: string,
    title: string,
    summary: string,
    category: string,
    cuisine: string | null,
    prepMinutes: number | null,
    cookMinutes: number | null,
    totalMinutes: number | null,
    servings: string | null,
    calories: number | null,
    tags: { slug: string, name: string }[],
    ingredients: string[],
    createdAt: string
  }
  ```
- Produces (`src/client/search-core.mjs`):
  - `normalizeText(value: string): string` — lowercase, `NFD` diacritic strip, collapsed whitespace.
  - `tokenizeQuery(query: string): string[]` — normalized non-empty whitespace-delimited tokens.
  - `scoreRecipe(recipe, tokens: string[]): number` — returns `0` if any token does not match (multi-token `AND`), otherwise positive relevance score weighted by: title prefix (`100`) > title word/substring (`60`) > tag/category/cuisine (`40`) > ingredient (`25`) > summary (`10`).
  - `filterAndSortRecipes(recipes, state: { query?: string, category?: string, tag?: string, sort?: "relevance" | "newest" | "title-asc" | "quickest" }): RecipeIndexItem[]` — applies category filter, single-select tag filter, multi-token search, and sort precedence (when query non-empty & `sort === "relevance"`, ranks by `score DESC`, tiebreak `newest`; explicit `newest` / `title-asc` / `quickest` always overrides relevance; in `quickest`, recipes with `totalMinutes == null` sort last).
  - `parseExploreParams(search: string): { query: string, category: string, tag: string, sort: string, explicitSort: boolean }`.
  - `buildExploreSearch(state): string` — serializes only non-default params (`?q=...&category=...&tag=...&sort=...`).
- Produces (`src/client/explore.js`, `src/client/recipe.js`): browser entry modules mounted via `<script type="module" src="..."></script>` using `data-*` hooks defined with Task 4.

- [ ] **Step 1: Write the failing test in `tests/search.test.mjs`**

Tests to include:
1. `normalizes diacritics, case, and punctuation safely (Review Focus #5)` — verifies `normalizeText("Lămâie & Mentă")` === `"lamaie & menta"`, and querying `"1/4 (semi-skimmed) + * ?"` matches without throwing; querying `"pistachios"` matches `honey-glazed-chicken-thighs` by ingredient; multi-token `"orange honey"` matches only chicken thighs.
2. `ranks matches by priority (title prefix > title substring > tag/category > ingredient > summary)` — constructs fixture items hitting each tier for token `"lime"` and asserts exact rank order.
3. `composes category select, single-select tag chip, and search query` — verifies filtering by `category: "Drinks"` + `tag: "quick-and-easy"` + `query: "mint"`.
4. `honors relevance vs explicit sort precedence and puts null totalMinutes last in quickest (Review Focus #3)` — verifies active query with `sort: "relevance"` orders by score, while explicit `sort: "quickest"` overrides relevance and places a recipe with `totalMinutes: null` after timed recipes.
5. `URL params round-trip preserves filters and omits defaults` — verifies `parseExploreParams(buildExploreSearch(...))` restores `q`, `category`, `tag`, `sort`, and returns `""` for default state.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/search.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `src/client/search-core.mjs`).

- [ ] **Step 3: Implement `src/client/search-core.mjs`, `src/client/explore.js`, and `src/client/recipe.js`**

- `src/client/search-core.mjs`: implement pure functions matching Interfaces with zero Node/DOM globals so it runs identically in Node tests and browsers.
- `src/client/explore.js`:
  - Reads pre-rendered cards `[data-recipe-card]` mapped by `data-slug` and fetches `./search-index.json` (with fallback to embedded `<script id="recipe-index-data" type="application/json">` if present, avoiding network race/flash).
  - Wires `[data-search-input]` (instant `input` listener, `/` shortcut when focus is not on an input/textarea/select, `Escape` to clear/blur), `[data-search-clear]`, `[data-category-select]`, `[data-tag-chip]` (single-select toggle with `aria-pressed`, `All Recipes` has `data-tag-chip=""`), `[data-sort-select]` (auto-selects `relevance` when typing a query unless `explicitSort` is true; reverts to `newest` when query clears), `[data-reset-filters]`, `[data-results-count]`, and `[data-empty-state]`.
  - Updates visible cards in rank/sort order using `grid.append(...)` on existing DOM `<article>` nodes and toggles `hidden` attribute; syncs URL with `history.replaceState`.
- `src/client/recipe.js`:
  - Wires `[data-ingredient-check]` checkboxes to toggle `.is-checked` on parent `<li>`.
  - Wires `[data-step-item]` click/button toggle to mark cooking progress (`.is-done`, `aria-pressed`).
  - Wires `[data-share-btn]` (`navigator.share` with `navigator.clipboard.writeText` fallback) to show `[data-toast]` (`Link copied`) for `2200ms`.
  - Wires `[data-print-btn]` to call `window.print()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/search.test.mjs`
Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/client/search-core.mjs src/client/explore.js src/client/recipe.js tests/search.test.mjs
git commit -m "feat: add client search engine, explore filters, and recipe interactions"
```

---

### Task 4: Hearth Styles, HTML Templates & Static Site Builder

**Files:**
- Move/Create: `src/styles/reset.css` (copy from root `reset.css`), `src/styles/styles.css`
- Create: `src/templates/icons.mjs`, `src/templates/layout.mjs`, `src/templates/explore.mjs`, `src/templates/recipe.mjs`
- Create: `scripts/build.mjs`, `scripts/dev.mjs`
- Delete (after migration verified): legacy root `index.html`, `recipes/pancakes.html`, `recipes/honey_glazed_chicken_thighs_baking.html`, `recipes/blueberry_lime_mint_fizz.html`, `reset.css`, `styles.css`
- Test: `tests/build.test.mjs`

**Interfaces:**
- Consumes:
  - `scripts/db.mjs`: `openDb`, `getAllRecipes`, `getAllCategories`, `getAllTags`, `getRelatedRecipes`.
  - `src/client/explore.js` & `src/client/recipe.js` `data-*` hooks (`data-recipe-card`, `data-slug`, `data-search-input`, `data-search-clear`, `data-category-select`, `data-tag-chip`, `data-sort-select`, `data-reset-filters`, `data-results-count`, `data-empty-state`, `data-ingredient-check`, `data-step-item`, `data-share-btn`, `data-print-btn`, `data-toast`, `#recipe-index-data`).
- Produces:
  - `scripts/build.mjs`: `buildSite({ dbPath?, outDir?, imagesDir?, srcDir? }): { recipeCount: number, pages: string[] }`.
  - `src/templates/layout.mjs`: `escapeHtml(value: string): string`, `renderLayout({ title, description, assetBase, bodyHtml, scriptPath?, totalRecipes? }): string`.
  - `src/templates/explore.mjs`: `renderExplorePage({ recipes, categories, tags, searchIndexJson }): string`.
  - `src/templates/recipe.mjs`: `renderRecipePage({ recipe, relatedRecipes }): string`.
  - Generated static output in `dist/`: `index.html`, `recipes/<slug>.html`, `search-index.json`, `styles/reset.css`, `styles/styles.css`, `client/search-core.mjs`, `client/explore.js`, `client/recipe.js`, `images/*.webp`, `.nojekyll`.

- [ ] **Step 1: Write the failing test in `tests/build.test.mjs`**

Tests to include:
1. `buildSite generates complete static dist/ with valid search-index.json and .nojekyll` — builds into a temp dir, checks `index.html`, `search-index.json`, `.nojekyll`, `styles/styles.css`, `client/explore.js`, `client/search-core.mjs`, `client/recipe.js`, 3 `recipes/*.html` files, and all 3 copied `.webp` images.
2. `no generated HTML contains root-absolute URLs and all local href/src targets exist in dist/ (Review Focus #4)` — parses every `href="..."` and `src="..."` across all `dist/**/*.html` files; asserts none start with `/` (ignoring `http://`, `https://`, `#`), and resolves each relative path to verify the target file exists in `dist/`.
3. `escapes HTML entities safely and omits null optional specs without rendering null/NaN (Review Focus #1 & #3)` — builds from a temp DB containing a recipe with title `Sweet & <Spicy> "Tacos"`, `cuisine: null`, `calories: null`, `cook_minutes: null`; asserts raw `<Spicy>` never appears unescaped in HTML, `&amp;` / `&lt;Spicy&gt;` / `&quot;Tacos&quot;` are escaped, and `null` / `NaN` / `Calories` / `Cuisine` labels do not appear in the specs `<dl>`.
4. `buildSite throws a descriptive error if a recipe references a missing image file` — inserts a recipe pointing to `does_not_exist.webp` in a temp DB and asserts `buildSite` rejects with message naming the missing image.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/build.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `scripts/build.mjs`).

- [ ] **Step 3: Create `src/styles/reset.css` and `src/styles/styles.css`**

- Copy `reset.css` to `src/styles/reset.css`.
- Author `src/styles/styles.css` mapping Hearth tokens 1:1 from `DESIGN.md` into `:root` custom properties (`--color-primary: #7D2B00`, `--color-bg: #FAF4EB`, `--color-surface: #FFFDF9`, `--color-surface-2: #F2ECE1`, `--color-ink: #2D201B`, `--color-ink-2: #67635C`, `--color-line: #DFD9D0`, `--color-inverse: #572B1A`, `--color-secondary: #007B76`, `--font-heading: "Fraunces", Georgia, serif`, `--font-body: "DM Sans", system-ui, sans-serif`, spacing, radii, `150ms ease-out` transitions).
- Style sticky header, Explore search panel, single-select filter chips (active terracotta pill `#7D2B00` / `#FFFCF6`), toolbar, responsive 1/2/3-col card grid (`4:3` photos, badge pill, `tabular-nums` metadata, stretched card link), empty state, Recipe Detail (`max-w-5xl`, `16:9` hero, icon buttons, 3-col quick specs strip, 2-col `1/3 + 2/3` specs/ingredients + description/steps grid, checkable ingredients, done-step toggle, related cards, toast), focus-visible rings, `prefers-reduced-motion`, and `@media print`.

- [ ] **Step 4: Implement `src/templates/*`, `scripts/build.mjs`, and `scripts/dev.mjs`**

- `src/templates/icons.mjs`: crisp inline SVGs (`skillet`, `search`, `close`, `clock`, `servings`, `share`, `print`, `arrowLeft`, `arrowRight`, `check`) with `aria-hidden="true"`.
- `src/templates/layout.mjs`: `escapeHtml` (`&`, `<`, `>`, `"`, `'`), Google Fonts link for `Fraunces` + `DM Sans`, relative stylesheet/script tags via `assetBase`, sticky header, main slot, minimal footer (`© 2026 Recipes by LBL`).
- `src/templates/explore.mjs`: implements Explore page from Spec Section 7 with pre-rendered recipe cards + safe JSON embedding (`</` escaped as `<\/`) for instant zero-flicker hydration.
- `src/templates/recipe.mjs`: implements Recipe Card page from Spec Section 7 (omits null spec rows cleanly, renders optional bold step titles, interactive checkboxes/step toggles, copy-link toast, related recipes).
- `scripts/build.mjs`: validates required recipe fields & checks `images/<image_path>` exists before writing; cleans `outDir`, writes all HTML pages, `search-index.json`, copies `src/styles`, `src/client`, `images`, and writes `.nojekyll`.
- `scripts/dev.mjs`: runs `buildSite()`, then serves `dist/` on `process.env.PORT || 4173` via `node:http` with path-traversal protection and correct MIME types (`.html`, `.css`, `.js`, `.mjs`, `.json`, `.webp`, `.svg`).

- [ ] **Step 5: Run build and tests, then remove legacy root HTML/CSS files**

Run: `npm run build && node --test tests/build.test.mjs`
Expected: PASS.

Remove legacy root `index.html`, `recipes/pancakes.html`, `recipes/honey_glazed_chicken_thighs_baking.html`, `recipes/blueberry_lime_mint_fizz.html`, `reset.css`, `styles.css` (and empty `recipes/` dir). Re-run `npm test && npm run build`.
Expected: All tests PASS, `dist/` contains all generated pages and assets.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Hearth styles, templates, static site builder, and dev server"
```

---

### Task 5: Local Authoring CLI (`npm run recipe:add`)

**Files:**
- Create: `scripts/recipe-add.mjs`
- Test: `tests/recipe-add.test.mjs`

**Interfaces:**
- Consumes:
  - `scripts/db.mjs`: `openDb`, `insertRecipe`, `slugify`, `DEFAULT_DB_PATH`, `DEFAULT_SEED_PATH`.
  - `scripts/db-dump.mjs`: `dumpDatabase`.
  - `scripts/build.mjs`: `buildSite`.
- Produces (`scripts/recipe-add.mjs`):
  - `createRecipeFromInput(input, { dbPath?, seedPath?, imagesDir?, outDir?, rebuild? }): RecipeRecord` — validates required fields (`title`, `summary`, `description`, `category`, `imagePath`, `imageAlt`, ≥1 ingredient, ≥1 step), derives/validates kebab-case `slug`, checks image file exists in `imagesDir`, validates numeric fields (`prepMinutes`, `cookMinutes`, `calories` must be `null` or non-negative integers), inserts into SQLite, syncs `seed.sql` via `dumpDatabase`, and optionally rebuilds `dist/`.
  - Interactive `node:readline/promises` CLI entrypoint when run via `npm run recipe:add`.

- [ ] **Step 1: Write the failing test in `tests/recipe-add.test.mjs`**

Tests to include:
1. `createRecipeFromInput inserts recipe, updates seed.sql, and rebuilds dist/` — copies seeded DB to temp dir, calls `createRecipeFromInput` with a valid new recipe referencing an existing `.webp` image, verifies new recipe in SQLite, verifies `seed.sql` updated cleanly (and round-trips with zero drift), and verifies `dist/recipes/<slug>.html` is generated.
2. `rejects duplicate slug, missing image, empty ingredients/steps, and invalid negative time` — asserts descriptive error thrown for each invalid case without mutating the database.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/recipe-add.test.mjs`
Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `scripts/recipe-add.mjs`).

- [ ] **Step 3: Implement `scripts/recipe-add.mjs`**

Implement `createRecipeFromInput` and the interactive `runCli()` wizard (prompts for title, slug default, summary, description, category, optional cuisine/prep/cook/servings/calories, image filename from `images/`, image alt text, tags comma-separated, ingredients line-by-line until blank, steps line-by-line supporting optional `Title: instruction` syntax).

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/recipe-add.test.mjs`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add scripts/recipe-add.mjs tests/recipe-add.test.mjs
git commit -m "feat: add interactive recipe:add CLI with SQLite and seed.sql sync"
```

---

### Task 6: GitHub Pages Workflow, Documentation & Live Browser Verification

**Files:**
- Create: `.github/workflows/deploy-pages.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: All npm scripts (`design:lint`, `test`, `build`, `dev`, `db:seed`, `db:dump`, `recipe:add`).
- Produces:
  - `.github/workflows/deploy-pages.yml` deploying `dist/` to GitHub Pages on push to `main` and `workflow_dispatch`.
  - `README.md` documenting local authoring, SQLite workflow, Stitch MCP (`projects/9472181132594525846`) + `DESIGN.md` sync, and free deployment (GitHub Pages & Firebase Hosting).

- [ ] **Step 1: Create `.github/workflows/deploy-pages.yml`**

Configure official GitHub Pages deployment (`permissions: { contents: read, pages: write, id-token: write }`, `concurrency`), `actions/checkout@v4`, `actions/setup-node@v4` (`node-version: 24`, `cache: npm`), `npm ci`, `npm run design:lint`, `npm test`, `npm run build`, `actions/upload-pages-artifact@v3` (`path: dist`), and `actions/deploy-pages@v4`.

- [ ] **Step 2: Create `README.md`**

Document concisely:
- Quick start (`npm install`, `npm run dev`)
- Adding & managing recipes (`npm run recipe:add`, `npm run db:seed`, `npm run db:dump`, schema overview)
- Design system & Stitch MCP workflow (`DESIGN.md`, `npm run design:lint`, Stitch project `projects/9472181132594525846` / `Hearth`, manual `upload_design_md` note — keeping credentials only in `~/.gemini/config/mcp_config.json`)
- Deployment (GitHub Pages workflow + optional Firebase Hosting static deploy from `dist/`).

- [ ] **Step 3: Run full automated verification suite**

Run: `npm run design:lint && npm test && npm run build`
Expected: `design:lint` exits `0` with `0` errors; all `node --test` suites PASS; `dist/` builds cleanly.

- [ ] **Step 4: Run live browser verification via `chrome-devtools-mcp`**

Start `npm run dev` temporarily, open `http://localhost:4173/` in Chrome DevTools MCP on desktop (`1280×800`) and mobile (`390×844`):
- Verify all 3 cards render with loaded `.webp` images and Hearth colors/typography (`Fraunces` + `DM Sans`).
- Search `pistachios` → narrows to `Honey Glazed Chicken Thighs`, updates count & URL `?q=pistachios`.
- Search `nonexistent` → renders clean empty state; click `Clear search & filters` → restores all 3 cards.
- Test category select (`Drinks`), tag chip (`Quick & Easy`), and sort (`Quickest`).
- Navigate to a recipe detail page (`recipes/honey-glazed-chicken-thighs.html`), verify hero image, specs strip, ingredient checkbox toggle, step completion toggle, Copy Link toast, and related recipe navigation back/across.
- Confirm zero console errors and zero failed network requests. Stop dev server when finished.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/deploy-pages.yml README.md
git commit -m "ci: add GitHub Pages workflow and project README"
```
