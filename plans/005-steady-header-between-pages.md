# 005 — Keep the header steady between pages

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: MEDIUM
- **Category**: Cohesion
- **Estimated scope**: 1 file (`src/styles/global.css`), about 8 lines

## Problem

Every page change crossfades the whole page. The comment says the header and footer stay put, but they don't:

```css
/* src/styles/global.css:73-80 — current */
/* Page-to-page: a quick crossfade; the header and footer stay put. */
@media (prefers-reduced-motion: no-preference) {
  html { scroll-behavior: smooth; }
  ::view-transition-old(root) { animation: vt-out 0.16s var(--ease-out) both; }
  ::view-transition-new(root) { animation: vt-in 0.3s var(--ease-out) both; }
}
@keyframes vt-out { to { opacity: 0; } }
@keyframes vt-in { from { opacity: 0; } }
```

The old page is gone in 160 ms while the new one needs 300 ms, so in between both are partly transparent. Setting `animation` also drops the browser's own blending, which exists to prevent this. The logo, the menu and the search bar are the same on both pages, yet they blink on every click. Measured in Chrome 80 ms into a page change: the logo's black faded from grey level 24 to 101, out of 255.

## Target

Set only the duration and leave the browser's built-in crossfade alone. Its two halves always add up to a full image, so anything identical on both pages stays perfectly still.

```css
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0.2s; }
```

## Repo conventions to follow

- This is an Astro 7 static site. Page changes use the browser's cross-document view transitions, switched on by `@view-transition { navigation: auto; }` at `src/styles/global.css:71`. There is no client-side router.
- Global motion rules live in `src/styles/global.css`, inside `@media (prefers-reduced-motion: no-preference)`.

## Steps

Every step edits `src/styles/global.css`. Each "Replace" block occurs exactly once.

### Step 1 — the comment

**Replace**

```css
/* Page-to-page: a quick crossfade; the header and footer stay put. */
```

**With**

```css
/* Page-to-page: a quick crossfade. Only the duration is set: the browser's own fade keeps both
   halves in step, so anything identical on both pages (header, search bar) holds perfectly still. */
```

### Step 2 — the crossfade

**Replace**

```css
  ::view-transition-old(root) { animation: vt-out 0.16s var(--ease-out) both; }
  ::view-transition-new(root) { animation: vt-in 0.3s var(--ease-out) both; }
}
@keyframes vt-out { to { opacity: 0; } }
@keyframes vt-in { from { opacity: 0; } }
```

**With**

```css
  ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0.2s; }
}
```

## Boundaries

- Edit only `src/styles/global.css`.
- Do NOT add `view-transition-name` to the header or search bar. Named elements are drawn above the open viewer during a page change, and they lose their background blur.
- Do NOT set `animation`, `animation-name` or `mix-blend-mode` on these pseudo-elements. Any of them brings the blink back.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report.

## Verification

- **Mechanical**, from the `site/` folder:
  - `grep -rn "vt-in\|vt-out" src` prints nothing.
  - `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**, in Chrome, Edge or Safari 18.2 or later: run `npx astro dev --port 4410` and open `http://localhost:4410/categories/`.
  - Click between Section types, Styles and Industries while watching the logo. It doesn't dim or blink.
  - Only the page content and the highlighted menu item change.
  - In DevTools, Animations panel at 10% speed, confirm that the logo keeps its full black throughout.
- **Done when** the logo looks the same before, during and after a page change.
