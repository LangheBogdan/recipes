# Bilingual RO/EN Support Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish a complete, SEO-indexed static Romanian edition (`/recipes/ro/` and `/recipes/ro/retete/<slug-ro>.html`) alongside the existing English edition (`/recipes/` and `/recipes/recipes/<slug>.html`) from a single SQLite database, with bidirectional `hreflang`, localized JSON-LD, `Grame (g)` default on `/ro/`, localized Conversion Guide, and a zero-overflow mobile header switcher.

**Architecture:** Extend `data/schema.sql` with 4 relational translation tables (`recipe_translations`, `ingredient_translations`, `step_translations`, `tag_translations`) using `ON DELETE CASCADE` and `UNIQUE(lang, slug)`. Hydrate locale-specific recipe views in `scripts/db.mjs`, render both editions in `scripts/build.mjs` via shared templates (`layout.mjs`, `explore.mjs`, `recipe.mjs`, `seo.mjs`) backed by static `src/i18n/` dictionaries, and adapt client scripts (`explore.js`, `recipe.js`, `conversions.mjs`, `analytics.mjs`) via `document.documentElement.lang`.

**Tech Stack:** Node.js `>=22.13.0` (`node:sqlite`, `node:test`), plain HTML + CSS + vanilla JS ES modules, zero runtime npm dependencies, `@google/design.md` (`DESIGN.md` Hearth tokens), GitHub Pages static deployment.

**Spec:** [docs/superpowers/specs/2026-12-05-bilingual-ro-en-design.md](../specs/2026-12-05-bilingual-ro-en-design.md)

## Global Constraints

- Zero runtime npm dependencies; Node `>=22.13.0` (`node:sqlite`) only.
- Preserve every existing English URL (`/recipes/`, `/recipes/recipes/<en-slug>.html`); zero root-absolute URLs (`/...`) in any generated HTML file.
- Keep the unified brand name **`Recipes by LBL`** across both EN and RO (`<title>` suffix, `og:site_name`, Schema.org `WebSite.name` / `Recipe.author.name`, header `sr-only`, footer copyright); localize only page/section descriptors.
- Keep `data/recipes.sqlite` 100% reproducible from `data/schema.sql` + `data/seed.sql` (zero drift).
- Keep the culinary **LBL** SVG logo across all viewports and zero horizontal header overflow down to `320px` and `384px` (Samsung S25 Ultra).
- Reuse the existing production `localStorage` consent key `lbl_analytics_consent` across EN and RO (never re-prompt on language switch).
- `npm run design:lint` must pass with 0 errors.

## Review Focus

- **Partial child translations on an already-translated recipe:** Adding a new ingredient, step, or tag to an EN recipe that already has a `recipe_translations` row for `ro` must cause `buildSite()` to throw a descriptive error rather than silently publishing mixed-language HTML or dropping an indexed `/ro/retete/` URL (pinned in Task 1 & Task 6).
- **Untranslated new recipe:** Adding a brand-new EN recipe with no `recipe_translations` row for `ro` must succeed cleanly: EN builds without `hreflang="ro"` or a broken RO switcher link, and `/ro/` omits the recipe completely (pinned in Task 1 & Task 6).
- **Relative path divergence inside `/ro/` and `/ro/retete/`:** `homeHref` (`./`, `../`) differs from `assetBase` (`../`, `../../`) on Romanian pages; images, stylesheets, client ES modules, `favicon.svg`, variation pills, related cards, and language switcher links must all resolve cleanly under subpath hosting (pinned in Task 4 & Task 6).
- **Romanian diacritic search equivalence:** Both comma-below (`ș`/`ț`, U+0219/U+021B) and legacy cedilla (`ş`/`ţ`, U+015F/U+0163) plus `ă`/`â`/`î` must match ASCII queries (`gogosi`, `friganele`, `faina`, `clatite`, `scovergi`) in `search-core.mjs` (pinned in Task 5).
- **Unit toggle persistence across languages & checkbox preservation:** Opening `/ro/retete/...` with empty `localStorage` must default to `Grame (g)` both in SSR HTML and after JS hydration; explicitly toggling units on EN (`recipes_unit_mode_en`) must not overwrite the RO default (`recipes_unit_mode_ro`) and must preserve checked ingredient checkboxes (pinned in Task 4 & Task 5).

---

## File Structure

