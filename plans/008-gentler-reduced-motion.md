# 008 — Keep gentle feedback for people who reduce motion

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Depends on**: 001, 002, 003, 006 and 007. Do this one last.
- **Estimated scope**: 4 files, about 25 lines

## Problem

When a visitor's system asks for reduced motion, one rule switches off everything:

```css
/* src/styles/global.css:239-241 — current */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; scroll-behavior: auto !important; }
}
```

Reduced motion means no movement. It doesn't mean no feedback. Colour changes and fades are safe and help people follow what happened, but here buttons snap between colours and the viewer pops in and out.

## Target

- **Movement** (`translate`, `scale`, `rotate`, `transform`, `gap`) happens at once, with no transition.
- **Opacity, colour and shadow** keep their normal transitions.
- Keyframes that move get a fade version: `0.2s` for the viewer and Filter dialog, `0.15s` for small menus, both with `var(--ease-out)`.
- Scrolling started by scripts jumps and doesn't glide.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library.
- Shared keyframes live in `src/styles/global.css` under `/* --- Motion --- */`.
- Page entrances already sit inside `@media (prefers-reduced-motion: no-preference)`, so they are off here without extra work.
- Each component keeps its own reduced-motion rules at the end of its `<style>`. Exemplar: `src/components/Lightbox.astro`, the last `@media` block.

## Steps

Each "Replace" block occurs exactly once in its file after the earlier plans.

### Step 1 — `src/styles/global.css`

**Replace**

```css
@keyframes rise-solid { from { transform: translateY(10px); } }
```

**With**

```css
@keyframes rise-solid { from { transform: translateY(10px); } }
@keyframes fade { from { opacity: 0; } }
```

### Step 2 — `src/styles/global.css`

**Replace**

```css
  *, *::before, *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; scroll-behavior: auto !important; }
```

**With**

```css
  /* Fades and colour changes stay; anything that moves happens at once. Keyframes that move
     need their own reduced version (use the fade keyframes above). */
  *, *::before, *::after, ::backdrop {
    transition-property: opacity, color, background-color, border-color, text-decoration-color, box-shadow, visibility !important;
    transition-delay: 0s !important;
  }
```

### Step 3 — `src/components/Lightbox.astro`

**Replace**

```css
    .lb-img.is-swapping, .lb-menu, .lb .is-busy .lb-copy-ic { animation: none; }
```

**With**

```css
    /* The viewer fades instead of moving, on phones too. */
    .lb-panel { opacity: 0; transform: none; transition: opacity 0.2s var(--ease-out); }
    .lb.is-shown .lb-panel { opacity: 1; transition: opacity 0.2s var(--ease-out); }
    .lb-menu { animation: fade 0.15s var(--ease-out) both; }
    .lb-img.is-swapping, .lb .is-busy .lb-copy-ic { animation: none; }
```

### Step 4 — `src/components/Lightbox.astro`

The viewer now fades out, so the script must wait for it.

**Replace**

```ts
      if (reduce.matches) return finish();
```

**With**

```ts

```

### Step 5 — `src/components/FilterDialog.astro`

**Replace**

```css
  @media (prefers-reduced-motion: reduce) { .flt[open], .flt[open]::backdrop { animation: none; } }
```

**With**

```css
  @media (prefers-reduced-motion: reduce) { .flt[open] { animation: flt-fade 0.2s var(--ease-out) both; } }
```

### Step 6 — `src/components/FilterDialog.astro`

**Replace**

```ts
behavior: 'smooth' });
```

**With**

```ts
behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
```

### Step 7 — `src/components/SiteHeader.astro`

**Replace**

```css
  @media (max-width: 900px) and (prefers-reduced-motion: reduce) {
    .site-header[data-bare] { translate: none; }
  }
```

**With**

```css
  @media (max-width: 900px) and (prefers-reduced-motion: reduce) {
    .site-header[data-bare] { translate: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .menu[open] .menu-panel { animation: fade 0.15s var(--ease-out) both; }
  }
```

## Boundaries

- Edit only the four files above. Nothing may change for visitors who haven't asked for reduced motion.
- Do NOT bring back a rule that sets every duration to 1 ms.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report. The earlier plans must be done first.

## Verification

- **Mechanical**, from the `site/` folder: `npx astro check` reports 0 errors, and `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410`, open `http://localhost:4410/hero-sections/`, and in DevTools, Rendering panel, set "Emulate prefers-reduced-motion" to "reduce".
  - Open and close a section. It fades in and out without rising or scaling.
  - At 390 px wide, it fades and the sheet doesn't slide. The header menu fades too.
  - Hover the chips and buttons. Colours ease and nothing glides.
  - Open the Copy menu and the Filter dialog. Both fade in place.
  - Set the emulation back to "No emulation" and confirm that the normal motion is unchanged.
- **Done when** nothing glides with the setting on, and fades and colours still ease.
