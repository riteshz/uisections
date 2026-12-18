# 006 — Shorten page entrances and delete the scroll fade that never ships

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: MEDIUM
- **Category**: Easing & duration
- **Depends on**: 004 and 005 (they edit two of the same files)
- **Estimated scope**: 6 files, about 35 lines

## Problem

**1. Entrances are too long for a site people click around in.** Headings, text and the first cards rise into place on every page, and the last card settles 1.13 seconds after load.

```css
/* src/styles/global.css:230-236 — current */
.enter-solid { animation: rise-solid 0.62s var(--ease-out-expo) both; }
.enter { animation: rise 0.62s var(--ease-out-expo) both; }   /* delays 60–380ms */
/* src/components/SectionGrid.astro:64 — current */
.card.eager { animation: rise-solid 0.7s var(--ease-out-expo) both; animation-delay: calc(0.08s + var(--i) * 50ms); }
/* src/components/CompanySectionGrid.astro:104-110 — current */
.mini { animation: mini-rise 0.6s var(--ease-out-expo) both; }   /* delays 120–320ms */
```

**2. The scroll fade is dead code.** Cards further down are meant to fade in as they scroll into view. It works in `astro dev` but has never worked on the live site. The CSS minifier merges `animation-timeline: view()` into the `animation` shorthand, which browsers reject:

```css
/* built output */
.card:not(.eager){animation:linear both wall-rise view();animation-range:entry entry 45%}
```

Don't repair it. It would leave the cards at the bottom of the screen half-transparent while people browse. Deleting it also makes dev match the live site.

**3. Two keyframes are defined twice.** `rise-solid` is 10 px in `global.css` and 14 px in `SectionGrid.astro`, and `wall-rise` is 16 px and 14 px. The last one loaded wins, so headings move a different distance depending on the page.

## Target

| What | Now | Target |
| --- | --- | --- |
| `.enter`, `.enter-solid` | 620 ms, delays 60 to 380 ms | `0.4s var(--ease-out-expo)`, delays 0, 30, 60, 90, 120 ms |
| First 8 cards | 700 ms, delays 80 to 430 ms | `0.4s var(--ease-out-expo)`, delay `calc(var(--i) * 30ms)` |
| Company page thumbnails | 600 ms, delays 120 to 320 ms | `0.4s var(--ease-out-expo)`, delays 0 to 150 ms |
| Distance | 10, 12 or 14 px | 10 px everywhere, from one `rise-solid` in `global.css` |

Everything settles within 610 ms.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library.
- Shared keyframes live in `src/styles/global.css` under `/* --- Motion --- */`. Easing tokens are at lines 55-59.
- Anything that may be the largest element on screen at load only moves and never starts invisible. That is what `rise-solid` is for. Keep it.
- Entrances sit inside `@media (prefers-reduced-motion: no-preference)`.

## Steps

Each "Replace" block occurs exactly once in its file.

### Step 1 — `src/styles/global.css`

**Replace**

```css
@keyframes wall-rise { from { opacity: 0; transform: translateY(16px); } }
@keyframes shimmer { to { background-position: 0 0; } }
```

**With**

```css

```

### Step 2 — `src/styles/global.css`

**Replace**

```css
  .enter-solid { animation: rise-solid 0.62s var(--ease-out-expo) both; }
  .enter { animation: rise 0.62s var(--ease-out-expo) both; }
  .enter-1 { animation-delay: 60ms; }
  .enter-2 { animation-delay: 140ms; }
  .enter-3 { animation-delay: 220ms; }
  .enter-4 { animation-delay: 300ms; }
  .enter-5 { animation-delay: 380ms; }
```

**With**

```css
  .enter-solid { animation: rise-solid 0.4s var(--ease-out-expo) both; }
  .enter { animation: rise 0.4s var(--ease-out-expo) both; }
  .enter-1 { animation-delay: 0ms; }
  .enter-2 { animation-delay: 30ms; }
  .enter-3 { animation-delay: 60ms; }
  .enter-4 { animation-delay: 90ms; }
  .enter-5 { animation-delay: 120ms; }
```

### Step 3 — `src/components/SectionGrid.astro`

**Replace**

```css
  /* Entrances: first rows settle in (transform only, never invisible); the rest rise as they scroll in. */
```

**With**

```css
  /* Entrance: the first rows settle in (transform only, never invisible). */
```

### Step 4 — `src/components/SectionGrid.astro`

