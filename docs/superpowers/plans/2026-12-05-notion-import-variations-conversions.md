# Notion Import, Variations & Local Conversions Implementation Plan

**Goal:** Import 23 non-duplicate recipes from Notion (all in English), enrich 3 existing duplicates, generate 23 Nano Banana 4:3 WebP images, add Recipe Variations (Approach A), Original ↔ Grams unit toggle, native `<dialog>` Kitchen Conversion Guide & Quick Converter, Chef's Notes, Difficulty, and `kcal / 100g` support.

**Architecture:** Zero-dependency Node (`node:sqlite`) static site generator outputting HTML, CSS, vanilla ES modules, `search-index.json`, `sitemap.xml`, and `robots.txt` to `dist/`. Schema extensions remain backwards-compatible and round-trip cleanly via `db:seed` / `db:dump`. UI additions follow Hearth tokens (`DESIGN.md`) and Modern Web Guidance (`@view-transition`, `<dialog closedby="any">` + Safari fallback).

**Tech Stack:** Node.js `>=22.13.0` (`node:sqlite`, `node:test`), HTML5, CSS3, Vanilla JS ES modules, Gemini `gemini-nano-banana-2.1` + `ffmpeg` (build-time asset generation only).

**Spec:** [2026-12-05-notion-import-variations-conversions-design.md](../specs/2026-12-05-notion-import-variations-conversions-design.md)

## Global Constraints
- Zero runtime npm dependencies.
- All code, comments, identifiers, SQL, and recipe copy in English (traditional Romanian dish names preserved in titles/parentheses).
- Never print, log, or commit API keys (`GEMINI_API_KEY`).
- All local links/assets relative (no root-absolute `/` paths); `data/recipes.sqlite` must stay in zero drift with `data/schema.sql + data/seed.sql`.

## Review Focus
1. Toggling `Original` ↔ `Grams (g)` after checking ingredients must keep checkbox checked state and `.is-checked` styling intact.
2. Recipes with `item_text_grams = NULL` on some rows must gracefully display `item_text` when switching to Grams instead of empty text or `"null"`.
3. `source_url` containing non-`http(s):` schemes (e.g., `javascript:`) must never be rendered as a clickable `href`.
4. Conversion modal light-dismiss must work on both `closedby="any"` browsers and Safari fallback without closing on text-selection drags ending outside.
5. `getRelatedRecipes` must exclude sibling variations already shown in the Variation Switcher, and single-recipe groups (count = 1) must not render a Variation Switcher.

---

### Task 1: Schema & SQLite Data Layer
- Modify `data/schema.sql`: add `difficulty`, `notes`, `source_url`, `variant_group`, `variant_group_title`, `variant_label` to `recipes`, plus `item_text_grams` to `ingredients` and index on `recipes(variant_group)`.
- Modify `scripts/db.mjs`: hydrate new columns (`ingredients` stays `string[]` for backward compatibility, plus `ingredientItems: { text, grams }[]`), add `getRecipeVariants(db, recipe)`, exclude same-group siblings in `getRelatedRecipes`, update `insertRecipe`.
- Modify `scripts/db-dump.mjs` & `scripts/recipe-add.mjs`: support all new columns cleanly.
- Update `tests/db.test.mjs` and verify `node --test tests/db.test.mjs`.

### Task 2: Local Conversions Data, Calculator Logic & Dialog
- Create `src/client/conversions-data.mjs`: structured data from `tmp/📊 Measurement Conversion Guide...md` + pure `convertToGrams(ingredientId, amount, unit)` and `roundKitchenGrams(grams)`.
- Create `src/client/conversions.mjs`: initializes `<dialog id="conversion-dialog">` (`showModal()`, Safari light-dismiss pointer fallback, live calculator, reference tables, GA4 `open_conversion_guide`).
- Add `tests/conversions.test.mjs` and verify `node --test tests/conversions.test.mjs`.

### Task 3: Templates, Client Interactivity, SEO & Styles
- Update `src/templates/icons.mjs`, `src/templates/layout.mjs` (unified `./`/`../` home links, Conversion Guide modal & footer trigger), `src/templates/recipe.mjs` (Variation Switcher, Original/Grams segmented toggle, Chef's Notes callouts, Difficulty, `kcal / 100g`, safe `source_url`), `src/templates/explore.mjs` (family badge, `kcal/100g`), `src/templates/seo.mjs` (`servingSize: "100 g"`), `scripts/build.mjs` (pass `variants` and `variantGroupCounts`).
- Update `src/client/recipe.js` (unit toggle with `localStorage` persistence + checkbox preservation, `switch_variation` tracking, init conversions dialog) and `src/client/explore.js` (init conversions dialog).
- Update `src/styles/styles.css` (`@view-transition`, `.variant-switcher`, `.unit-toggle`, `.notes-list` + `.notes-item--warning`, `.conversion-dialog` with `overscroll-behavior: contain`, desktop `.chip-row` `flex-wrap: wrap`).

### Task 4: Generate 23 Nano Banana Editorial WebP Images
- Run resumable scratch generator calling `gemini-nano-banana-2.1` (4:3, 1K) and converting to `1200×896` WebP via `ffmpeg -quality 88` into `images/<slug>.webp`.
- Verify all 27 images exist and match `1200×896` WebP.

### Task 5: Normalize & Import 23 Notion Recipes + Enrich 3 Existing
- Author/normalize all 27 recipes in English with 1-to-1 `item_text` + `item_text_grams`, structured steps, Chef's Notes (`! ` callouts), variation groups, tags, categories, and alt text.
- Write `data/seed.sql`, run `npm run db:seed && npm run db:dump && npm run build`.

### Task 6: Tests, Live Browser Verification & Deploy
- Update `tests/build.test.mjs`, `tests/seo.test.mjs`, `tests/recipe-add.test.mjs`; run full `npm test` and `npm run design:lint`.
- Run local server and audit via `chrome-devtools-mcp` (27 cards, Variation Switcher, Original ↔ Grams toggle + checkbox persistence, Conversion Guide dialog, Chef's Notes, 0 console/image errors).
- Commit cleanly on `main` in `/home/bogdan/Personal/recipes`, push to `origin/main`, verify GitHub Actions deploy and live site HTTP 200 checks.
