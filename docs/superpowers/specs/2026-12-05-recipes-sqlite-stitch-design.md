# Recipes by LBL — SQLite Static Site & Stitch Hearth Integration Design

Date: 2026-12-05
Status: Approved
Branch: `recipes_sqlite_mcp_stitch`
Stitch Reference Project: `KitchenCraft Recipe Platform UI` (`projects/9472181132594525846`, Design System: `Hearth`)

## 1. Intent & Why

The current `recipes` repository is a small static HTML site (`index.html` + 3 hand-written HTML pages under `recipes/`). Maintaining each recipe by hand-editing duplicate HTML files does not scale, and finding a recipe quickly becomes slow as the collection grows.

This project upgrades the personal cookbook into a fast, modern, interactive static web app backed by a local SQLite database, visually aligned with the **Hearth** design system and **Explore** / **Recipe Card** screens designed in Google Stitch, and deployable for free to GitHub Pages (or Firebase Hosting) with zero backend infrastructure.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Ultra-fast client-side search & filtering**: Instant search across recipe titles, summaries, ingredients, categories, cuisines, and tags directly from the homepage search bar, with keyboard shortcut (`/`) and tag/category filter chips.
- **Single consistent recipe page template**: Every recipe stored in SQLite builds into a uniform, accessible, responsive recipe page modeled on the Stitch `Recipe Card` layout.
- **SQLite as local source of truth**: Structured relational schema for recipes, ingredients, steps, and tags, seeded from the 3 existing recipes (`Pancakes`, `Honey Glazed Chicken Thighs`, `Blueberry Lime Mint Fizz`), with a simple local CLI workflow to add new recipes.
- **Stitch MCP + `DESIGN.md` integration**: Maintain a `DESIGN.md` at the repository root derived from the Stitch `Hearth` design system, adapted to the personal cookbook brand and validated with `@google/design.md lint`.
- **Minimal catalog stack**: Zero frontend frameworks, zero runtime npm dependencies, zero cloned reference repositories (`~/Personal/the_one_weird_git/AGENTS.md` policy).
- **Free static hosting**: Deterministic static output in `dist/` using relative paths so it works identically on GitHub Pages subpath (`https://langhebogdan.github.io/recipes/`), Firebase Hosting root, and local dev server.

### Non-Goals
- No live backend server, user accounts, authentication, or browser-based recipe submission/editing on the deployed site (Variant A — local authoring + static build).
- No community platform features from the generic Stitch mockup: no marketing `Home` landing page, no cooking challenges, no newsletter signup, no community ratings/reviews/comments, no corporate 4-column footer links.
- No server-side or in-browser WASM SQLite runtime (`sql.js`).
- No persistent cross-device favorites/bookmarks backend.

### Anti-Goals
- **Broken subpath links on GitHub Pages**: Using root-absolute paths (`/styles.css`, `/images/...`) that work locally at `/` but break at `/recipes/`.
- **Framework bloat**: Introducing React, Astro, Tailwind build pipelines, or ORMs when plain HTML + CSS + Vanilla JS + built-in `node:sqlite` solves the problem cleanly.
- **Dead UI controls**: Keeping non-functional Stitch mockup buttons (`Submit Recipe`, `Save Search`, `Add to Menu`, `Join Challenge`, empty filter categories with 0 recipes).
- **Secrets in Git**: Storing `X-Goog-Api-Key` or Stitch MCP credentials anywhere inside the repository.

## 3. Constraints

- **Hosting**: Free static hosting — primary target GitHub Pages (`LangheBogdan/recipes` → `/recipes/` subpath), secondary compatibility with Firebase Hosting.
- **Runtime**: Node.js `>=22.13.0` (verified local `v26.13.0`) using built-in `node:sqlite` (`DatabaseSync`) and `node:test`. GitHub Actions workflow pins Node 24 LTS (unflagged `node:sqlite`).
- **Catalog policy (`the_one_weird_git`)**: Choose the smallest sufficient stack; start with zero reference checkouts; only fetch external source if an unresolved technical question arises.
- **Language conventions**:
  - Code, file/branch names, schema identifiers, comments, CLI commands, and commit messages in English.
  - Recipe content and UI copy in English (matching the 3 existing recipes and Stitch `Hearth` screens). *(Agent call — override if Romanian UI copy is preferred.)*
