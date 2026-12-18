# 007 — Apply filter chips instantly

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: MEDIUM
- **Category**: Purpose & frequency
- **Depends on**: 006
- **Estimated scope**: 2 files, about 15 lines, mostly removed

## Problem

The filter chips above the grid on section type, style and industry pages blank the first 12 results and fade them back one by one:

```ts
// src/components/FilterBar.astro:76-88 — current
card.animate(
  [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
  { duration: 340, delay: k * 28, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' },
);
```

Filtering is something people do over and over to compare results. Measured in Chrome: all 12 visible cards are invisible on the first frame, and the grid takes 643 ms to settle. Each new click starts again from blank.

There is a second, hidden cause. Cards are filtered with `hidden`, and showing a `.card.eager` again makes the browser replay its page-load entrance. The Explore page filters instantly, so the two behave differently.

## Target

Results swap in the same frame as the click, with no animation, matching Explore. The grid gets an `is-filtered` class on first use, which switches off the replayed entrance.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library.
- Exemplar: `apply()` in `src/pages/index.astro`, which replaces the cards with no animation.
- `SectionGrid.astro` uses `<style is:global>`, so a class added by script works there.

## Steps

Each "Replace" block occurs exactly once in its file.

### Step 1 — `src/components/FilterBar.astro`

**Replace**

```ts
      // Let the first matching cards settle in instead of popping.
      if (push && !reduceMotion.matches) {
        let k = 0;
        for (const card of cards) {
          if (card.hidden) continue;
          card.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
            { duration: 340, delay: k * 28, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' },
          );
          if (++k >= 12) break;
        }
      }
```

**With**

```ts

```

### Step 2 — `src/components/FilterBar.astro`

**Replace**

```ts
      let shown = 0;
```

**With**

```ts
      // Results swap at once, like Explore; the class stops re-shown cards replaying their entrance.
      grid.classList.add('is-filtered');
      let shown = 0;
```

### Step 3 — `src/components/FilterBar.astro`

`reduceMotion` would otherwise be unused. It now stops the chip row gliding for people who ask for less motion.

**Replace**

```ts
behavior: 'smooth' });
```

**With**

```ts
behavior: reduceMotion.matches ? 'instant' : 'smooth' });
```

### Step 4 — `src/components/SectionGrid.astro`

**Replace**

```css
    .card.eager { animation: rise-solid 0.4s var(--ease-out-expo) both; animation-delay: calc(var(--i) * 30ms); }
```

**With**

```css
    .card.eager { animation: rise-solid 0.4s var(--ease-out-expo) both; animation-delay: calc(var(--i) * 30ms); }
    /* Filtering hides and shows cards, which would replay the entrance. */
    .section-grid.is-filtered .card.eager { animation: none; }
```

## Boundaries

- Edit only the two files above. Do NOT change how cards are matched, the URL handling or the `grid:filtered` event.
- Do NOT replace the removed animation with another one.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report. Plan 006 must be done first.

## Verification

- **Mechanical**, from the `site/` folder:
  - `grep -n "animate(" src/components/FilterBar.astro` prints nothing.
  - `npx astro check` reports 0 errors, and `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410` and open `http://localhost:4410/hero-sections/`.
  - Click through several chips quickly. Results change the moment you click, with no blank frame and no ripple.
  - Click "All". The first eight cards return without sliding.
  - Reload. The page-load entrance still plays once.
- **Done when** no card has a running animation after a chip is clicked.