- `data/schema.sql` — Add `recipe_translations`, `ingredient_translations`, `step_translations`, `tag_translations`.
- `data/seed.sql` & `data/recipes.sqlite` — Synced bilingual catalog (all 27 recipes in EN + RO).
- `scripts/db.mjs` — Locale-aware read helpers, `upsertRecipeTranslation`, `assertCompleteTranslations`.
- `scripts/db-dump.mjs` — Deterministic export of all 4 translation tables into `seed.sql`.
- `scripts/build.mjs` — Generate EN (`dist/`) + RO (`dist/ro/`, `dist/ro/retete/*.html`, `dist/ro/search-index.json`) and multilingual `sitemap.xml`.
- `scripts/recipe-add.mjs` — Keep EN CLI backward-compatible; support optional translation object in `createRecipeFromInput`.
- `src/i18n/en.mjs`, `src/i18n/ro.mjs`, `src/i18n/index.mjs` — Server-side build/template copy dictionaries and `formatMinutes(minutes, lang)`.
- `src/client/i18n.mjs` — Lightweight client-side locale strings (`en` / `ro`) for `explore.js`, `recipe.js`, and `conversions.mjs`.
- `src/client/conversions-data.mjs` & `src/client/conversions.mjs` — Single numeric conversion dataset + localized RO labels, units, volume reference, and tips.
- `src/templates/seo.mjs` — `hreflang`, `og:locale`, `inLanguage` JSON-LD, multilingual `sitemap.xml` with `xhtml:link`.
- `src/templates/layout.mjs`, `src/templates/explore.mjs`, `src/templates/recipe.mjs` — Separate `assetBase`/`homeHref`, language switcher, localized UI copy, default unit SSR (`Grame (g)` on RO), canonical GA4 `data-*` attributes.
- `src/styles/styles.css` — Language switcher styling, mobile `< 640px` badge hiding & compact back link for zero overflow at `320px`/`384px`.
- `src/client/explore.js`, `src/client/recipe.js`, `src/client/analytics.mjs` — Locale-aware dynamic strings, per-locale unit storage, `content_language` + canonical slug + `switch_language` GA4 events, shared `lbl_analytics_consent`.
- `tests/{db,conversions,seo,search,analytics,build}.test.mjs` — Full unit and build-output coverage for every spec requirement and Review Focus item.

---

### Task 1: SQLite Translation Schema, Hydration & Dump Round-Trip

**Files:**
- Modify: `data/schema.sql`
- Modify: `scripts/db.mjs`
- Modify: `scripts/db-dump.mjs`
- Test: `tests/db.test.mjs`

**Interfaces:**
- Consumes: Existing `recipes`, `ingredients`, `steps`, `tags`, `recipe_tags` tables and `openDb`, `slugify`, `insertRecipe` in `scripts/db.mjs`.
- Produces:
  - `upsertRecipeTranslation(db, recipeId, lang, input) -> HydratedRecipe` in `scripts/db.mjs`
  - `assertCompleteTranslations(db, lang) -> void` (throws descriptive `Error` if any recipe with a `recipe_translations` row for `lang` is missing any `ingredient_translations`, `step_translations`, or `tag_translations` row)
  - Locale-aware `getAllRecipes(db, { lang = "en" } = {})`, `getRecipeBySlug(db, slug, { lang = "en" } = {})`, `getAllCategories(db, { lang = "en" } = {})`, `getAllTags(db, { lang = "en" } = {})`, `getRecipeVariants(db, recipe, { lang = "en" } = {})`, `getRelatedRecipes(db, recipe, limit = 3, { lang = "en" } = {})`
  - Hydrated recipe additions: `lang`, `canonicalSlug`, `canonicalCategory`, `alternateSlugs` (`{ en?, ro? }`)
  - Updated `dumpDatabase(db, seedPath)` exporting all 4 translation tables deterministically.

- [ ] **Step 1: Write failing tests in `tests/db.test.mjs`**

Add tests covering:
1. `translation tables hydrate Romanian recipes, exclude untranslated recipes, enforce UNIQUE(lang, slug), and cascade on delete`:
   - Insert 2 recipes (one with `upsertRecipeTranslation(db, r1.id, "ro", ...)` including Romanian diacritics `ă â î ș ț`, one without `ro`).
   - Assert `getAllRecipes(db, { lang: "ro" })` returns only `r1` with Romanian `slug`, `title`, `category`, `ingredients`, `ingredientItems`, `steps`, `tags`, plus `canonicalSlug === r1.slug`, `canonicalCategory === r1.category`, `alternateSlugs.en === r1.slug`.
   - Assert `getRecipeBySlug(db, r1.slug, { lang: "en" }).alternateSlugs.ro === roSlug`.
   - Assert duplicate `(lang, slug)` throws SQLite constraint error.
   - Assert `DELETE FROM recipes WHERE id = ?` cascades and deletes rows in `recipe_translations`, `ingredient_translations`, `step_translations`.
