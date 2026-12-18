# 003 — Open the search palette instantly

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: HIGH
- **Category**: Purpose & frequency
- **Estimated scope**: 1 file (`src/components/CommandPalette.astro`), about 6 lines removed

## Problem

The search palette opens with ⌘K, with `/`, or as soon as someone types in the floating search bar, which hands over the first letter. It fades in from nothing:

```css
/* src/components/CommandPalette.astro:56 — current */
.pal[open] { animation: pal-in 0.22s var(--ease-out-expo) both; }
.pal[open]::backdrop { animation: pal-fade 0.22s var(--ease-out) both; }
```

The visitor is already typing when it appears, so for 220 ms their letters land in a box that is still fading and moving. Keyboard-opened UI should never animate, and closing is already instant.

The highlight has the same problem. Moving through results with ↑ and ↓ fades the icon colour over 150 ms, so it trails behind the selection:

```css
/* src/components/CommandPalette.astro:135 — current, inside .pal-ico */
transition: background-color 0.15s, color 0.15s;
```

## Target

No entrance animation on the palette or its backdrop, and no transition on `.pal-ico`. Everything else stays as it is.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library.
- Exemplar: the palette's own closing, which calls `dialog.close()` with no animation.

## Steps

Every step edits `src/components/CommandPalette.astro`. Each "Replace" block occurs exactly once.

### Step 1 — remove the entrance

**Replace**

```css
  .pal[open] { animation: pal-in 0.22s var(--ease-out-expo) both; }
  .pal[open]::backdrop { animation: pal-fade 0.22s var(--ease-out) both; }
  @keyframes pal-in { from { opacity: 0; transform: translateY(-8px) scale(0.97); } }
  @keyframes pal-fade { from { opacity: 0; } }
```

**With**

```css
  /* No open or close animation: it is opened from the keyboard and typed into at once. */
```

### Step 2 — remove the trailing highlight

**Replace**

```css
    color: var(--ink-3);
    transition: background-color 0.15s, color 0.15s;
  }
```

**With**

```css
    color: var(--ink-3);
  }
```

### Step 3 — remove the phone override

**Replace**

```css
    .pal[open] { animation-name: pal-fade; }
```

**With**

```css

```

## Boundaries

- Edit only `src/components/CommandPalette.astro`. Do NOT touch its script or markup.
- Do NOT remove the animation from `FilterDialog.astro`. It is an occasional dialog, and its 240 ms entrance is right.
- Keep the hover transition on `.pal-esc`.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report.

## Verification

- **Mechanical**, from the `site/` folder:
  - `grep -n "animation\|pal-in \|pal-fade" src/components/CommandPalette.astro` prints only the new comment.
  - `npx astro check` reports 0 errors, and `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410` and open `http://localhost:4410/`.
  - Press ⌘K (Ctrl+K on Windows) several times quickly. The palette appears and disappears with no fade.
  - Click the floating search bar and type "pricing" at normal speed. No letter is lost and nothing moves.
  - Hold ↓. The dark icon stays exactly with the highlighted row.
- **Done when** `document.querySelector('dialog[data-palette]').getAnimations().length` is `0` right after opening.