- **Asset preservation**: Reuse the 3 existing `.webp` photos in `images/` without re-encoding or breaking alt text.
- **Design spec compliance**: `DESIGN.md` must follow the `LangheBogdan/design.md` specification (canonical section order, valid YAML tokens, valid token references, WCAG AA contrast checks via `@google/design.md lint`).

## 4. Approaches Considered

| Approach | Catalog Stack | Trade-offs | Decision |
| --- | --- | --- | --- |
| **1. HTML + CSS + Vanilla JS + Local SQLite (`node:sqlite`) build script** | Plain HTML/CSS/JS + SQLite (built-in Node driver) | Smallest possible stack; zero frameworks or runtime deps; directly extends existing HTML/CSS repo; keeps SQLite as requested; builds in ms. Trade-off: HTML templates live in JS functions, and `.sqlite` is binary in Git (mitigated via versioned SQL schema/dump). | **Selected** |
| **2. Astro + Markdown/JSON Content Collections (no SQLite)** | Astro | Clean text diffs in Git and ergonomic `.astro` templates. Trade-off: drops SQLite and adds a framework + toolchain. | Rejected |
| **3. Astro + SQLite local content loader** | Astro + SQLite | Combines SQLite with `.astro` templates. Trade-off: adds two layers (Astro + custom SQLite loader) beyond minimal stack for a personal cookbook. | Rejected |

## 5. Architecture & Data Flow

### Repository Layout *(Agent call)*
```text
.
├── DESIGN.md                        # Hearth design system adapted for Recipes by LBL (synced from Stitch)
├── data/
│   ├── schema.sql                   # Canonical SQLite DDL (foreign keys, indexes)
│   ├── seed.sql                     # Declarative SQL seed for the 3 existing recipes (+ dumpable state)
│   └── recipes.sqlite               # Local SQLite database (source of truth for builds)
├── images/                          # Source recipe photography (.webp)
├── src/
│   ├── styles/
│   │   ├── reset.css                # Existing CSS reset (moved or kept cleanly)
│   │   └── styles.css               # Hearth design tokens + Explore & Recipe Card styles + print rules
│   ├── client/
│   │   ├── explore.js               # Instant search, tag/cuisine filtering, sorting, URL state
│   │   └── recipe.js                # Interactive ingredient check-off, copy-link share toast, print trigger
│   └── templates/
│       ├── layout.mjs               # Shared HTML shell (header, fonts, relative asset base, footer)
│       ├── explore.mjs              # Explore homepage template
│       └── recipe.mjs               # Recipe Card detail template
├── scripts/
│   ├── db.mjs                       # Shared node:sqlite connection + query helpers
│   ├── db-seed.mjs                  # Rebuilds/seeds data/recipes.sqlite from schema.sql + seed.sql
│   ├── db-dump.mjs                  # Exports current data/recipes.sqlite back to data/seed.sql for clean Git diffs
│   ├── recipe-add.mjs               # Interactive terminal CLI (node:readline/promises) to insert a new recipe
│   ├── build.mjs                    # Reads SQLite -> generates dist/ (HTML pages, search-index.json, assets, .nojekyll)
│   └── dev.mjs                      # Lightweight node:http static server + initial build for local preview
├── tests/                           # Built-in node:test suites (DB, build output, search logic, relative links)
├── dist/                            # Generated static site (gitignored, deployed to GitHub Pages)
├── .github/workflows/
│   └── deploy-pages.yml             # Builds dist/ from SQLite and deploys to GitHub Pages on push to main
└── package.json                     # Scripts + devDependencies (prettier, @google/design.md)
```