2. `assertCompleteTranslations throws when a translated recipe is missing a child ingredient, step, or tag translation`:
   - Add an extra ingredient row to `r1` without an `ingredient_translations` row for `ro`.
   - Assert `assertCompleteTranslations(db, "ro")` throws `/ingredient_translations|missing/i`.
3. `dumpDatabase and seedDatabase round-trip preserves translation tables and Romanian diacritics`:
   - Dump to temp `seed.sql`, re-seed temp DB, assert `getRecipeBySlug(reseeded, roSlug, { lang: "ro" })` matches exact Romanian strings (`Gogoși pufoase`, `făină`, `lămâie`, `ț`).

- [ ] **Step 2: Run `tests/db.test.mjs` to verify new tests fail**

Run: `node --test tests/db.test.mjs`
Expected: FAIL (`upsertRecipeTranslation is not exported` / missing translation tables).

- [ ] **Step 3: Add the 4 translation tables to `data/schema.sql`**

Add `recipe_translations`, `ingredient_translations`, `step_translations`, and `tag_translations` exactly as defined in Spec Section 6 (with `ON DELETE CASCADE`, `PRIMARY KEY (entity_id, lang)`, and `UNIQUE (lang, slug)` on `recipe_translations` & `tag_translations`, plus `UNIQUE (lang, name)` on `tag_translations`).

- [ ] **Step 4: Implement locale-aware queries, `upsertRecipeTranslation`, and `assertCompleteTranslations` in `scripts/db.mjs`**

