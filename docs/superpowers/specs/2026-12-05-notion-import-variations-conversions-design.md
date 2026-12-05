# Notion Recipe Import, Variations & Local Conversions — Design Spec

**Date:** 2026-12-05
**Repository:** `/home/bogdan/Personal/recipes` (`Recipes by LBL`, GitHub Pages static site)
**Status:** Draft — awaiting user approval

---

## 1. Intent & Why

Import Bogdan's personal Notion `Recipe book` (`Recipe Details` database, 26 entries) into the **Recipes by LBL** static cookbook without duplicates, while upgrading the site to handle two real-world cooking needs exposed by the Notion data:

1. **Recipe Variations:** Several recipes belong to natural families (5 Yogurt Parfaits, 2 Romanian Doughnuts, 2 Homemade Stocks). Readers should be able to move effortlessly between variations while keeping every recipe discoverable via search, shareable by direct link, and individually indexed for SEO and GA4 analytics.
2. **Grams & Measurement Conversions:** Bakers and cooks benefit from switching between original volume/kitchen units and exact gram weights—plus referencing a quick conversion guide—without relying on external paid/rate-limited APIs or exposing API keys on a static GitHub Pages host.
3. **Visual & Language Coherence:** All 27 recipes (4 existing + 23 new) should read uniformly in English (preserving traditional Romanian dish names in titles/parentheses) and feature cohesive warm editorial 4:3 food photography generated via Nano Banana (`gemini-nano-banana-2.1`).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Import all **23 non-duplicate recipes** from Notion into `data/seed.sql` / `data/recipes.sqlite` (bringing the catalog from 4 to **27 recipes**).
- Enrich the **3 existing duplicate recipes** (`pancakes`, `honey-glazed-chicken-thighs`, `blueberry-lime-mint-fizz`) with missing Notion data (`Cal/100g`, Chef's Notes, gram conversions, and the blender variation note on Fizz) without creating duplicate pages.
- Standardize all recipe text (titles, summaries, descriptions, ingredients, steps, notes) into clear culinary **English**, preserving traditional names (e.g., *Ghiveci de Legume (Romanian Vegetable Stew)*, *Scovergi (Vegan Romanian Doughnuts)*, *Frigănele (Romanian French Toast)*, *Gogoși*).
- Generate **23 new editorial 4:3 (`1200×896`) WebP photos** using `gemini-nano-banana-2.1` matching the site's Hearth visual style (no Notion images kept).
- Support **Recipe Variations** via a dedicated Variation Switcher bar on variation pages, smooth cross-document View Transitions, and subtle family badges on Explore cards.
- Support **Original ↔ Grams (g)** instant toggling on every recipe's Ingredients panel (persisted in `localStorage`, preserving checked ingredient states) plus a built-in **Kitchen Conversion Guide & Quick Converter** modal powered by the local table from `tmp/📊 Measurement Conversion Guide...md`.
- Preserve rich Notion metadata: **Chef's Notes & Tips** (including highlighted critical technique/safety callouts), **Difficulty**, **`kcal / 100g`** labeling, and optional **Source** link.
- Keep zero runtime npm dependencies, 100% static GitHub Pages output, passing `npm test` and `npm run design:lint`, and clean GA4 tracking.

### Non-Goals
- Bilingual RO/EN interface or language toggle (deferred to a separate future feature).
- Live two-way sync or runtime API calls to Notion.
- Backend proxy servers or external conversion APIs (Wolfram Alpha, RapidAPI).
- Removing or breaking existing recipe slugs (`pancakes`, `honey-glazed-chicken-thighs`, `blueberry-lime-mint-fizz`, `creamed-spinach`).

### Anti-Goals
- **No exposed secrets or client-side API keys** anywhere in `dist/` or git history.
- **No broken checkbox state** when toggling between Original and Grams units.
- **No duplicate recipes** in the catalog or sitemap.
- **No visual drift** from the Hearth design system tokens in `DESIGN.md`.

---

## 3. Approaches Considered & Decisions

### 3.1 Recipe Variations
| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **Approach A: Individual SEO pages + Variation Switcher bar** | Each variation stays a standalone static HTML page (`/recipes/<slug>.html`) linked via `variant_group`, `variant_group_title`, and `variant_label`. A pill switcher bar on each variation page jumps cleanly between siblings, enhanced with CSS Cross-Document View Transitions. | Slightly more cards on Explore, mitigated by family badges and instant search; **superior SEO** (individual JSON-LD `Recipe` per variation), direct bookmarking/sharing, granular GA4 tracking, and clean handling of variations with different categories/diets (e.g. Vegan Snack Scovergi vs Vegetarian Dessert Gogoși). | **Chosen (user approved)** |
| **Approach B: Single JS-tabbed page per family** | Combine a family onto one HTML page and swap content via JS tabs. | Fewer Explore cards, but degrades SEO to one URL/schema per family, complicates sharing specific variations, and forces mixed categories/diets onto one record. | Rejected |

### 3.2 Measurement Conversions
| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **Local dual-unit SQLite + static Conversion Guide & Quick Converter modal** | Store `item_text` and `item_text_grams` side-by-side per ingredient row (19/23 new Notion recipes already include grams; remaining ~7 recipes converted using `tmp/📊 Measurement Conversion Guide...md`), plus a zero-dependency client-side Quick Converter + Reference Chart modal. | Zero API cost, zero exposed keys, 0 ms response, works offline & in print, fits static GitHub Pages architecture. Covers common kitchen ingredients rather than arbitrary esoteric foods. | **Chosen (our recommendation)** |
| **Wolfram Alpha / RapidAPI** | Call external API for live ingredient-to-gram conversion. | Requires a backend proxy to avoid leaking API keys on static GitHub Pages, incurs rate limits/latency, breaks offline use, and duplicates gram data already present in Notion. | Rejected |

### 3.3 Images & Language
- **Images:** Generate all 23 new recipe images via Nano Banana (`gemini-nano-banana-2.1`, 4:3, converted to `1200×896` WebP) instead of mixing the 3 inconsistent Notion photos. **(User approved)**
- **Language:** Standardize all 27 recipes in English while keeping traditional Romanian names in titles/parentheses. **(User approved)**

---

## 4. Detailed Architecture & Data Design

### 4.0 Notion Data Ingestion & Normalization
- **Source:** Notion page `Recipe book` (`https://app.notion.com/p/Recipe-book-b97b0a94892b4f0688032460becfd257`), inline database `Recipe Details` (`8f893d0e17854858a867f553d9592cae`), data source `collection://5d2308f6-c338-4001-a10b-c9b2c11cfa8b`.
- **Retrieval:** One-time read via Notion MCP (`notion-query-data-sources`, `mode: "rows"`, `limit: 100` → 26 rows, `has_more: false`; all recipe data resides in database properties, with blank page bodies). During implementation, export/stage the fetched rows into a temporary scratch JSON under `<artifactDir>/scratch/` (never committed to git) so normalization and verification are deterministic.
- **Field Mapping & Authoring Rules:**
  - `summary` & `description` (`NOT NULL` in SQLite, absent in Notion): author concise, appetizing English copy for each of the 23 new recipes directly from its Notion title, ingredients, instructions, and notes (matching the tone of the existing 4 recipes).
  - `image_alt` (`NOT NULL`): author descriptive editorial alt text matching each Nano Banana prompt.
  - `Ingredients` & `Ingredients (Grams)`: strip Notion markup (`<br />`, `<b>`, `1⇒`, `•`), translate any Romanian entries (`Darjeeling Earl Grey`, `Ghiveci de legume`, `Garlic Mayonnaise (Aioli)`, `Scovergi`) cleanly into English, and align `item_text` and `item_text_grams` 1-to-1 per row. For the ~7 recipes lacking Notion gram values (`pancakes`, `honey-glazed-chicken-thighs`, `blueberry-lime-mint-fizz`, `creamed-spinach`, `schnitzel`, `tempura-batter`, `ghiveci-de-legume-romanian-vegetable-stew`), compute gram equivalents using `tmp/📊 Measurement Conversion Guide 28913e2f014b81a8b0c8fb1c098961dc.md`.
  - `Instructions`: split on `<br />`/numbered prefixes into clean `steps` rows, extracting bold step titles (`<b>Title:</b> ...` → `step.title`) when present.
  - `Notes`: strip HTML tags; convert lines wrapped in Notion's `<span color="orange_bg">...</span>` callout styling into `! `-prefixed warning lines so they render as highlighted Chef's Note callouts.
  - `Source`: preserve valid `http(s)://` URLs (`classic-grilled-cheese-sandwich`, `scovergi-vegan-romanian-doughnuts`), omit empty values.

### 4.1 Catalog Inventory (27 Recipes Total)

**Existing 4 recipes (3 enriched from Notion, 1 unchanged):**
1. `pancakes` — enrich with `calories: 200`, `difficulty: "Easy"`, gram equivalents, mixer speed notes.
2. `honey-glazed-chicken-thighs` — enrich with `calories: 213`, `difficulty: "Medium"`, gram equivalents, critical Chef's Note (*"Before putting the pan in the oven, remove the orange peel."*).
3. `blueberry-lime-mint-fizz` — enrich with `difficulty: "Easy"`, gram equivalents, Chef's Note with the blender variation from Notion.
4. `creamed-spinach` — keep existing (already has dual units in text; populate clean `item_text_grams` + `difficulty: "Easy"`).

**23 New Recipes from Notion:**
- **Family 1 — `yogurt-parfait` ("Yogurt Parfaits", 5 variations):**
  5. `classic-berry-parfait` — label: `Classic Berry` (Breakfast)
  6. `tropical-mango-kiwi-coconut-parfait` — label: `Tropical Mango` (Breakfast)
  7. `chia-pudding-parfait-grapes-pear` — label: `Chia & Pear` (Breakfast)
  8. `roasted-plum-parfait-cinnamon-walnuts` — label: `Roasted Plum` (Breakfast)
  9. `fig-pomegranate-pistachio-parfait` — label: `Fig & Pomegranate` (Breakfast)
- **Family 2 — `romanian-doughnuts` ("Romanian Doughnuts", 2 variations):**
  10. `fluffy-romanian-doughnuts-gogosi` — label: `Milk & Eggs (Gogoși)` (Desserts)
  11. `scovergi-vegan-romanian-doughnuts` — label: `Vegan (Scovergi)` (Snacks)
- **Family 3 — `homemade-stocks` ("Homemade Stocks", 2 variations):**
  12. `brown-bone-stock` — label: `Brown Bone Stock` (Sauces & Stocks)
  13. `basic-chicken-stock` — label: `Chicken Stock` (Sauces & Stocks)
- **Standalone New Recipes (14 recipes):**
  14. `darjeeling-earl-grey-tea` (Drinks, Indian)
  15. `cappuccino-freddo` (Drinks, Greek)
  16. `friganele-romanian-french-toast` (Breakfast, Romanian)
  17. `classic-grilled-cheese-sandwich` (Lunch, American)
  18. `schnitzel` (Dinner, Austrian)
  19. `beef-entrecote-cast-iron` (Dinner, French)
  20. `honey-mustard-pork-tenderloin` (Dinner)
  21. `ghiveci-de-legume-romanian-vegetable-stew` (Dinner, Romanian)
  22. `pan-roasted-zucchini-tomato-concasse` (Sides, Mediterranean)
  23. `roasted-beet-blueberry-salad` (Sides)
  24. `corn-tortillas` (Sides, Mexican)
  25. `tempura-batter` (Sauces & Stocks, Japanese)
  26. `green-peppercorn-sauce` (Sauces & Stocks, French)
  27. `garlic-mayonnaise-aioli` (Sauces & Stocks, French)

*(Categories normalized to 8 clean buckets: `Breakfast`, `Lunch`, `Dinner`, `Sides`, `Sauces & Stocks`, `Snacks`, `Desserts`, `Drinks`.)*

### 4.2 SQLite Schema Changes (`data/schema.sql`)

Extend `recipes` and `ingredients` (fully backwards-compatible nullable columns):

```sql
-- Added columns on recipes:
difficulty TEXT,          -- 'Easy' | 'Medium' | 'Hard' | NULL
notes TEXT,               -- Newline-delimited Chef's Notes; lines prefixed with '! ' render as highlighted callouts
source_url TEXT,          -- Optional http(s):// URL
variant_group TEXT,       -- Family slug, e.g. 'yogurt-parfait'
variant_group_title TEXT, -- Display title, e.g. 'Yogurt Parfaits'
variant_label TEXT,       -- Short switcher pill label, e.g. 'Classic Berry'

-- Added column on ingredients:
item_text_grams TEXT      -- 1-to-1 gram equivalent aligned with item_text (NULL falls back to item_text)
```

- `scripts/db.mjs`: Hydrate all new columns; add `getRecipeVariants(db, recipe)` returning ordered sibling recipes in the same `variant_group` (including current recipe); update `getRelatedRecipes(db, recipe, limit)` to exclude siblings already shown in the Variation Switcher (preferring complementary dishes like `beef-entrecote-cast-iron` ↔ `green-peppercorn-sauce` / `creamed-spinach`).
- `scripts/db-dump.mjs` & `scripts/recipe-add.mjs`: Update column lists and input handling so `npm run db:seed`, `npm run db:dump`, and `npm run recipe:add` stay 100% lossless and round-trip cleanly.
- `src/templates/seo.mjs`: When `recipe.calories` is present, emit `NutritionInformation` with `servingSize: "100 g"` and `calories: "${recipe.calories} calories"` to match `kcal / 100g` accurately.

### 4.3 UI & Interaction Design (Hearth Aesthetic + Modern Web Guidance)

1. **Variation Switcher (Recipe Page):**
   - Rendered only when `variants.length > 1`, positioned directly below `.recipe-hero__head` and above `.quick-specs`.
   - Semantic `<nav class="variant-switcher" aria-label="Recipe variations">` with family label (`Yogurt Parfaits · 5 variations`) and pill links (`<a class="variant-pill" href="./<slug>.html">`, active link marked `aria-current="page"`).
   - Smooth transitions between variation pages via CSS `@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }` (progressive enhancement; instant navigation fallback on unsupported browsers).
   - Clicking a variation fires GA4 event `switch_variation` (`from_slug`, `to_slug`, `variant_group`).

2. **Original ↔ Grams (g) Unit Toggle (Recipe Page):**
   - Inside the Ingredients panel header: compact segmented toggle (`Original` | `Grams (g)`) + small `Guide` button that opens the Conversion Guide modal.
   - Each `<span class="ingredient-item__text">` carries `data-unit-original` and `data-unit-grams` attributes. Toggling updates only `textContent`, preserving every checkbox's checked state and `.is-checked` styling.
   - Persists user choice in `localStorage` (`recipes_unit_mode`: `"original"` | `"grams"`), restoring automatically when switching variations or browsing other recipes.
   - Fires GA4 event `toggle_units` (`unit_mode`, `recipe_slug`).

3. **Kitchen Conversion Guide & Quick Converter Modal (Recipe & Explore Pages):**
   - Native `<dialog id="conversion-dialog" class="conversion-dialog" closedby="any" aria-labelledby="conversion-dialog-title">` opened with `dialog.showModal()`.
   - Follows **Modern Web Guidance**: no redundant `role="dialog"` or `aria-modal`, visible close button (`<form method="dialog">`), `overscroll-behavior: contain` on `dialog:modal` and `dialog::backdrop`, plus Safari light-dismiss fallback (`!('closedBy' in HTMLDialogElement.prototype)` checking `pointerdown` + `pointerup` outside `getBoundingClientRect()`).
   - Powered by `src/client/conversions-data.mjs` derived from `tmp/📊 Measurement Conversion Guide...md`:
     - **Quick Converter:** ingredient `<select>` (grouped by category), numeric quantity input, unit `<select>` (`cup`, `tbsp`, `tsp`, `oz`, `lb`, `stick` where applicable) → instant gram output (exact + kitchen-rounded to nearest 5g).
     - **Reference Charts:** clean grouped conversion tables + volume ratios + kitchen tips (eggs, packed vs spooned flour).
   - Accessible from the Ingredients panel (`Conversions` button) and from the site footer (`Conversions` button) on all pages.

4. **Chef's Notes & Tips Panel (Recipe Page):**
   - Rendered below **Step-by-Step Instructions** when `recipe.notes` is non-empty.
   - Lines prefixed with `! ` render as warm terracotta-accented callout tips (preserving Notion's highlighted warnings such as oil temperature limits, shaker steam pressure safety, removing orange peel before roasting, and salt percentage).
   - Standard lines render as clean tip items.

5. **Specs, Explore Polish & Analytics Cleanups:**
   - Specs panel displays `Difficulty`, `Calories` formatted as `X kcal / 100g`, and optional `Source` link (`target="_blank" rel="noopener noreferrer"`).
   - Explore card metadata displays `X kcal/100g` and a subtle family badge (`5 variations` / `2 variations`) when `variantGroupCount > 1`.
   - Desktop `.chip-row` uses `flex-wrap: wrap` so expanded tag lists stay tidy without awkward horizontal scrollbars on wide screens.
   - Unify home links to `./` (Explore) and `../` (Recipe pages) instead of `index.html` so GA4 consolidates homepage traffic under `/recipes/`.

### 4.4 Nano Banana Image Pipeline (23 New Images)
- One-off resumable scratch script at `<artifactDir>/scratch/generate-notion-images.mjs` using `GEMINI_API_KEY` from environment/`~/.bashrc` (never printed or committed).
- Calls Gemini Interactions API (`POST https://generativelanguage.googleapis.com/v1beta/interactions`, `Api-Revision: 2026-05-20`, model `gemini-nano-banana-2.1`, `response_format: { type: "image", aspect_ratio: "4:3", image_size: "1K" }`).
- Converts generated images via `ffmpeg -y -v error -i <in> -c:v libwebp -quality 88 <out>.webp` into `images/<slug>.webp` (`1200×896`).
- Every prompt enforces the consistent Hearth editorial aesthetic: natural side window light, warm rustic stoneware/cast-iron/glassware, neutral linen napkin & natural wood table, shallow depth of field, appetizing authentic home-cooked texture, no text, labels, or watermarks.
- Skips already-existing `.webp` files so failed/rate-limited requests can be retried cleanly without regenerating completed images.

---

## 5. Verification Plan

1. **Automated Tests (`npm test`):**
   - Extend `tests/db.test.mjs` for new columns (`difficulty`, `notes`, `sourceUrl`, `variantGroup`, `variantLabel`, `item_text_grams`), `getRecipeVariants`, and seed-dump zero-drift check.
   - Extend `tests/build.test.mjs` to assert 27 recipe pages, Variation Switcher markup, dual-unit attributes, Chef's Notes callouts, Conversion dialog presence, and every image existing on disk.
   - Extend `tests/seo.test.mjs` for `servingSize: "100 g"` nutrition schema and 27 sitemap entries.
   - Add `tests/conversions.test.mjs` covering conversion table math (cups, tbsp, tsp, oz, lb, butter sticks, rounding).
2. **Design Lint (`npm run design:lint`):** 0 errors.
3. **Live Browser Verification (`chrome-devtools-mcp`):**
   - Serve built `dist/` locally and verify: Explore grid (27 cards, badges, tag wrapping, search for new ingredients like `"masa"` or `"beetroot"`), Variation Switcher navigation across Parfaits and Gogoși ↔ Scovergi, Original ↔ Grams toggle preserving checked state + `localStorage` persistence across navigation, Conversion Guide `<dialog>` open/calculate/Esc/backdrop light-dismiss, Chef's Notes callouts, and 0 console/image errors.
4. **Deploy:** Commit cleanly to `main` in `/home/bogdan/Personal/recipes`, push to `origin/main`, confirm GitHub Actions Pages workflow succeeds, and verify live HTTP 200 checks.

---

## 6. Builder Discretion
- Exact CSS spacing/token values within `DESIGN.md` Hearth tokens (`--terracotta`, `--surface-raised`, `--ink`, etc.).
- Exact editorial art direction wording per dish for the 23 Nano Banana prompts (all adhering to the shared Hearth style guide).
- Order of sibling pills inside each Variation Switcher (alphabetical or logical primary-first, e.g., `Classic Berry` first in Parfaits, `Milk & Eggs (Gogoși)` first in Doughnuts, `Brown Bone Stock` first in Stocks).
