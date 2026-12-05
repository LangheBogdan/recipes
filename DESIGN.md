---
version: "alpha"
name: "Hearth"
description: "Warm editorial design system for Recipes by LBL with Fraunces serif headings, DM Sans body copy, cream paper surfaces, deep terracotta primary, and calm coastal teal accents."
---

## Overview

Hearth is a warm editorial design system adapted from Stitch project `KitchenCraft Recipe Platform UI` (`projects/9472181132594525846`) for **Recipes by LBL**, a personal culinary notebook and recipe catalog. Inspired by print culinary journals and neighborhood bakeries, it pairs expressive **Fraunces** serif headings with crisp **DM Sans** body copy on warm cream paper surfaces (`#FAF4EB` and `#FFFDF9`). Deep burnt terracotta (`#7D2B00`) anchors primary actions and editorial highlights, while muted coastal teal (`#007B76`) and sage-teal (`#388B88`) support secondary badges and category accents.

The mood is calm, tactile, and direct—built for quick recipe discovery and clean kitchen reading rather than marketing flair. Whitespace, `1px` hairline borders (`#DFD9D0`), and restrained tonal layering organize recipe metadata without visual clutter.

## Colors

The palette uses warm paper neutrals paired with deep terracotta and calm coastal teal. Always pair surface roles with their `on-` or `ink` foreground tokens to maintain WCAG AA contrast.

- **Primary (`#7D2B00`):** Primary CTAs, active filter chips, links, and key editorial markers.
- **Primary Soft (`#FAE4DC`):** Hover washes, subtle filter counts, and warm tinted callouts.
- **Secondary (`#007B76`) & Tertiary (`#388B88`):** Secondary badges, dietary/tag accents, and calm culinary highlights.
- **Surfaces (`#FAF4EB`, `#FFFDF9`, `#F2ECE1`):** Page canvas, elevated recipe cards, and inset search inputs or specification panels.
- **Ink (`#2D201B`, `#67635C`) & Line (`#DFD9D0`):** Primary espresso ink, muted metadata copy, and crisp `1px` hairlines.
- **Inverse (`#572B1A`):** Confirmation toasts (such as copy-link feedback).
- **Semantic (`#217B44`, `#AB6C00`, `#BE423F`):** Success, warning, and error states.

```yaml
colors:
  primary: "#7D2B00"
  on-primary: "#FFFCF6"
  primary-soft: "#FAE4DC"
  on-primary-soft: "#2D201B"
  secondary: "#007B76"
  on-secondary: "#FFFCF6"
  tertiary: "#388B88"
  on-tertiary: "#161515"
  background: "#FAF4EB"
  on-background: "#2D201B"
  surface: "#FFFDF9"
  on-surface: "#2D201B"
  surface-2: "#F2ECE1"
  on-surface-2: "#2D201B"
  ink: "#2D201B"
  ink-2: "#67635C"
  line: "#DFD9D0"
  inverse: "#572B1A"
  on-inverse: "#FFFCF6"
  success: "#217B44"
  on-success: "#FFFCF6"
  warning: "#AB6C00"
  on-warning: "#0E0D0D"
  danger: "#BE423F"
  on-danger: "#FFFCF6"
```

## Typography

Hearth pairs **Fraunces** for display and section headings with **DM Sans** for interface controls, navigation, metadata, ingredients, and step-by-step instructions. Apply `tabular-nums` to prep times, cook times, servings, calorie counts, and recipe totals.

```yaml
typography:
  display-lg:
    fontFamily: "Fraunces"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 54px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Fraunces"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Fraunces"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Fraunces"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-lg:
    fontFamily: "DM Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "DM Sans"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 27px
    letterSpacing: 0px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: 0px
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
```

## Layout & Spacing

Hearth uses a fixed-max-width grid (`1280px` for the Explore index and `1024px` for the Recipe Card detail view) on desktop with generous side margins, collapsing cleanly to a single-column fluid layout on mobile (`390px`). Vertical rhythm follows a `4px`/`8px` scale, with `48px`–`64px` section breaks on desktop and `32px` on mobile.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** and **crisp `1px` hairline borders** (`#DFD9D0`) rather than heavy drop shadows. Recipe cards sit on `#FFFDF9` (`surface`) above the `#FAF4EB` (`background`) canvas with a `1px solid #DFD9D0` border and a subtle terracotta border highlight on hover. Inset search fields and form controls use `#F2ECE1` (`surface-2`). Never use glassmorphism or backdrop blur.

## Shapes

Corners are softly tailored—structured enough for editorial precision, gentle enough to feel approachable. Buttons and inputs use `8px` (`DEFAULT`), recipe cards use `12px` (`md`), hero photo frames use `16px` (`lg`), and category badges or filter chips use `9999px` (`full`).

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is quiet and tactile. Button hovers, chip selections, checkbox states, and card border transitions resolve in `150ms` with `ease-out`. Nothing bounces, loops, or animates layout geometry. Honor `prefers-reduced-motion: reduce` by collapsing transitions cleanly.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Recipes by LBL speaks like a personal, well-kept kitchen notebook—clear, practical, and free of filler. Use sentence case for descriptions and cooking steps, title case for navigation and primary actions (`All Recipes`, `View Recipe`, `Clear Filters`), and `tabular-nums` for prep times, cook times, servings, calories, and ingredient quantities.

## Components

Core UI components map directly to CSS custom properties in `src/styles/styles.css` and are verified for WCAG AA foreground/background contrast.

```yaml
components:
  page-canvas:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.DEFAULT}"
    padding: "{spacing.sm}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.DEFAULT}"
    padding: "{spacing.sm}"
  button-icon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: 40px
  chip-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  chip-idle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
  chip-soft:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.on-primary-soft}"
    rounded: "{rounded.full}"
  badge-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    rounded: "{rounded.full}"
  badge-tertiary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    rounded: "{rounded.full}"
  card-recipe:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
  input-search:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.on-surface-2}"
    rounded: "{rounded.DEFAULT}"
  meta-muted:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
  toast-inverse:
    backgroundColor: "{colors.inverse}"
    textColor: "{colors.on-inverse}"
    rounded: "{rounded.DEFAULT}"
  status-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.on-success}"
    rounded: "{rounded.sm}"
  status-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.on-warning}"
    rounded: "{rounded.sm}"
  status-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-danger}"
    rounded: "{rounded.sm}"
  divider-hairline:
    backgroundColor: "{colors.line}"
```

## Do's and Don'ts

- **Do** anchor cards, inputs, and specification lists with `1px solid` `{colors.line}` hairlines and warm tonal layering (`background` → `surface` → `surface-2`).
- **Do** keep typography scannable with `Fraunces` headlines, `DM Sans` copy, and `tabular-nums` for all culinary measurements and times.
- **Do** render every visible button, filter chip, and link as a real working control—omit empty categories and unused optional metadata rows cleanly.
- **Do** preserve keyboard accessibility (`:focus-visible` terracotta rings, `/` search shortcut, `Escape` reset) and `prefers-reduced-motion`.
- **Don't** introduce glassmorphism, heavy blurred drop shadows, dark neon gradients, or bouncing animations.
- **Don't** include community platform copy, fake star ratings, review forms, newsletter signups, or dead mockup buttons in this personal cookbook.
- **Don't** use root-absolute asset paths (`/styles.css`) that break when deployed to a GitHub Pages repository subpath.
