# Bilingual RO/EN Support — Design Document

**Date:** 2026-12-05
**Status:** Approved
**Repository:** `Recipes by LBL` (`/home/bogdan/Personal/recipes`)
**Target Site:** `https://langhebogdan.github.io/recipes/`

---

## 1. Intent & Why

Recipes by LBL is currently published exclusively in English on GitHub Pages. Because English recipe keywords face intense global competition in Google Search, adding a complete, statically generated **Romanian (`/ro/`)** edition alongside **English (`/`)** unlocks lower-competition Romanian search queries (e.g. *scovergi de post*, *gogoși pufoase*, *frigănele*, *ghiveci de legume*, *sos de piper verde*) while preserving every existing English URL already submitted to Google Search Console.

Because GitHub Pages serves static files with no server-side content negotiation, client-side-only translation on a single URL cannot rank reliably for Romanian searches. Every language must ship as distinct, self-contained static HTML pages with localized URLs, `<html lang>`, Schema.org `Recipe` JSON-LD, bidirectional `hreflang`, and localized search indices.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Publish full static **English** (`/recipes/...`) and **Romanian** (`/recipes/ro/...`) editions from a single SQLite source of truth (`data/recipes.sqlite` + `data/schema.sql` + `data/seed.sql`) with zero runtime npm dependencies.
- Translate **100% of all 27 existing recipes** (titles, summaries, descriptions, categories, cuisines, difficulties, servings, Chef's Notes, variation group/pill labels, image alts, ingredients in both original and gram forms, steps, and tags) into natural culinary Romanian.
- Use localized Romanian URLs (`/recipes/ro/retete/<slug-ro>.html`) and full SEO annotations (`hreflang="en"`, `hreflang="ro"`, `hreflang="x-default"`, `og:locale`, Schema.org `inLanguage`, and multilingual `sitemap.xml` with `xhtml:link`).
- Default Romanian recipe pages to **Grame (`g`)** (with one-click toggle to `Original`) while keeping English recipe pages defaulting to **Original** (with one-click toggle to `Grams (g)`).
- Provide an instant **RO | EN** switcher in the header that navigates directly to the matching recipe or explore page in the other language, keeping mobile viewports (`320px`, `360px`, `384px` Samsung S25 Ultra) completely overflow-free.
- Localize all UI chrome, search/filter feedback, toast messages, GA4 consent banner, and the Measurement Conversion Guide modal.

### Non-Goals
- Automatic browser-language redirects on `/` via JavaScript (hurts SEO crawlers and breaks predictable URL sharing).
- Third-party translation APIs, CMS integrations, or runtime i18n npm packages.
- Translating external `source_url` destinations or generating separate photos per language (both editions share `images/*.webp`).
- Adding a third language in this milestone (though the schema supports it cleanly).

### Anti-Goals (What Would Make This Fail)
- Publishing untranslated or half-English fallback pages under `/ro/` (creates thin/duplicate-language content in Google Search).
- Breaking or moving any existing English URL (`/recipes/`, `/recipes/recipes/<slug>.html`).
- Re-introducing horizontal overflow in the mobile header on `320px–384px` screens when adding the language switcher.
- Prompting a user twice for GA4 analytics consent when switching between EN and RO.
- Losing checked ingredient checkboxes when toggling units, or breaking `recipes.sqlite` ↔ `schema.sql + seed.sql` zero-drift parity.

---

## 3. Constraints

- **Stack:** Zero runtime npm dependencies; Node `>=22.13.0` (`node:sqlite`), plain HTML + CSS + vanilla JS ES modules, Hearth design system (`DESIGN.md` must continue to pass `npm run design:lint` with 0 errors).
- **Subpath Hosting:** Deployed at `https://langhebogdan.github.io/recipes/`; zero root-absolute asset URLs (`/...`) anywhere in generated HTML.
- **Database Integrity:** `data/recipes.sqlite` must stay deterministically reproducible from `data/schema.sql` + `data/seed.sql` (`npm run db:dump` / `npm run db:seed` round-trip test).
- **Header Budget:** Sticky header height stays `4rem`, using the culinary **LBL** SVG logo across all viewports; all header nav items must keep `flex-shrink: 0; white-space: nowrap;`.

---

## 4. Architectural Approaches Considered

| Approach | Summary | Trade-offs | Verdict |
|---|---|---|---|
| **A. Relational Translation Tables in SQLite** | Keep canonical metadata + EN text in existing tables (`recipes`, `ingredients`, `steps`, `tags`) and add 4 `FOREIGN KEY ... ON DELETE CASCADE` translation tables (`recipe_translations`, `ingredient_translations`, `step_translations`, `tag_translations`) keyed by `(entity_id, lang)`. Store static UI/conversion strings in `src/i18n/{en,ro}.mjs`. | Single SQLite source of truth, DB-enforced `UNIQUE(lang, slug)` and referential integrity across ingredients/steps, clean `seed.sql` diffs, scales to future languages. Requires 4 new tables and `LEFT JOIN` hydration in `db.mjs` / `db-dump.mjs`. | **Selected by user** |
| **B. Parallel `*_ro` Columns on Existing Tables** | Add `slug_ro`, `title_ro`, `summary_ro`, `item_text_ro`, `instruction_ro`, etc. directly onto existing tables. | Slightly shorter queries, but bloats `recipes` to ~35 columns, makes `seed.sql` hard to review, and hardcodes exactly 2 languages. | Rejected |
| **C. External JSON Translation Overlay (`data/translations/ro.json`)** | Leave SQLite EN-only and map RO strings by slug + array index in JSON. | Zero schema changes, but splits source of truth across two formats; reordering/editing an ingredient or step in SQLite can silently desync translations. | Rejected |

---

## 5. URL & Directory Topology

```text
dist/
├── index.html                           # EN Explore  (assetBase="./",  homeHref="./")
├── search-index.json                    # EN search index
├── favicon.svg                          # Shared LBL culinary favicon
├── sitemap.xml                          # 56 URLs (28 EN + 28 RO) with xhtml:link hreflang
├── robots.txt                           # Points to sitemap.xml
├── .nojekyll
├── google632d87e6f444d7a9.html          # Search Console verification (untouched)
├── styles/{reset.css,styles.css}        # Shared stylesheets
├── client/{explore.js,recipe.js,...}    # Shared client ES modules
├── images/*.webp                        # Shared 27 recipe WebP photos
├── recipes/
│   └── <en-slug>.html                   # EN Recipe   (assetBase="../", homeHref="../")
└── ro/
    ├── index.html                       # RO Explore  (assetBase="../", homeHref="./")
    ├── search-index.json                # RO search index
    └── retete/
        └── <ro-slug>.html               # RO Recipe   (assetBase="../../", homeHref="../")
```

### Template Path Separation (`renderLayout`)
Because `assetBase` and `homeHref` diverge inside `/ro/`, `renderLayout()` accepts them as separate parameters:
- **EN Explore:** `assetBase: "./"`, `homeHref: "./"`, `alternateLangHref: "./ro/"`
- **EN Recipe:** `assetBase: "../"`, `homeHref: "../"`, `alternateLangHref: "../ro/retete/<ro-slug>.html"` (omitted if no RO translation exists)
- **RO Explore:** `assetBase: "../"`, `homeHref: "./"`, `alternateLangHref: "../"`
- **RO Recipe:** `assetBase: "../../"`, `homeHref: "../"`, `alternateLangHref: "../../recipes/<en-slug>.html"`

All relative links remain subpath-safe and are verified by the existing broken-link / no-root-absolute-URL test in `tests/build.test.mjs`.

---

## 6. SQLite Schema & Data Layer (Approach A)

### New Translation Tables (`data/schema.sql`)
Existing tables (`recipes`, `ingredients`, `steps`, `tags`, `recipe_tags`) stay unchanged and remain the canonical English + non-linguistic store (images, prep/cook minutes, calories, `source_url`, `variant_group`, `created_at`). Four relational translation tables are added:

```sql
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
```

### Hydration & Query Contract (`scripts/db.mjs`)
- Add locale-aware retrieval: `getAllRecipes(db, { lang = "en" } = {})`, `getRecipeBySlug(db, slug, { lang = "en" } = {})`, `getAllCategories(db, { lang = "en" } = {})`, `getAllTags(db, { lang = "en" } = {})`, `getRecipeVariants(db, recipe, { lang = "en" } = {})`, `getRelatedRecipes(db, recipe, limit = 3, { lang = "en" } = {})`.
- When `lang === "en"`, queries behave identically to today (preserving backward compatibility for all existing tests and callers) and additionally attach `alternateSlugs: { ro?: string }` so templates can build `hreflang` and header language-switch links.
- When `lang !== "en"` (e.g. `"ro"`):
  - `getAllRecipes(db, { lang: "ro" })` uses an `INNER JOIN recipe_translations` on `lang = 'ro'`, returning **only** recipes that have a `ro` translation row (untranslated recipes are cleanly omitted from `/ro/` and their EN pages omit `hreflang="ro"`).
  - Each hydrated recipe object exposes the exact same shape (`slug`, `title`, `summary`, `description`, `category`, `cuisine`, `difficulty`, `servings`, `notes`, `variantGroupTitle`, `variantLabel`, `imageAlt`, `ingredients`, `ingredientItems`, `steps`, `tags`) populated from the translation tables, plus `canonicalSlug` (EN slug), `canonicalCategory` (EN category), and `alternateSlugs: { en: row.slug }` for cross-linking and analytics.
  - **Strict completeness invariant (architect call):** If a recipe *does* have a `recipe_translations` row for `ro` but is missing any corresponding `ingredient_translations`, `step_translations`, or `tag_translations` row (for example, after adding a new ingredient/step to an already-translated EN recipe), `buildSite()` **throws a descriptive error and fails the build** (matching the existing missing-image fail-fast behavior) so an already-indexed `/ro/retete/` URL can never silently 404 or publish half-English content.
- Add `upsertRecipeTranslation(db, recipeId, lang, translationInput)` helper for seeding, batch import, and future CLI authoring.
- `scripts/db-dump.mjs` exports all 4 translation tables deterministically in `data/seed.sql` (ordered by primary key) and `tests/db.test.mjs` verifies round-trip parity including Romanian diacritics (`ă â î ș ț`).

### Authoring Future Recipes (`scripts/recipe-add.mjs`)
- Keep `npm run recipe:add` working for English-first authoring with zero breaking flag changes, and support optional `--lang ro` / `--translation-json` or post-add translation via `upsertRecipeTranslation` (builder may choose the cleanest CLI ergonomics, leaving existing CLI tests passing).
- If a newly added recipe does not yet have a `ro` translation, `build.mjs` cleanly publishes its EN page without `hreflang="ro"` and omits it from `/ro/` until translated, logging an informational count during build.

---

## 7. Romanian Localization Plan

### Brand Name & UI Chrome (`src/i18n/` + `src/client/i18n.mjs`)
- **Unified Brand Name:** Keep **`Recipes by LBL`** unchanged across both English and Romanian editions (`<title>` suffix, `og:site_name`, Schema.org `WebSite.name` / `Recipe.author.name`, header `sr-only` text, and footer copyright). Localize only page/section descriptors (e.g., EN `Recipes by LBL — Explore` / `Recipes by LBL Catalog`, RO `Recipes by LBL — Explorează rețete` / `Catalog Recipes by LBL`, `Scovergi de post — Recipes by LBL`).
- Extract all UI strings into `src/i18n/en.mjs` and `src/i18n/ro.mjs` (header, footer, explore intro, search placeholder, category/sort dropdowns, tag filter "All Recipes" / "Toate rețetele", results count singular/plural, empty state, quick specs, spec labels, Ingredients / Ingrediente, About This Dish / Despre acest preparat, Step-by-Step Instructions / Mod de preparare, Chef's Notes & Tips / Sfaturile bucătarului, More Recipes / Alte rețete, Variation Switcher labels, toast messages, GA4 consent banner, Conversion Guide headings/labels/tips).
- Client scripts (`explore.js`, `recipe.js`, `conversions.mjs`) read the active locale from `document.documentElement.lang` (`"ro"` vs `"en"`) and pull client-side dynamic strings + localized conversion table labels (`CONVERSION_GROUPS`, `UNIT_OPTIONS`, `VOLUME_REFERENCE`, `KITCHEN_TIPS`) while sharing the single numeric `gramsPerCup` conversion dataset (`conversions-data.mjs`).
- `formatMinutes(minutes, lang)` formats durations naturally: EN `"1 hr 20 min"` / `"15 min"`, RO `"1 h 20 min"` / `"15 min"`.
- `search-core.mjs` diacritic normalization is explicitly unit-tested against Romanian characters (`ă`, `â`, `î`, `ș`, `ț`, `ş`, `ţ`) so typing `"gogosi"`, `"friganele"`, `"faina"`, or `"clatite"` matches `"Gogoși"`, `"Frigănele"`, `"făină"`, `"Clătite"`.

### Canonical Romanian Taxonomies
| EN Category | RO Category |
|---|---|
| Breakfast | Mic dejun |
| Desserts | Deserturi |
| Dinner | Cină |
| Drinks | Băuturi |
| Lunch | Prânz |
| Sauces & Stocks | Sosuri și supe de bază |
| Sides | Garnituri |
| Snacks | Gustări |

| EN Difficulty | RO Difficulty |
|---|---|
| Easy | Ușor |
| Medium | Mediu |
| Advanced | Avansat |

### Proposed Romanian Slugs for All 27 Existing Recipes
| EN Slug | Proposed RO Slug (`/ro/retete/<slug>.html`) |
|---|---|
| `pancakes` | `clatite-americane-pancakes` |
| `honey-glazed-chicken-thighs` | `pulpe-de-pui-glazurate-cu-miere` |
| `blueberry-lime-mint-fizz` | `limonada-cu-afine-lime-si-menta` |
| `creamed-spinach` | `spanac-cremos` |
| `classic-berry-parfait` | `parfait-clasic-cu-fructe-de-padure` |
| `tropical-mango-kiwi-coconut-parfait` | `parfait-tropical-cu-mango-kiwi-si-cocos` |
| `chia-pudding-parfait-grapes-pear` | `parfait-cu-budinca-de-chia-struguri-si-para` |
| `roasted-plum-parfait-cinnamon-walnuts` | `parfait-cu-prune-coapte-scortisoara-si-nuci` |
| `fig-pomegranate-pistachio-parfait` | `parfait-cu-smochine-rodie-si-fistic` |
| `fluffy-romanian-doughnuts-gogosi` | `gogosi-pufoase-cu-lapte-oua-si-lamaie` |
| `scovergi-vegan-romanian-doughnuts` | `scovergi-de-post` |
| `brown-bone-stock` | `supa-de-baza-bruna-de-oase` |
| `basic-chicken-stock` | `supa-de-baza-de-pui` |
| `darjeeling-earl-grey-tea` | `ceai-darjeeling-earl-grey` |
| `cappuccino-freddo` | `cappuccino-freddo` |
| `friganele-romanian-french-toast` | `friganele` |
| `classic-grilled-cheese-sandwich` | `sandvis-cald-cu-branza-la-tigaie` |
| `schnitzel` | `snitel-clasic` |
| `beef-entrecote-cast-iron` | `antricot-de-vita-la-tigaie-de-fonta` |
| `honey-mustard-pork-tenderloin` | `muschiulet-de-porc-cu-miere-si-mustar` |
| `ghiveci-de-legume-romanian-vegetable-stew` | `ghiveci-de-legume` |
| `pan-roasted-zucchini-tomato-concasse` | `dovlecei-la-tigaie-cu-rosii-concasse` |
| `roasted-beet-blueberry-salad` | `salata-de-sfecla-coapta-cu-afine` |
| `corn-tortillas` | `tortilla-de-casa-din-faina-de-porumb` |
| `tempura-batter` | `aluat-tempura` |
| `green-peppercorn-sauce` | `sos-de-piper-verde-fara-alcool` |
| `garlic-mayonnaise-aioli` | `maioneza-cu-usturoi-aioli` |

*(Builder may refine individual RO slugs slightly for natural phrasing as long as each is unique, lowercase ASCII kebab-case, and matches the Romanian title.)*

---

## 8. UX & Header Layout Details

### Language Switcher & Mobile Budget (`< 640px`)
Add a compact segmented/pill language link in `.site-nav` styled in Hearth tokens (showing the target language or compact `EN | RO` toggle with `hreflang` and `aria-current="true"` on the active language):
- **Desktop (`>= 640px`):**
  - Explore: `[LBL logo] .......... [EN | RO] [Conversions / Conversii] [27 recipes / 27 rețete]`
  - Recipe: `[LBL logo] .......... [EN | RO] [Conversions / Conversii] [← All Recipes / ← Toate rețetele]`
- **Mobile (`< 640px`, verified down to `320px` & `384px` Samsung S25 Ultra):**
  - Hide `.site-nav__badge` (`27 recipes` / `27 rețete`) on `< 640px` (the exact live recipe count is already displayed in `.results-toolbar__count` right beneath the search panel).
  - Use a single compact language pill button/link (e.g. `RO` on EN pages, `EN` on RO pages, with `aria-label="Switch to Romanian"` / `"Schimbă în engleză"`) on mobile, or a compact two-segment `EN|RO` toggle if it fits with >= 16px spare room at `320px`.
  - On mobile recipe pages, shorten the back link label visually to `Rețete` / `Recipes` (via responsive span) so `[LBL logo] ... [RO] [Conversii] [← Rețete]` fits cleanly at `320px` and `384px` with zero overflow.
- Clicking the switcher navigates directly via standard `<a href="..." hreflang="...">` (works without JS, triggers Cross-Document View Transitions smoothly, and preserves semantic crawlability for Googlebot).

### Default Unit Mode Per Locale
- Recipe `<article>` emits `data-default-unit="original"` on EN and `data-default-unit="grams"` on RO.
- Server-rendered HTML renders the locale's default unit text directly into each `<span data-ingredient-text>` and sets `aria-pressed="true"` on the matching button (`Grame (g)` on RO, `Original` on EN), so first paint, print, and non-JS crawlers see the right units immediately.
- `recipe.js` stores explicit user overrides per locale (`recipes_unit_mode_en` and `recipes_unit_mode_ro`) so toggling units in one language never unexpectedly overrides the other language's default.

---

## 9. SEO & Analytics Specification

### Per-Page `<head>` (`src/templates/seo.mjs`)
- `<html lang="en">` on EN pages, `<html lang="ro">` on RO pages.
- Self-referencing `<link rel="canonical" href="<page-absolute-url>" />`.
- Bidirectional `hreflang` links on every page that has a counterpart:
  ```html
  <link rel="alternate" hreflang="en" href="https://langhebogdan.github.io/recipes/recipes/scovergi-vegan-romanian-doughnuts.html" />
  <link rel="alternate" hreflang="ro" href="https://langhebogdan.github.io/recipes/ro/retete/scovergi-de-post.html" />
  <link rel="alternate" hreflang="x-default" href="https://langhebogdan.github.io/recipes/recipes/scovergi-vegan-romanian-doughnuts.html" />
  ```
- `<meta property="og:locale" content="ro_RO" />` and `<meta property="og:locale:alternate" content="en_US" />` on RO pages (and vice versa on EN pages).
- Schema.org JSON-LD:
  - `WebSite` & `ItemList` on both `/` and `/ro/` with `inLanguage`, unified `WebSite.name: "Recipes by LBL"`, localized `ItemList.name` (`"Recipes by LBL Catalog"` vs `"Catalog Recipes by LBL"`), and language-matching `SearchAction` target (`/?q=...` vs `/ro/?q=...`).
  - `Recipe` JSON-LD includes `inLanguage` (`"en"` or `"ro"`), unified `author.name: "Recipes by LBL"`, localized recipe fields, and `recipeIngredient` matching the page's default unit mode (grams on RO, original on EN).

### Multilingual `sitemap.xml`
- Declare `xmlns:xhtml="http://www.w3.org/1999/xhtml"` on `<urlset>`.
- Emit all 56 `<url>` entries (EN Explore, RO Explore, 27 EN recipes, 27 RO recipes), each including `<xhtml:link rel="alternate" hreflang="en|ro|x-default" href="..." />` for its language pair.

### GA4 Analytics
- Reuse the existing production Consent Mode v2 `localStorage` key (`lbl_analytics_consent` in `src/client/analytics.mjs`) across EN and RO so returning users are never prompted twice.
- **Canonical analytics identifiers (architect call):** Include `content_language` (`"en"` or `"ro"`) on all tracked events, keep `recipe_slug` and `recipe_category` populated with the canonical EN identifiers (via `data-recipe-slug` / `data-recipe-category` or `data-canonical-*` attributes) alongside `localized_slug` so GA4 aggregates total cooks/views per recipe across both languages automatically while still allowing per-language breakdown. Track `switch_language` (`from_lang`, `to_lang`, `page_type`) when clicking the header switcher.

---

## 10. Verification & Testing Plan

- **Unit & Integration Tests (`npm test`):**
  - `tests/db.test.mjs`: translation table constraints (`UNIQUE(lang, slug)`, cascade deletes), `getAllRecipes(db, { lang: "ro" })` completeness, `db:dump` ↔ `db:seed` round-trip preserving Romanian diacritics (`ă â î ș ț`), and exclusion of untranslated recipes from `/ro/`.
  - `tests/build.test.mjs`: verifies `dist/ro/index.html`, `dist/ro/search-index.json`, 27 `dist/ro/retete/*.html` pages, zero root-absolute URLs, zero broken local links/assets across all 56 HTML files, default `Grame (g)` initial HTML on `/ro/`, and clean HTML entity escaping on translated content.
  - `tests/seo.test.mjs`: verifies bidirectional `hreflang="en"`, `hreflang="ro"`, `hreflang="x-default"` in HTML and `sitemap.xml`, `og:locale`, and Schema.org `inLanguage` + localized `Recipe` fields.
  - `tests/search.test.mjs`: verifies Romanian diacritic-insensitive search (`gogosi` → `Gogoși`, `friganele` → `Frigănele`, `faina` → `făină`, `clatite` → `Clătite`).
  - `tests/conversions.test.mjs`: verifies localized RO conversion data stays 1:1 in IDs and numeric `gramsPerCup` with EN.
- **Visual & Browser Verification:**
  - Headless Chrome / DevTools checks at `320px`, `384px`, `768px`, and `1280px` on both EN and RO Explore + Recipe pages confirming zero horizontal header overflow, working `RO ↔ EN` switching, `Grame (g)` default on `/ro/`, localized Conversion Guide modal, and 0 console errors.
  - `npm run design:lint` passes with 0 errors.

---

## 11. Decisions Left to the Builder

- Exact file layout inside `src/i18n/` and how client-side strings are shared between build templates and browser ES modules (keeping zero runtime npm dependencies and minimal duplication).
- Exact visual styling of the compact language switcher (`RO` / `EN` single-pill vs segmented pill on desktop, within Hearth tokens and zero mobile overflow at `320px`).
- Natural culinary wording of the 27 Romanian translations (preserving traditional Romanian terminology, accurate measurements, and `"! "` warning prefixes on Chef's Notes).
- CLI flags for adding/updating translations in `scripts/recipe-add.mjs` (or a companion helper script) without breaking existing CLI usage/tests.
