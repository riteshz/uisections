# 002 — Swap sections instantly when stepping with keys or arrows

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: HIGH
- **Category**: Purpose & frequency
- **Depends on**: 001
- **Estimated scope**: 1 file (`src/components/Lightbox.astro`), about 10 lines

## Problem

In the section viewer, ← and → move through hundreds of sections (327 on the hero page). It is the most repeated action on the site, and every press replays a fade and slide:

```css
/* src/components/Lightbox.astro:247 and :303 — current */
.lb-img.is-swapping { animation: lb-swap 0.32s var(--ease-out-expo) both; }
@keyframes lb-swap { from { opacity: 0.35; transform: translateX(var(--dx, 0)); } }
```

Each press restarts at 35% opacity, so pressing → quickly or holding it makes the screenshot flicker and never settle. Measured in Chrome: opacity fell to 0.35 on each press.

## Target

- **Keys and arrow buttons**: no animation. The next screenshot is simply there.
- **Swipe on touch screens**: keep a short slide, because it confirms the direction of the finger. `0.2s var(--ease-out-expo)`, from `opacity: 0.6` and the existing 14 px offset.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library.
- Easing tokens live in `src/styles/global.css:55-59`. Use `--ease-out-expo`.
- `fill(a, dir)` already skips the animation when `dir` is `0`. Use that instead of adding a new switch.

## Steps

Every step edits `src/components/Lightbox.astro`. Each "Replace" block occurs exactly once after plan 001.

### Step 1 — shorter slide

**Replace**

```css
animation: lb-swap 0.32s var(--ease-out-expo) both;
```

**With**

```css
animation: lb-swap 0.2s var(--ease-out-expo) both;
```

### Step 2 — shallower fade

**Replace**

```css
  @keyframes lb-swap { from { opacity: 0.35; transform: translateX(var(--dx, 0)); } }
```

**With**

```css
  @keyframes lb-swap { from { opacity: 0.6; transform: translateX(var(--dx, 0)); } }
```

### Step 3 — always clear the last slide

**Replace**

```ts
      if (dir && !reduce.matches) {
        img.classList.remove('is-swapping', 'from-left', 'from-right');
```

**With**

```ts
      img.classList.remove('is-swapping', 'from-left', 'from-right');
      if (dir && !reduce.matches) {
```

### Step 4 — only slide when asked

**Replace**

```ts
    function step(dir: number) {
```

**With**

```ts
    /** Only a swipe slides the image; keys and buttons swap it at once, so holding → never flickers. */
    function step(dir: number, slide = false) {
```

### Step 5 — pass the choice on

**Replace**

```ts
        open(next, { push: false, dir });
```

**With**

```ts
        open(next, { push: false, dir: slide ? dir : 0 });
```

### Step 6 — swipes ask for it

**Replace**

```ts
step(dx < 0 ? 1 : -1);
```

**With**

```ts
step(dx < 0 ? 1 : -1, true);
```

## Boundaries

- Edit only `src/components/Lightbox.astro`. Do NOT change the key handlers, the buttons or the swipe thresholds.
- Do NOT remove the preloading of neighbouring images (`new Image().src`). Instant swaps depend on it.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report. Plan 001 must be done first.

## Verification

- **Mechanical**, from the `site/` folder: `npx astro check` reports 0 errors, and `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410`, open `http://localhost:4410/hero-sections/` and click a card.
  - Hold →. Screenshots change crisply, with no flicker or dimming, and the counter keeps up.
  - Click the side arrows. The swap is just as instant.
  - On a real phone, or with touch emulation, swipe left. The next screenshot slides in from the right.
  - Swipe once, then press →. The key press must not replay the slide.
- **Done when** stepping by key never changes the opacity of `[data-lb-img]` and swiping still slides.
