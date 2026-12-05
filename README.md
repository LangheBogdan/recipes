# Recipes by LBL

Personal static cookbook backed by a local SQLite database (`node:sqlite`), styled with the **Hearth** design system from Google Stitch (`DESIGN.md`), and deployed free to GitHub Pages (or Firebase Hosting) with zero runtime dependencies.

## Requirements

- Node.js `>=22.13.0` (uses built-in `node:sqlite`, `node:test`, `node:http`, and `node:readline/promises`)

## Quick Start

```bash
npm install
npm run dev
```

Opens the generated static site locally at `http://127.0.0.1:4173/`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Build `dist/` and start local static preview server (`PORT=4173`) |
| `npm run build` | Validate SQLite records + images and generate static `dist/` |
| `npm run recipe:add` | Interactive CLI to add a new recipe, sync `data/seed.sql`, and rebuild `dist/` |
| `npm run db:seed` | Deterministically rebuild `data/recipes.sqlite` from `data/schema.sql` + `data/seed.sql` |
| `npm run db:dump` | Export `data/recipes.sqlite` back to deterministic `data/seed.sql` for clean Git diffs |
| `npm run design:lint` | Validate `DESIGN.md` tokens, structure, and WCAG AA contrast via `@google/design.md` |
| `npm test` | Run all `node:test` suites (design lint, SQLite drift check, search logic, static build, CLI) |

## SQLite Authoring Workflow

- `data/schema.sql`: Canonical relational schema (`recipes`, `ingredients`, `steps`, `tags`, `recipe_tags` with `PRAGMA foreign_keys = ON`).
- `data/recipes.sqlite`: Committed SQLite database used directly by `npm run build`.
- `data/seed.sql`: Human-readable SQL dump kept in sync with `data/recipes.sqlite`.
- Add new recipe images under `images/` (`.webp` recommended), then run `npm run recipe:add`.
- If you edit `data/recipes.sqlite` manually, run `npm run db:dump`. If you edit `data/seed.sql` manually, run `npm run db:seed`. `npm test` verifies zero drift between them.

## Design System & Stitch MCP

- Visual tokens and rationale live in [`DESIGN.md`](./DESIGN.md), derived from the **Hearth** design system in Stitch project `KitchenCraft Recipe Platform UI` (`projects/9472181132594525846`).
- CSS custom properties in `src/styles/styles.css` map 1:1 to `DESIGN.md`.
- Validate changes locally with `npm run design:lint`.
- To push updated `DESIGN.md` tokens back to Stitch manually, configure the Stitch MCP server in your local `~/.gemini/config/mcp_config.json` (never commit API keys to this repository) and invoke `upload_design_md`.

## Deployment

### GitHub Pages (Automated)

1. In repository settings, open **Pages** and set **Source** to **GitHub Actions**.
2. Push to `main` (or run the `Deploy Recipes to GitHub Pages` workflow manually).
3. All generated links and assets use relative paths (`./`, `../`), so the site works cleanly at `https://<user>.github.io/recipes/`.

### Firebase Hosting (Optional Alternative)

Point `firebase.json` `hosting.public` to `dist` and run `npm run build && firebase deploy --only hosting`.

## SEO & Google Analytics (GA4)

- **Automatic SEO at build time**: Every `npm run build` generates canonical URLs, Open Graph / Twitter Cards, Schema.org `Recipe` + `WebSite`/`ItemList` JSON-LD, `dist/sitemap.xml`, and `dist/robots.txt`.
- **Enable GA4**: Set Repository Variable `GA_MEASUREMENT_ID` (`G-XXXXXXXXXX`) under **Settings → Secrets and variables → Actions → Variables** (or set `DEFAULT_GA_MEASUREMENT_ID` in `src/site-config.mjs`). Tracking is disabled on `localhost` / `127.0.0.1` unless `?debug_analytics=1` is appended, and ships with Google Consent Mode v2 (`analytics_storage: "denied"` by default until accepted).
- **Custom GA4 events**: `search` (`search_term`, `results_count`, `zero_results`), `filter_recipes`, `select_recipe`, `recipe_start_cooking`, `recipe_complete`, `recipe_share`, and `recipe_print`.
- **Google Search Console**: Optionally set Repository Variable `GOOGLE_SITE_VERIFICATION` and submit `https://langhebogdan.github.io/recipes/sitemap.xml`.