Legacy root `index.html`, `recipes/*.html`, `reset.css`, and `styles.css` will be replaced by the `src/` + `data/` + `dist/` structure once the 3 existing recipes are migrated and verified, eliminating duplicate sources of truth. Legacy underscore URLs (`recipes/honey_glazed_chicken_thighs_baking.html` and `recipes/blueberry_lime_mint_fizz.html`) are replaced directly by clean kebab-case slugs without static redirect stubs. *(Agent call)*

### SQLite Data Model

Foreign keys enabled (`PRAGMA foreign_keys = ON`).

- **`recipes`**:
  - `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
  - `slug` `TEXT NOT NULL UNIQUE` (URL-safe kebab-case, e.g. `pancakes`, `honey-glazed-chicken-thighs`, `blueberry-lime-mint-fizz`)
  - `title` `TEXT NOT NULL`
  - `summary` `TEXT NOT NULL` (short 1-line card teaser)
  - `description` `TEXT NOT NULL` (full recipe intro paragraph)
  - `category` `TEXT NOT NULL` (primary category shown on card badge & kicker, e.g. `Breakfast`, `Dinner`, `Drinks`)
  - `cuisine` `TEXT` (optional, e.g. `American`, `Mediterranean`)
  - `prep_minutes` `INTEGER` (nullable; rendered when present)
  - `cook_minutes` `INTEGER` (nullable; rendered when present)
  - `servings` `TEXT` (nullable, e.g. `4 servings`, `2 glasses`)
  - `calories` `INTEGER` (nullable; kcal per serving if known)
  - `image_path` `TEXT NOT NULL` (relative to `images/`, e.g. `pancakes_in_skillet_and_plate.webp`)
  - `image_alt` `TEXT NOT NULL`
  - `image_width` `INTEGER NOT NULL DEFAULT 1200`
  - `image_height` `INTEGER NOT NULL DEFAULT 896`
  - `created_at` `TEXT NOT NULL DEFAULT (datetime('now'))`
- **`ingredients`**:
  - `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
  - `recipe_id` `INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE`
  - `position` `INTEGER NOT NULL`
  - `item_text` `TEXT NOT NULL` (e.g. `250g Type-45 flour`)
