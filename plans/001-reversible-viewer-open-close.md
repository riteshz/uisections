# 001 — Make the section viewer open and close reversibly

- **Status**: TODO
- **Commit**: 134de42
- **Severity**: HIGH
- **Category**: Interruptibility
- **Estimated scope**: 1 file (`src/components/Lightbox.astro`), about 45 lines

## Problem

The section viewer is the `<dialog data-lb>` that opens when a visitor clicks any screenshot. It opens and closes with CSS keyframes, plus a JavaScript timer that removes the dialog. Keyframes always start from their first frame, so the viewer can't turn around midway.

```css
/* src/components/Lightbox.astro:110 — current */
.lb[open] .lb-panel { animation: lb-in 0.42s var(--ease-out-expo) both; }
.lb.is-closing .lb-panel { animation: lb-out 0.2s var(--ease-out) both; }
/* :319, phones */
.lb[open] .lb-panel { animation: lb-up 0.44s var(--ease-out-expo) both; }
.lb.is-closing .lb-panel { animation: lb-down 0.24s var(--ease-out) both; }
```

```ts
// src/components/Lightbox.astro:444 — current
setTimeout(finish, 200);
```

Three things go wrong, all measured in Chrome:

1. **It jumps.** Closing while it is still opening snaps the panel to full opacity for a frame, then fades it.
2. **It leaves a wrong URL.** Pressing → within 200 ms of closing still steps to the next section. The viewer closes, but the address bar keeps `#s-<id>` for a section that isn't open, so a reload or a shared link opens it.
3. **The phone sheet is cut off.** Its exit takes 240 ms but the timer fires at 200 ms. On an 844 px screen it vanished with its top at 818 px.

## Target

Two states joined by transitions. The resting (hidden) state is the default, and the class `is-shown` is the open state. Transitions retarget from wherever the panel is.

| Part | Enter | Exit |
| --- | --- | --- |
| Panel, desktop | opacity and transform, `0.42s var(--ease-out-expo)` | `0.2s var(--ease-out)` |
| Panel, phones (≤ 720px) | transform only, `0.44s var(--ease-out-expo)` | `0.2s var(--ease-out)` |
| Backdrop | opacity `0.28s var(--ease-out)` | opacity `0.2s var(--ease-out)` |
| Side arrows | opacity `0.2s var(--ease-out)` | same |

Hidden state: `opacity: 0; transform: translateY(12px) scale(0.985)` on desktop, `transform: translateY(100%)` on phones. JavaScript removes the dialog after 220 ms, just after the 200 ms exit.

## Repo conventions to follow

- This is an Astro 7 static site with plain CSS inside components and no motion library. Light theme only.
- Easing tokens live in `src/styles/global.css:55-59`: `--ease-out-expo`, `--ease-out`, `--ease-spring`, `--ease-soft`, `--ease-morph`. Use them by name and add no new ones.
- Exemplar of the same pattern in this file: `.lb-toast` (line 196) rests hidden and transitions when `.is-on` is added.

## Steps

Every step edits `src/components/Lightbox.astro`. Each "Replace" block occurs exactly once.

### Step 1 — backdrop

**Replace**

```css
  .lb[open]::backdrop { animation: lb-fade 0.28s var(--ease-out) both; }
  .lb.is-closing::backdrop { animation: lb-fade-out 0.2s var(--ease-out) both; }
```

**With**

```css
  /* Open and close are transitions between two states, so either can turn around midway.
     The exit is 0.2s everywhere: EXIT_MS in the script must stay a little longer. */
  .lb::backdrop { opacity: 0; transition: opacity 0.2s var(--ease-out); }
  .lb.is-shown::backdrop { opacity: 1; transition-duration: 0.28s; }
```

### Step 2 — panel

**Replace**

```css
  .lb[open] .lb-panel { animation: lb-in 0.42s var(--ease-out-expo) both; }
  .lb.is-closing .lb-panel { animation: lb-out 0.2s var(--ease-out) both; }
```

**With**

```css
  .lb-panel { opacity: 0; transform: translateY(12px) scale(0.985); transition: opacity 0.2s var(--ease-out), transform 0.2s var(--ease-out); }
  .lb.is-shown .lb-panel { opacity: 1; transform: none; transition: opacity 0.42s var(--ease-out-expo), transform 0.42s var(--ease-out-expo); }
```

### Step 3 — side arrows

**Replace**

```css
    transition: background-color 0.18s, scale 0.26s var(--ease-soft);
  }
```

**With**

