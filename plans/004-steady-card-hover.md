# 004 — Stop card hovers flickering and getting cut off

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: HIGH
- **Category**: Physicality & performance
- **Estimated scope**: 2 files, about 8 lines

## Problem

Hovering a screenshot card lifts it 3 px and adds a shadow. Cards are the main surface of the site, and the hover has two bugs.

**1. It flickers near the bottom edge.** The hovered element is the one that moves. When the pointer is in the bottom 3 px, the card lifts away from it, the hover ends, the card drops back, and the cycle repeats. Measured in Chrome with a small pointer movement: 39 enter and leave events in 2 seconds.

```css
/* src/components/SectionGrid.astro:57 — current */
.card .thumb:hover { box-shadow: …; translate: 0 -3px; }
/* src/components/CompanySectionGrid.astro:84 — current */
.mini-thumb:hover { translate: 0 -3px; box-shadow: …; }
```

**2. From the 9th card on, the effect is cut off.** `content-visibility: auto` clips painting to the card's box, so the shadow never shows and the top 3 px of the screenshot is sliced off.

```css
/* src/components/SectionGrid.astro:41 — current */
.card:not(.eager) { content-visibility: auto; contain-intrinsic-size: auto 240px; }
```

Both also run at `0.3s`, which is slow for a hover that fires constantly.

## Target

- The hover is read from the list item, which stays still, and applied to the thumbnail inside it.
- `overflow-clip-margin: 40px` leaves room for the shadow. `content-visibility` is used only where the browser supports that margin.
- Hover timing is `0.2s var(--ease-out)`. The lift stays at 3 px and the shadow values don't change.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library.
- Easing tokens live in `src/styles/global.css:55-59`. Use `--ease-out`.
- Hover effects always sit inside `@media (hover: hover)`. Keep them there.
- Exemplar: `src/components/CompanyCard.astro:23`, where `.co-card:hover .thumb` moves the child and not the hovered element.

## Steps

Each "Replace" block occurs exactly once in its file.

### Step 1 — `src/components/SectionGrid.astro`

**Replace**

```css
  .card:not(.eager) { content-visibility: auto; contain-intrinsic-size: auto 240px; }
```

**With**

```css
  /* content-visibility clips painting to the card; the margin leaves room for the hover shadow. */
  @supports (overflow-clip-margin: 1px) {
    .card:not(.eager) { content-visibility: auto; contain-intrinsic-size: auto 240px; overflow-clip-margin: 40px; }
  }
```

### Step 2 — `src/components/SectionGrid.astro`

**Replace**

```css
transition: box-shadow 0.3s var(--ease-out), translate 0.3s var(--ease-out), scale
```

**With**

```css
transition: box-shadow 0.2s var(--ease-out), translate 0.2s var(--ease-out), scale
```

### Step 3 — `src/components/SectionGrid.astro`

**Replace**

```css
    .card .thumb:hover {
```

**With**

```css
    .card:hover .thumb {
```

### Step 4 — `src/components/CompanySectionGrid.astro`

**Replace**

```css
transition: translate 0.3s var(--ease-out), box-shadow 0.3s var(--ease-out);
```

**With**

```css
transition: translate 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out);
```

### Step 5 — `src/components/CompanySectionGrid.astro`

**Replace**

```css
    .mini-thumb:hover {
```

**With**

```css
    .mini:hover .mini-thumb {
```

## Boundaries

- Edit only the two files above. Do NOT change markup, corner radii, the lift distance or the shadow values.
- Do NOT add any label, pill or overlay on hover. The owner asked for image-only cards.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report.

## Verification

- **Mechanical**, from the `site/` folder: `npx astro check` reports 0 errors, and `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410` and open `http://localhost:4410/hero-sections/`.
  - Scroll past the first two rows and hover a light card. Its shadow shows on all sides and its top edge keeps its rounded corners.
  - Rest the pointer on the very bottom edge of a card and wiggle it. The card lifts once and stays up.
  - Sweep the pointer across the grid. Cards respond at once and nothing lags behind.
  - Repeat the bottom-edge test on `http://localhost:4410/companies/stripe/`.
- **Done when** a card past the 8th looks the same on hover as one in the first row.