- Update `hydrateRecipe(db, row, lang = "en")` to populate `lang`, `canonicalSlug`, `canonicalCategory`, `alternateSlugs`, and read translated fields when `lang !== "en"`.
- Ensure `getAllRecipes(db, { lang = "en" } = {})` uses `INNER JOIN recipe_translations` when `lang !== "en"`, and `getRecipeVariants` / `getRelatedRecipes` / `getAllCategories` / `getAllTags` respect `{ lang }`.
- Implement `upsertRecipeTranslation(db, recipeId, lang, input)` inside a transaction, mapping ingredients and steps by ordered `position` (`1..N`) and tags by canonical EN tag slug/name (throwing if counts don't match canonical children).
- Implement `assertCompleteTranslations(db, lang)` checking every recipe present in `recipe_translations` for `lang` has 100% matching rows in `ingredient_translations`, `step_translations`, and `tag_translations`.

- [ ] **Step 5: Export the 4 translation tables in `scripts/db-dump.mjs`**

Append deterministic `INSERT INTO` blocks (ordered by `recipe_id, lang`, `ingredient_id, lang`, `step_id, lang`, `tag_id, lang`) after `recipe_tags`.

- [ ] **Step 6: Run `tests/db.test.mjs` to verify all DB tests pass**

Run: `node --test tests/db.test.mjs`
Expected: PASS (all existing + new DB tests green).

- [ ] **Step 7: Commit**

```bash
git add data/schema.sql scripts/db.mjs scripts/db-dump.mjs tests/db.test.mjs
git commit -m "feat: add SQLite translation tables, locale hydration, and dump support"
```

---

### Task 2: Shared i18n Dictionaries & Localized Conversion Guide Data

**Files:**
- Create: `src/i18n/en.mjs`
- Create: `src/i18n/ro.mjs`
- Create: `src/i18n/index.mjs`
- Create: `src/client/i18n.mjs`
- Modify: `src/client/conversions-data.mjs`
- Modify: `src/client/conversions.mjs`
- Test: `tests/conversions.test.mjs`

**Interfaces:**
- Consumes: Existing `CONVERSION_GROUPS`, `UNIT_OPTIONS`, `VOLUME_REFERENCE`, `KITCHEN_TIPS`, `convertToGrams`, `roundKitchenGrams` in `src/client/conversions-data.mjs`.
- Produces:
  - `getMessages(lang) -> Messages` and `formatMinutes(minutes, lang = "en") -> string | null` in `src/i18n/index.mjs`
  - `getClientLang() -> "en" | "ro"` and `getClientMessages(lang) -> ClientMessages` in `src/client/i18n.mjs`
  - `getConversionDataset(lang = "en") -> { units, groups, volumeReference, tips }` in `src/client/conversions-data.mjs` (keeps existing EN exports intact for backward compatibility).

- [ ] **Step 1: Write failing tests in `tests/conversions.test.mjs`**

Add tests:
1. `getConversionDataset("ro") mirrors EN group/item/unit IDs and numeric gramsPerCup 1:1 with Romanian labels`:
   - Compare `getConversionDataset("en")` vs `getConversionDataset("ro")`: exact same unit IDs, exact same number of groups, exact same item IDs and numeric `gramsPerCup` values, and Romanian labels (e.g. `ap-flour` contains `"Făină"`, `cup` label `"cană"`, `tbsp` `"lingură"`, `tsp` `"linguriță"`).
2. `getMessages("ro") and formatMinutes("ro") return unified brand Recipes by LBL and localized Romanian copy`:
   - Import `getMessages`, `formatMinutes` from `../src/i18n/index.mjs`.
   - Assert `getMessages("ro").brandName === "Recipes by LBL"` and `getMessages("en").brandName === "Recipes by LBL"`.
   - Assert `formatMinutes(80, "en") === "1 hr 20 min"` and `formatMinutes(80, "ro") === "1 h 20 min"`.

- [ ] **Step 2: Run `tests/conversions.test.mjs` to verify new tests fail**

Run: `node --test tests/conversions.test.mjs`
Expected: FAIL (`getConversionDataset` / `src/i18n/index.mjs` not found).

- [ ] **Step 3: Create `src/i18n/en.mjs`, `src/i18n/ro.mjs`, `src/i18n/index.mjs`, and `src/client/i18n.mjs`**

- Define complete UI string tables for both `en` and `ro` (header, nav, footer, consent banner, explore intro/controls/empty state, recipe specs/sections/buttons/variation switcher, conversion dialog headings/labels, ARIA labels, toast text).
- Keep `brandName: "Recipes by LBL"` identical in both locales; localize page titles (`"Recipes by LBL — Explore"` vs `"Recipes by LBL — Explorează rețete"`) and catalog labels (`"Recipes by LBL Catalog"` vs `"Catalog Recipes by LBL"`).
- Implement `formatMinutes(minutes, lang = "en")` returning `"1 hr 20 min"` (EN) / `"1 h 20 min"` (RO).
- Keep `src/client/i18n.mjs` browser-safe with zero Node imports, reading `document.documentElement.lang === "ro" ? "ro" : "en"`.

- [ ] **Step 4: Add Romanian localization to `src/client/conversions-data.mjs` and wire `src/client/conversions.mjs`**

- Export `getConversionDataset(lang = "en")` mapping the single numeric source (`UNIT_OPTIONS`, `CONVERSION_GROUPS`) with Romanian labels/notes/volume labels/tips when `lang === "ro"`.
- Update `src/client/conversions.mjs` to read `getClientLang()`, populate dropdowns/tables/tips from `getConversionDataset(lang)`, normalize Romanian diacritics when filtering (`filterInput`), and localize calculator notes (`"Greutate exactă"`, `"Rotunjire cântar: ~..."`, `"Introdu o cantitate pozitivă."`).

- [ ] **Step 5: Run `tests/conversions.test.mjs` to verify tests pass**

Run: `node --test tests/conversions.test.mjs`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/i18n/ src/client/i18n.mjs src/client/conversions-data.mjs src/client/conversions.mjs tests/conversions.test.mjs
git commit -m "feat: add EN/RO i18n dictionaries and localized conversion guide data"
```

---

### Task 3: Bilingual SEO (`hreflang`, `og:locale`, Localized JSON-LD, Multilingual `sitemap.xml`)

**Files:**
- Modify: `src/templates/seo.mjs`
- Test: `tests/seo.test.mjs`

**Interfaces:**
- Consumes: `getMessages(lang)` from `src/i18n/index.mjs`.
- Produces:
  - `renderSeoHead({ ..., lang = "en", alternates = null })` emitting `<link rel="alternate" hreflang="en|ro|x-default">`, `<meta property="og:locale">`, and `<meta property="og:locale:alternate">`.
  - `buildExploreJsonLd({ recipes, siteUrl, siteName, lang = "en", pagePath = "", recipeBasePath = "recipes/" })` emitting `inLanguage`, unified `WebSite.name`, localized `ItemList.name`, and language-specific `SearchAction` URL.
  - `buildRecipeJsonLd({ recipe, siteUrl, siteName, lang = "en", recipePath, defaultUnit = "original" })` emitting `inLanguage`, unified `author.name`, and `recipeIngredient` in the page's default unit (`grams` on RO, `original` on EN).
  - `renderSitemapXml({ entries })` (backward-compatible if `{ recipes, siteUrl }` is passed) emitting `xmlns:xhtml="http://www.w3.org/1999/xhtml"` and `<xhtml:link rel="alternate" hreflang="..." href="..." />` on every paired URL.

- [ ] **Step 1: Write failing tests in `tests/seo.test.mjs`**

Add tests:
1. `renderSeoHead emits bidirectional hreflang and og:locale tags for RO and EN pages`:
   - Pass `lang: "ro"` and `alternates: { en: "https://example.com/recipes/recipes/scovergi.html", ro: "https://example.com/recipes/ro/retete/scovergi-de-post.html", xDefault: "https://example.com/recipes/recipes/scovergi.html" }`.
   - Assert output contains `hreflang="en"`, `hreflang="ro"`, `hreflang="x-default"`, `og:locale" content="ro_RO"`, `og:locale:alternate" content="en_US"`.
2. `buildRecipeJsonLd and buildExploreJsonLd include inLanguage, unified brand name, and RO grams ingredients`:
   - Assert `buildExploreJsonLd({ ..., lang: "ro", pagePath: "ro/", recipeBasePath: "ro/retete/" })` emits `inLanguage: "ro"`, `WebSite.name: "Recipes by LBL"`, `ItemList.name: "Catalog Recipes by LBL"`, and `urlTemplate` ending in `/ro/?q={search_term_string}`.
   - Assert `buildRecipeJsonLd({ ..., lang: "ro", defaultUnit: "grams" })` emits `inLanguage: "ro"`, `author.name: "Recipes by LBL"`, and uses `item.grams` in `recipeIngredient`.
3. `renderSitemapXml emits xhtml namespace and alternate hreflang links for bilingual URL pairs`:
   - Assert `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">` and `<xhtml:link rel="alternate" hreflang="ro" .../>`.

- [ ] **Step 2: Run `tests/seo.test.mjs` to verify new tests fail**

Run: `node --test tests/seo.test.mjs`
Expected: FAIL on missing `hreflang` / `og:locale` / `inLanguage` / `xmlns:xhtml`.

- [ ] **Step 3: Implement bilingual SEO helpers in `src/templates/seo.mjs`**

Implement the exact signatures above while preserving default `lang = "en"` behavior so all existing SEO tests stay green.

- [ ] **Step 4: Run `tests/seo.test.mjs` to verify all SEO tests pass**

Run: `node --test tests/seo.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/templates/seo.mjs tests/seo.test.mjs
git commit -m "feat: add hreflang, og:locale, inLanguage JSON-LD, and multilingual sitemap"
```

---

### Task 4: Bilingual Templates, Header Switcher & Zero-Overflow Mobile CSS

**Files:**
- Modify: `src/templates/layout.mjs`
- Modify: `src/templates/explore.mjs`
- Modify: `src/templates/recipe.mjs`
- Modify: `src/styles/styles.css`

**Interfaces:**
- Consumes: `getMessages(lang)`, `formatMinutes(minutes, lang)` from `src/i18n/index.mjs`; bilingual SEO helpers from `src/templates/seo.mjs`.
- Produces:
  - `renderLayout({ title, description, assetBase, homeHref = assetBase, lang = "en", alternateLangHref = null, pageType = "explore", bodyHtml, scriptPath, navMode, totalRecipes, seoHtml, gaMeasurementId })`
  - `renderExplorePage({ recipes, categories, tags, searchIndexJson, siteConfig, lang = "en", assetBase = "./", homeHref = "./", alternateLangHref = null, pagePath = "", recipeBasePath = "recipes/", alternates = null })`
  - `renderRecipePage({ recipe, variants, relatedRecipes, siteConfig, lang = "en", assetBase = "../", homeHref = "../", alternateLangHref = null, recipePath, alternates = null })`

- [ ] **Step 1: Update `src/templates/layout.mjs`**

- Set `<html lang="${lang}">`, separate `assetBase` (for `favicon.svg`, CSS, JS) from `homeHref` (for brand logo link, `All Recipes` / `Toate rețetele` nav & footer links).
- Render the localized header language switcher `<a class="site-nav__lang" href="${alternateLangHref}" hreflang="${targetLang}" aria-label="..." data-lang-switch data-from-lang="${lang}" data-to-lang="${targetLang}" data-page-type="${pageType}">` whenever `alternateLangHref` is provided.
- On recipe nav back-link, wrap the full/short label so mobile `< 640px` renders compact `Recipes` / `Rețete` while `>= 640px` renders `All Recipes` / `Toate rețetele`.
- Localize Conversions button, recipe count badge, Conversion Guide `<dialog>` headings/labels/placeholders, footer links (keep `&copy; 2026 Recipes by LBL`), and GA4 consent banner copy.

- [ ] **Step 2: Update `src/templates/explore.mjs`**

- Use `assetBase` for `./images/...` (i.e. `${assetBase}images/...`) and `recipeLinkBase` (`./recipes/` on EN, `./retete/` on RO) for card links.
- Localize all headings, search placeholder, category/sort options, tag chip `"All Recipes"` / `"Toate rețetele"`, card `"View Recipe"` / `"Vezi rețeta"`, variation badge `"N variations"` / `"N variații"`, and empty state.
- Emit canonical analytics data attributes (`data-recipe-slug="${canonicalSlug}"`, `data-localized-slug="${slug}"`, `data-recipe-category="${canonicalCategory}"`) on recipe links, while keeping `data-slug="${slug}"` for card lookup against the localized `search-index.json`.

- [ ] **Step 3: Update `src/templates/recipe.mjs`**

- Use `${assetBase}images/...` for hero and related images, and `homeHref` for `View All` / `Vezi toate` link.
- Compute `defaultUnit = lang === "ro" ? "grams" : "original"`; emit `data-default-unit="${defaultUnit}"`, render the default unit text directly into initial `<span data-ingredient-text>` SSR markup, and set `aria-pressed="true"` on the matching toggle button (`Grame (g)` on RO, `Original` on EN).
- Emit `data-recipe-slug="${canonicalSlug}"`, `data-localized-slug="${slug}"`, `data-recipe-category="${canonicalCategory}"`, and localized UI sections (`Specificații rețetă`, `Ingrediente`, `Despre acest preparat`, `Mod de preparare`, `Sfaturile bucătarului`, `Alte rețete`).

- [ ] **Step 4: Update `src/styles/styles.css` for the language switcher and `< 640px` mobile header budget**

- Style `.site-nav__lang` using Hearth tokens (`1px solid var(--color-line)`, `--radius-full`, `flex-shrink: 0; white-space: nowrap;`, hover `--color-primary-soft` + `--color-primary`, `:focus-visible` ring).
- Hide `.site-nav__badge` on `< 640px` (reveal at `@media (min-width: 640px)`) and toggle `.site-nav__link-full` vs `.site-nav__link-short` at `640px` so `320px` and `384px` headers keep generous breathing room with zero overflow.

- [ ] **Step 5: Run existing test suite & design lint to confirm no EN regressions**

Run: `npm test && npm run design:lint`
Expected: 28/28 PASS, `design:lint` 0 errors.

- [ ] **Step 6: Commit**

```bash
git add src/templates/layout.mjs src/templates/explore.mjs src/templates/recipe.mjs src/styles/styles.css
git commit -m "feat: localize templates, add language switcher, and keep mobile header overflow-free"
```

---

### Task 5: Bilingual Client Scripts (Explore, Recipe, Analytics & Romanian Diacritic Search)

**Files:**
- Modify: `src/client/explore.js`
- Modify: `src/client/recipe.js`
- Modify: `src/client/analytics.mjs`
- Test: `tests/search.test.mjs`
- Test: `tests/analytics.test.mjs`

**Interfaces:**
- Consumes: `getClientLang()`, `getClientMessages(lang)` from `src/client/i18n.mjs`; `data-default-unit`, `data-localized-slug`, `data-lang-switch` emitted by Task 4.
- Produces:
  - Per-locale unit storage keys `recipes_unit_mode_en` and `recipes_unit_mode_ro` in `src/client/recipe.js` (respecting `data-default-unit` when no explicit override is saved).
  - `content_language` automatically merged into GA4 events in `src/client/analytics.mjs`, plus `switch_language` click tracking on `[data-lang-switch]` (preserving `lbl_analytics_consent` unchanged).

- [ ] **Step 1: Write failing tests in `tests/search.test.mjs` and `tests/analytics.test.mjs`**

1. In `tests/search.test.mjs`: add `normalizes Romanian diacritics (comma-below and cedilla) for ASCII search queries`:
   - Test `normalizeText("Gogoși pufoase cu făină, lămâie și țelină — şţâî")` matches `"gogosi"`, `"faina"`, `"lamaie"`, `"telina"`, `"stai"`, and `filterAndSortRecipes` matches Romanian recipe fixtures when searching without diacritics.
2. In `tests/analytics.test.mjs`: add test confirming `CONSENT_STORAGE_KEY` remains `"lbl_analytics_consent"` (or verify via `buildAnalyticsPayload` helper that `content_language` is attached without mutating consent key).

- [ ] **Step 2: Run `tests/search.test.mjs` and `tests/analytics.test.mjs`**

Run: `node --test tests/search.test.mjs tests/analytics.test.mjs`
Expected: Confirm Romanian diacritic test result and any new helper failure before implementing.

- [ ] **Step 3: Update `src/client/explore.js`, `src/client/recipe.js`, and `src/client/analytics.mjs`**

- `explore.js`: read `getClientMessages(getClientLang())` for `resultsCount` (`"27 rețete"` / `"Se afișează X din Y rețete"`) and empty-state text (`"Nicio rețetă nu corespunde..."`); include `localized_slug` on `select_recipe`; wire `[data-lang-switch]` click tracking (`switch_language`).
- `recipe.js`: read `article.getAttribute("data-default-unit")` (`"grams"` on RO, `"original"` on EN) and per-locale storage key `recipes_unit_mode_${lang}` (only falling back to `defaultUnit` when unset); localize clipboard toast messages (`"Link copiat"`, `"Copiază linkul din bara de adrese"`); include `localized_slug` on recipe events and wire `[data-lang-switch]` tracking.
- `analytics.mjs`: keep `CONSENT_STORAGE_KEY = "lbl_analytics_consent"` untouched; attach `content_language: document.documentElement.lang || "en"` automatically inside `trackEvent()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/search.test.mjs tests/analytics.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/client/explore.js src/client/recipe.js src/client/analytics.mjs tests/search.test.mjs tests/analytics.test.mjs
git commit -m "feat: localize client interactions, per-locale unit defaults, and GA4 language params"
```

---

### Task 6: Bilingual Static Build & Full Romanian Translations (All 27 Recipes)

**Files:**
- Modify: `scripts/build.mjs`
- Modify: `scripts/recipe-add.mjs`
- Modify: `data/seed.sql`
- Modify: `data/recipes.sqlite`
- Test: `tests/build.test.mjs`

**Interfaces:**
- Consumes: Task 1 DB helpers (`getAllRecipes`, `assertCompleteTranslations`, `upsertRecipeTranslation`), Task 3 bilingual SEO (`renderSitemapXml`), Task 4 bilingual templates.
- Produces:
  - `buildSite(...) -> { recipeCount, roRecipeCount, pages }` writing `dist/index.html`, `dist/search-index.json`, `dist/recipes/*.html`, `dist/ro/index.html`, `dist/ro/search-index.json`, `dist/ro/retete/*.html`, and multilingual `dist/sitemap.xml`.
  - Complete Romanian translations for all 27 committed recipes synced into `data/recipes.sqlite` and `data/seed.sql`.

- [ ] **Step 1: Write failing tests in `tests/build.test.mjs`**

Add tests:
1. `buildSite generates full Romanian edition under dist/ro/ with localized slugs, Grame (g) default, hreflang, and zero broken/root-absolute links`:
   - Assert `result.roRecipeCount === result.recipeCount` (all 27 committed recipes translated).
   - Assert `dist/ro/index.html`, `dist/ro/search-index.json`, and 27 `dist/ro/retete/*.html` files exist.
   - Assert existing link checker scans **all 56 HTML files** (`28 EN + 28 RO`) with zero root-absolute URLs and zero broken relative `href`/`src` targets.
   - Assert `dist/ro/retete/scovergi-de-post.html` has `<html lang="ro">`, `data-default-unit="grams"`, `aria-pressed="true"` on `data-unit-toggle="grams"`, `hreflang="en"`, `hreflang="ro"`, `hreflang="x-default"`, unified `"Recipes by LBL"`, and `../../images/`.
2. `buildSite cleanly omits an untranslated EN recipe from /ro/ and throws on partial child translations`:
   - Insert a new EN-only recipe → `buildSite()` succeeds, EN page omits `hreflang="ro"` and `[data-lang-switch]`, `/ro/retete/` does not include it.
   - Add a `recipe_translations` row for `ro` without `ingredient_translations` → `buildSite()` throws descriptive completeness error.

- [ ] **Step 2: Run `tests/build.test.mjs` to verify new tests fail**

Run: `node --test tests/build.test.mjs`
Expected: FAIL (`roRecipeCount` undefined / `dist/ro/` not generated).

- [ ] **Step 3: Update `scripts/build.mjs` and `scripts/recipe-add.mjs`**

- In `scripts/build.mjs`:
  - Call `assertCompleteTranslations(db, "ro")` before writing output.
  - Fetch EN and RO catalogs (`getAllRecipes`, `getAllCategories`, `getAllTags`, `getRecipeVariants`, `getRelatedRecipes` for each locale).
  - Build EN pages (`dist/index.html`, `dist/search-index.json`, `dist/recipes/<en-slug>.html`) with `alternateLangHref` & `alternates` only when `recipe.alternateSlugs.ro` exists.
  - Build RO pages (`dist/ro/index.html`, `dist/ro/search-index.json`, `dist/ro/retete/<ro-slug>.html`) with `assetBase: "../"` (Explore) and `"../../"` (Recipe).
  - Build multilingual `dist/sitemap.xml` combining all EN + RO URL entries with paired `xhtml:link` alternates.
- In `scripts/recipe-add.mjs`: support optional `translations: { ro: { ... } }` inside `createRecipeFromInput` (calling `upsertRecipeTranslation` before `dumpDatabase`), keeping all existing CLI/test contracts unchanged.

- [ ] **Step 4: Seed complete, natural culinary Romanian translations for all 27 recipes**

- Translate all 27 recipes using the canonical Romanian categories, difficulties, and 27 slugs in Spec Section 7, including natural Romanian titles, summaries, descriptions, servings, Chef's Notes (preserving `"! "` warning prefixes), variation group/pill labels, image alts, every ingredient (`item_text` + `item_text_grams`), every step (`title` + `instruction`), and every tag.
- Insert into `data/recipes.sqlite` via a reproducible script (or `upsertRecipeTranslation`), run `npm run db:dump` to regenerate `data/seed.sql`, then run `npm run db:seed` + `npm run build` to prove zero drift.

- [ ] **Step 5: Run full test suite (`npm test`)**

Run: `npm test`
Expected: ALL tests pass (including `db.test.mjs` zero-drift check and `build.test.mjs` 56-page validation).

- [ ] **Step 6: Commit**

```bash
git add scripts/build.mjs scripts/recipe-add.mjs data/seed.sql data/recipes.sqlite tests/build.test.mjs
git commit -m "feat: build bilingual EN/RO site and seed Romanian translations for all 27 recipes"
```

---

### Task 7: Visual, Mobile Overflow & Diagnostics Verification

**Files:**
- Verify only (fix any visual or diagnostic findings inline before final commit).

- [ ] **Step 1: Run `npm run build && npm test && npm run design:lint`**

Expected: `Built 27 EN + 27 RO recipes (56 HTML pages) into dist/`, 0 test failures, 0 `design:lint` errors.

- [ ] **Step 2: Run IDE/LSP diagnostics on modified HTML/CSS/JS files**

Prefer `webstorm` MCP (`get_file_problems`, `errorsOnly: false`); fall back to `web-lsp` (`lsp_diagnostics`) if WebStorm is closed. Resolve any errors or warnings.

- [ ] **Step 3: Visually verify mobile (`320px`, `384px`), tablet (`768px`), and desktop (`1280px`) renders on both EN and RO**

Serve `dist/` locally and capture headless Chrome screenshots + live DOM checks on:
- `/` (EN Explore) and `/ro/` (RO Explore)
- `/recipes/scovergi-vegan-romanian-doughnuts.html` and `/ro/retete/scovergi-de-post.html`
Verify:
- Zero horizontal overflow in `.site-header__inner` at `320px` and `384px` (Samsung S25 Ultra).
- Clicking `RO` / `EN` navigates directly between matched EN and RO recipes.
- Opening `/ro/retete/scovergi-de-post.html` defaults to `Grame (g)` while EN defaults to `Original`, and toggling units preserves checked checkboxes.
- Opening Conversion Guide on `/ro/` displays Romanian categories, units, calculator output, and tips.
- Zero broken images (`naturalWidth > 0`) and zero browser console errors.

- [ ] **Step 4: Commit any polish fixes (if any) and verify clean `git status`**

Run: `git status`
Expected: clean working tree ready for push/deploy when user requests it.