**Replace**

```css
    .card.eager { animation: rise-solid 0.7s var(--ease-out-expo) both; animation-delay: calc(0.08s + var(--i) * 50ms); }
    @supports (animation-timeline: view()) {
      .card:not(.eager) { animation: wall-rise linear both; animation-timeline: view(); animation-range: entry 0% entry 45%; }
    }
  }
  @keyframes rise-solid { from { transform: translateY(14px); } }
  @keyframes wall-rise { from { opacity: 0; transform: translateY(14px); } }
```

**With**

```css
    .card.eager { animation: rise-solid 0.4s var(--ease-out-expo) both; animation-delay: calc(var(--i) * 30ms); }
  }
```

### Step 5 — `src/components/CompanySectionGrid.astro`

**Replace**

```css
    .mini { animation: mini-rise 0.6s var(--ease-out-expo) both; }
    .mini:nth-child(1) { animation-delay: 0.12s; }
    .mini:nth-child(2) { animation-delay: 0.16s; }
    .mini:nth-child(3) { animation-delay: 0.2s; }
    .mini:nth-child(4) { animation-delay: 0.24s; }
    .mini:nth-child(5) { animation-delay: 0.28s; }
    .mini:nth-child(n + 6) { animation-delay: 0.32s; }
  }
  /* Transform only: the first thumbnails may be the LCP element. */
  @keyframes mini-rise { from { transform: translateY(12px); } }
```

**With**

```css
    /* rise-solid moves only, never fades: the first thumbnails may be the LCP element. */
    .mini { animation: rise-solid 0.4s var(--ease-out-expo) both; }
    .mini:nth-child(2) { animation-delay: 30ms; }
    .mini:nth-child(3) { animation-delay: 60ms; }
    .mini:nth-child(4) { animation-delay: 90ms; }
    .mini:nth-child(5) { animation-delay: 120ms; }
    .mini:nth-child(n + 6) { animation-delay: 150ms; }
  }
```

### Step 6 — `src/pages/categories/index.astro`

**Replace**

```css
  /* Cards below the first row rise as they scroll into view (bencho wall-rise). */
  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: view()) {
      .item.later { animation: wall-rise linear both; animation-timeline: view(); animation-range: entry 0% entry 55%; }
    }
  }
```

**With**

```css

```

### Step 7 — `src/pages/categories/index.astro`

**Replace**

```astro
        <li class:list={['item', { later: i >= 4 }]}>
```

**With**

```astro
        <li class="item">
```

### Step 8 — `src/pages/industries/index.astro`

**Replace**

```css
  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: view()) {
      .item.later { animation: wall-rise linear both; animation-timeline: view(); animation-range: entry 0% entry 55%; }
    }
  }
```

**With**

```css

```

### Step 9 — `src/pages/industries/index.astro`

**Replace**

```astro
        <li class:list={['item', { later: i >= 4 }]}>
```

**With**

```astro
        <li class="item">
```

### Step 10 — `src/pages/tags/index.astro`

**Replace**

```css
  @media (prefers-reduced-motion: no-preference) {
    @supports (animation-timeline: view()) {
      .item.later { animation: wall-rise linear both; animation-timeline: view(); animation-range: entry 0% entry 55%; }
    }
  }
```

**With**

```css

```

### Step 11 — `src/pages/tags/index.astro`

**Replace**

```astro
              <li class:list={['item', { later: !eagerIds.has(t.id) }]}>
```

**With**

```astro
              <li class="item">
```

## Boundaries

- Edit only the six files named above.
- Do NOT make any `rise-solid` element start transparent. It would hurt the page's loading score.
- Do NOT change the `eager` prop, `eagerCount` or image loading attributes. `i` and `eagerIds` are still used for those.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report.

## Verification

- **Mechanical**, from the `site/` folder:
  - `grep -rnE "wall-rise|mini-rise|shimmer|animation-timeline" src` prints nothing.
  - `grep -rn "@keyframes rise-solid" src` prints one line, in `global.css`.
  - `npx astro check` reports 0 errors, and `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410`.
  - Open `/hero-sections/`, `/companies/stripe/` and `/categories/`. The page feels settled almost at once, with a slight left-to-right ripple.
  - Scroll down quickly. Cards are fully visible as soon as they appear.
  - Click through five pages in a row. The motion never makes you wait.
- **Done when** nothing is still moving 0.65 seconds after a page loads.