```css
    opacity: 0;
    transition: opacity 0.2s var(--ease-out), background-color 0.18s, scale 0.26s var(--ease-soft);
  }
  .lb.is-shown .lb-arrow { opacity: 1; }
```

### Step 4 — delete the old keyframes

**Replace**

```css
  .lb[open] .lb-arrow { animation: lb-fade 0.3s var(--ease-out) 0.12s both; }

  @keyframes lb-fade { from { opacity: 0; } }
  @keyframes lb-fade-out { to { opacity: 0; } }
  @keyframes lb-in { from { opacity: 0; transform: translateY(18px) scale(0.985); } }
  @keyframes lb-out { to { opacity: 0; transform: translateY(8px) scale(0.99); } }
  @keyframes lb-up { from { transform: translateY(100%); } }
  @keyframes lb-down { to { transform: translateY(100%); } }
```

**With**

```css

```

### Step 5 — phone sheet

**Replace**

```css
    .lb[open] .lb-panel { animation: lb-up 0.44s var(--ease-out-expo) both; }
    .lb.is-closing .lb-panel { animation: lb-down 0.24s var(--ease-out) both; }
```

**With**

```css
    /* A bottom sheet: it slides, it doesn't fade. */
    .lb-panel { opacity: 1; transform: translateY(100%); }
    .lb.is-shown .lb-panel { transition: transform 0.44s var(--ease-out-expo); }
```

### Step 6 — script state

**Replace**

```ts
    let closing = false;

```

**With**

```ts
    let closing = false;
    let closeTimer = 0;
    const EXIT_MS = 220; // the 0.2s exit transitions plus one frame

```

### Step 7 — opening

**Replace**

```ts
      if (!dialog.open) {
        closing = false;
        dialog.classList.remove('is-closing');
        dialog.showModal();
        stage.focus({ preventScroll: true });
      }
```

**With**

```ts
      // Reopened while closing: cancel the close and let the transitions turn around.
      clearTimeout(closeTimer);
      closing = false;
      if (!dialog.open) {
        dialog.showModal();
        stage.focus({ preventScroll: true });
        void dialog.offsetWidth; // commit the hidden state, so the entrance starts from it
      }
      dialog.classList.add('is-shown');
```

### Step 8 — finishing the close

**Replace**

```ts
        dialog.classList.remove('is-closing');
        dialog.close();
```

**With**

```ts
        dialog.classList.remove('is-shown');
        dialog.close();
```

### Step 9 — starting the close

**Replace**

```ts
      dialog.classList.add('is-closing');
      setTimeout(finish, 200);
```

**With**

```ts
      dialog.classList.remove('is-shown');
      closeTimer = window.setTimeout(finish, EXIT_MS);
```

### Step 10 — ignore stepping while closing

**Replace**

```ts
    function step(dir: number) {
      const list = anchors();
```

**With**

```ts
    function step(dir: number) {
      if (closing) return;
      const list = anchors();
```

### Step 11 — pages restored by the back button

**Replace**

```ts
      closing = false;
      dialog.classList.remove('is-closing');
      if (dialog.open) dialog.close();
```

**With**

```ts
      closing = false;
      clearTimeout(closeTimer);
      dialog.classList.remove('is-shown');
      if (dialog.open) dialog.close();
```

## Boundaries

- Edit only `src/components/Lightbox.astro`. Do NOT change its markup, the copy menu, the toast or the analytics calls.
- Do NOT touch `.lb-img.is-swapping` or `lb-swap`. Plan 002 covers those.
- Do NOT add dependencies.
- Do NOT commit or push. Pushing to `main` deploys the live site.
- If a "Replace" block isn't in the file exactly once, STOP and report.

## Verification

- **Mechanical**, from the `site/` folder:
  - `grep -nE "is-closing|lb-in |lb-out|lb-up|lb-down|lb-fade" src/components/Lightbox.astro` prints nothing.
  - `npx astro check` reports 0 errors. One existing hint about `execCommand` is expected.
  - `npm run build && node scripts/verify-dist.mjs` ends with `✓ dist verified`.
- **Feel check**: run `npx astro dev --port 4410` and open `http://localhost:4410/hero-sections/`.
  - Click a card, then press Esc at once, several times. The viewer fades out from where it is and never flashes to full opacity.
  - Close it and press → straight away. The address bar must not end in `#s-…`.
  - Close it, then press the browser's Forward button at once. It turns around and stays open.
  - At 390 px wide, the sheet slides fully off the bottom before it disappears.
  - In DevTools, Animations panel at 10% speed, confirm that the backdrop, panel and arrows leave together.
- **Done when** all of the above pass.