- **`steps`**:
  - `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
  - `recipe_id` `INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE`
  - `position` `INTEGER NOT NULL`
  - `title` `TEXT` (optional short lead-in like `Mix Dry Ingredients`)
  - `instruction` `TEXT NOT NULL`
- **`tags`** & **`recipe_tags`**:
  - `tags(id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL UNIQUE)`
  - `recipe_tags(recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE, tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE, PRIMARY KEY (recipe_id, tag_id))`

#### Migration of Existing 3 Recipes *(Agent call)*
All 3 existing recipes in `recipes/*.html` will be migrated verbatim (description, ingredients, steps, images, alt text) and enriched with accurate metadata inferred from their text so filters and spec strips are immediately useful:
1. **Pancakes** (`pancakes`) — Category: `Breakfast`, Prep: `10 min`, Cook: `15 min`, Servings: `4 servings`, Tags: `Quick & Easy`, `Sweet`
2. **Honey Glazed Chicken Thighs** (`honey-glazed-chicken-thighs`) — Category: `Dinner`, Cuisine: `Mediterranean`, Prep: `15 min`, Cook: `55 min`, Servings: `4 servings`, Tags: `Roasted`, `Savory`
3. **Blueberry Lime Mint Fizz** (`blueberry-lime-mint-fizz`) — Category: `Drinks`, Prep: `5 min`, Cook: `0 min`, Servings: `2 glasses`, Tags: `Quick & Easy`, `Refreshing`, `No-Cook`

#### Git & SQLite Synchronization *(Agent call)*
Because `data/recipes.sqlite` is binary, `data/schema.sql` + `data/seed.sql` are tracked alongside it in Git with a strict consistency check:
- `data/recipes.sqlite` is committed so the repo works immediately out of the box and CI runs `npm run build` directly against it.
- `npm run recipe:add` inserts into `data/recipes.sqlite` and automatically runs `db-dump.mjs` to emit deterministic `data/seed.sql` (ordered by `id`/table with stable inserts) so Git diffs remain human-readable.
- `npm run db:seed` deterministically recreates `data/recipes.sqlite` from `data/schema.sql` + `data/seed.sql` (used if someone edits `seed.sql` directly or resolves a Git conflict).
- `npm test` (run locally and in CI before `npm run build`) rebuilds a temporary database from `data/schema.sql` + `data/seed.sql` and asserts logical row-by-row equivalence with `data/recipes.sqlite` (ignoring volatile SQLite page layout). If they diverge, tests/CI fail with an actionable message (`Run npm run db:dump to update seed.sql or npm run db:seed to rebuild recipes.sqlite`).

## 6. Design System (`DESIGN.md` & Stitch Integration)

### `DESIGN.md` as Single Visual Contract
- Root `DESIGN.md` is initialized from Stitch's **Hearth** design system (`assets/canvas_node_node_9542895868157162823` in `projects/9472181132594525846`) and tailored to the personal cookbook (*Recipes by LBL*).
- Retains Hearth's exact token values:
  - **Colors**: `background: #FAF4EB`, `surface: #FFFDF9`, `surface-2: #F2ECE1`, `primary: #7D2B00`, `on-primary: #FFFCF6`, `primary-soft: #FAE4DC`, `secondary: #007B76`, `tertiary: #388B88`, `ink: #2D201B`, `ink-2: #67635C`, `line: #DFD9D0`, `inverse: #572B1A`, semantic `success`/`warning`/`danger`.
  - **Typography**: `Fraunces` (display & headlines, variable optical sizing) + `DM Sans` (body, labels, metadata) + `tabular-nums` for times, counts, and quantities.
  - **Layout & Shapes**: `max-w-7xl` (`1280px`) Explore container, `max-w-5xl` (`1024px`) Recipe Detail container, 4px/8px spacing scale, radii (`4px`, `8px`, `12px`, `16px`, `24px`, `9999px`).
  - **Elevation & Motion**: 1px hairline borders (`#DFD9D0`) and tonal layering (no heavy drop shadows, no glassmorphism); `150ms ease-out` state transitions; full `prefers-reduced-motion` support.
- Includes explicit `components` token pairs and `Do's and Don'ts` so `npx @google/design.md lint DESIGN.md` (`npm run design:lint`) passes with **0 errors** and clean WCAG AA contrast validation.
- Styles are implemented in plain CSS (`src/styles/styles.css`) using CSS custom properties mapped 1:1 from `DESIGN.md` — no Tailwind compiler required.
- Icons use lightweight inline SVGs (search, close/clear, filter/tune, clock, servings, link/share, print, arrow-left, skillet brand mark) so pages render crisply with zero icon-font flash or external icon font dependency. *(Agent call)*

### Bidirectional Stitch Workflow *(Agent call)*
- During this implementation, the remote Stitch project (`projects/9472181132594525846`) is treated as **read-only** — we pull Hearth tokens into local `./DESIGN.md` and do **not** call `upload_design_md` automatically, avoiding unrequested mutations outside this repository.
- Stitch project ID (`9472181132594525846`) and the manual sync workflow (`npm run design:lint` + optional Stitch MCP `upload_design_md` when updating tokens upstream) are documented in `README.md`.

## 7. Page & Interaction Specifications

### Page 1: Explore Homepage (`dist/index.html`)
Adapted from Stitch's `Explore` screen:
1. **Sticky Top Navigation Bar**:
   - Brand mark (skillet icon + `Recipes by LBL` in `Fraunces`) linking to `./index.html`.
   - Total collection badge (e.g. `3 recipes`, `tabular-nums`).
2. **Search Panel** (`bg-surface`, `1px solid line`, `12px` radius):
   - Prominent `<input type="search">` with search icon, placeholder (`Search recipes by title, ingredient, or tag…`), inline clear (`×`) button, and `/` keyboard shortcut hint (focuses input when not typing in a field; `Escape` clears/blurs).
   - Category `<select>` dropdown (`All Categories` + distinct categories from SQLite).
3. **Filter Chips Row** *(Agent call)*:
   - Renders **tags only** (composing cleanly with the Category `<select>` dropdown without duplicating or fighting it): `All Recipes` pill (clears active tag filter) + one chip per distinct tag present in SQLite.
   - **Single-select** exclusive pill behavior (`aria-pressed="true"` on the active chip; clicking an active tag chip returns to `All Recipes`), horizontally scrollable on mobile and wrapping neatly on desktop.
4. **Result Toolbar**:
   - Live count (`Showing 3 of 3 recipes`, `aria-live="polite"`, `tabular-nums`).
   - Sort `<select>` (`Relevance` [enabled/default when search query is non-empty], `Newest`, `Title A–Z`, `Quickest`) *(Agent call)*.
   - `Reset filters` button (visible only when a search query or filter is active).
5. **Responsive Recipe Card Grid** (1 col mobile → 2 cols `>=640px` → 3 cols `>=1024px`):
   - `4:3` image (`loading="lazy"` except first row, explicit `width`/`height` for zero CLS) with top-left category pill badge.
   - Fraunces card title, 1-line summary (`ink-2`), metadata row (`Total time`, `Servings`, optional `Calories`, `tabular-nums`).
   - Footer bar with `View Recipe →` link (whole card clickable via accessible link pattern).
   - **Empty State**: Clean Hearth card when 0 recipes match, showing the active query/filter and a one-click `Clear search & filters` button.
6. **Search Engine Behavior (`src/client/explore.js`)**:
   - Loads `./search-index.json` (also embedded or pre-rendered HTML cards already in DOM so the page works with **zero JS / progressive enhancement** and filters immediately without layout flicker).
   - Normalizes diacritics (`NFD` + strip combining marks) and case so both Romanian and English queries match forgivingly.
   - Multi-token matching (`AND` across space-separated terms) across `title`, `summary`, `category`, `cuisine`, `tags`, and `ingredients`, ranked by match priority (title prefix > title substring > tag/category > ingredient > summary).
   - **Search + Sort precedence** *(Agent call)*: When a search query is non-empty and the user has not explicitly chosen another sort (`sort` defaults to `relevance`), results order by relevance priority (tiebreak: `Newest`). If the user explicitly selects `Newest`, `Title A–Z`, or `Quickest`, that explicit sort overrides relevance ranking. When the query is cleared, `sort` falls back to `Newest` if it was `relevance`.
   - Syncs active filters to URL search params (`?q=...&category=...&tag=...&sort=...` via `history.replaceState`) so filtered views can be bookmarked or restored on back-navigation.

### Page 2: Recipe Detail Template (`dist/recipes/<slug>.html`)
Adapted from Stitch's `Recipe Card` screen:
1. **Sticky Top Navigation Bar**: Brand link (`../index.html`) + `← All Recipes` back link.
2. **Detail Header** (`max-w-5xl`):
   - `16:9` hero photo (`rounded-lg`, `1px solid line`, `fetchpriority="high"`).
   - Category + tags kicker (`label-md text-primary`) and Fraunces `display-lg` `<h1>` title.
   - Action buttons (circular `40×40px` `button-icon`):
     - **Copy Link / Share** (`navigator.share` fallback to `navigator.clipboard.writeText`, shows subtle `inverse` `#572B1A` toast `Link copied`).
     - **Print Recipe** (`window.print()`, paired with clean `@media print` CSS hiding chrome/related cards).
   - **Quick Specs Bar** (3-column Hearth summary strip): `Prep Time`, `Cook Time` (or `Total Time`), and `Servings` (adapts gracefully if an optional field is absent).
3. **2-Column Recipe Body** (1 col mobile → 1/3 + 2/3 on `>=1024px`):
   - **Left column**:
     - `Recipe Specifications` card (`<dl>` with `1px` hairlines for non-empty specs: Prep, Cook, Total, Servings, Category, Cuisine, Calories).
     - `Ingredients` card with interactive `<input type="checkbox">` items so the user can check off ingredients while cooking (strikethrough + muted ink on checked; resets cleanly on reload).
   - **Right column**:
     - `Description` prose (`max-w-prose`, `body-lg`).
     - `Step-by-Step Instructions` (`<ol>` with terracotta step badges/markers, bold optional step titles, click-to-mark-done toggle for cooking mode convenience).
4. **Related Recipes (`More Recipes`)**:
   - Up to 3 other recipes from SQLite (prioritizing matching category/tags, falling back to remaining recipes), rendered in compact `card-interactive` cards, plus `View All` link to `../index.html`.
5. **Minimal Footer**: `© 2026 Recipes by LBL` + back-to-top / `All Recipes` link.

## 8. Build, Local Dev & Deployment

### npm Scripts
- `npm run db:seed` — Rebuild `data/recipes.sqlite` from `data/schema.sql` and `data/seed.sql`.
- `npm run db:dump` — Export `data/recipes.sqlite` back to `data/seed.sql`.
- `npm run recipe:add` — Interactive CLI wizard to add a recipe to SQLite, dump `seed.sql`, and rebuild `dist/`.
- `npm run build` — Validate DB + image paths and generate `dist/` (`index.html`, `recipes/<slug>.html`, `search-index.json`, `styles/`, `client/`, `images/`, `.nojekyll`).
- `npm run dev` — Run build and serve `dist/` locally via `node:http`.
- `npm run design:lint` — Run `designmd lint DESIGN.md` (`@google/design.md`).
- `npm test` — Run `node --test` suites verifying DB integrity, build output, search/filter logic, relative links, and zero missing assets.

### GitHub Pages Deployment
- `.github/workflows/deploy-pages.yml`:
  - Triggers on push to `main` (and `workflow_dispatch`).
  - Uses `actions/setup-node` with Node 24 LTS, runs `npm ci`, `npm run design:lint`, `npm test`, `npm run build`.
  - Uploads `dist/` with `actions/upload-pages-artifact` and deploys via `actions/deploy-pages`.
- Relative paths (`./` on `index.html`, `../` on `recipes/<slug>.html`) ensure zero breakage under `/recipes/` subpath or root domain (Firebase Hosting).

## 9. Verification Criteria

- `npm run design:lint` exits `0` with `0` errors.
- `npm run db:seed && npm run build` exits `0` and produces `dist/index.html`, `dist/search-index.json`, and 3 `dist/recipes/*.html` pages with all referenced assets present and zero root-absolute URLs.
- `npm test` passes all unit and build-output assertions.
- Live browser verification (`chrome-devtools-mcp` against `npm run dev` on desktop `1280×800` and mobile `390×844`):
  - Instant search matches by title, ingredient (e.g. `pistachios` → Honey Glazed Chicken Thighs), and tag, and handles empty states cleanly.
  - Filter chips + category select + sort compose accurately and update URL params.
  - Recipe detail pages render hero photos without broken images/CLS, ingredient checkboxes toggle, copy-link toast appears, and related links navigate cleanly.
  - Zero console errors and zero failed network requests.

## 10. Left to the Builder

- Exact CSS Grid/Flex rules, responsive breakpoints, and `@media print` polish within Hearth token boundaries.
- Exact search ranking weights and inline text highlighting (if any) in `explore.js`.
- Exact interactive prompts and validation messages in `scripts/recipe-add.mjs`.
- Exact inline SVG paths for UI icons.
- Exact test file organization under `tests/`.
