# Animation plans

Written against commit `134de42`. Each plan is self-contained, so it can go to any developer or coding agent as a single file.

| # | Plan | Severity | Files | Depends on | Status |
| --- | --- | --- | --- | --- | --- |
| [001](001-reversible-viewer-open-close.md) | Make the section viewer open and close reversibly | HIGH | `Lightbox` | none | DONE |
| [002](002-instant-viewer-stepping.md) | Swap sections instantly when stepping with keys or arrows | HIGH | `Lightbox` | 001 | DONE |
| [003](003-instant-search-palette.md) | Open the search palette instantly | HIGH | `CommandPalette` | none | DONE |
| [004](004-steady-card-hover.md) | Stop card hovers flickering and getting cut off | HIGH | `SectionGrid`, `CompanySectionGrid` | none | DONE |
| [005](005-steady-header-between-pages.md) | Keep the header steady between pages | MEDIUM | `global.css` | none | DONE |
| [006](006-shorter-page-entrances.md) | Shorten page entrances and delete the scroll fade that never ships | MEDIUM | `global.css`, both grids, 3 pages | 004, 005 | DONE |
| [007](007-instant-filter-chips.md) | Apply filter chips instantly | MEDIUM | `FilterBar`, `SectionGrid` | 006 | DONE |
| [008](008-gentler-reduced-motion.md) | Keep gentle feedback for people who reduce motion | MEDIUM | `global.css`, `Lightbox`, `FilterDialog`, `SiteHeader` | 001, 002, 003, 006, 007 | DONE |

## Order

Follow the numbers. Plans 001, 003, 004 and 005 touch different files, so different people can do them at the same time. The rest go in order after those.

All eight are applied. Don't push until you have looked at the result, because pushing to `main` deploys the live site.

## Expected result

Measured in headless Chrome, before and after applying all eight plans to a copy of the site.

| Check | Before | After |
| --- | --- | --- |
| Hover events in 2 s with the pointer at a card's bottom edge | 39 | 2 |
| Hover shadow on cards after the 8th | cut off | visible |
| Lowest opacity of the screenshot while pressing → | 0.35 | 1 |
| Logo's black during a page change (24 is normal, 255 is white) | 101 | 24 |
| Cards blank on the first frame after a filter click | 12 | 0 |
| Filter click until the grid is still | 643 ms | 0 ms |
| Page load until the first cards are still | 1130 ms | 610 ms |
| Phone sheet's top edge when removed (844 px screen) | 818 px | 844 px |

## Built on top of the plans

Five additions, made after the eight plans. They replace two details: the viewer's 420 ms rise (plan 001), and the slide that played after a swipe (plan 002).

- **"Show more"** says "Loading…" if the wait passes 150 ms. If the data fails to load, the button and the Filter dialog now offer another try.
- **Swipes follow the finger** between sections (`src/scripts/viewer-gestures.ts`).
- **The phone sheet can be pulled down** to close it (same file).
- **The viewer opens from the clicked card** on wider screens. Opened from the keyboard, it only fades.
- **The Filter dialog fades out.** Browsers without `overlay` support close it at once.

The swipe and pull have been tested only with simulated touches in Chrome. Try them on a real iPhone and Android phone before shipping.

## Polish round

Made after the additions above. These are the rules to keep to from here on:

- **Press:** buttons use `--press` (0.97) and cards use `--press-card` (0.99), both over 0.16s with `--ease-out-expo`. Nothing changes size on hover.
- **Overshoot:** `--ease-spring` is only for the check mark after copying. `--ease-soft` is gone.
- **Arrows:** "More" links move only the arrow (`.go-arrow`). They used to animate `gap`, which made the browser redo layout.
- **Hover:** every hover style sits inside `@media (hover: hover)`.
- **Focus ring:** it is an `outline`, so a button's own shadow can't replace it.
- **Scrolling rows:** they fade only at an edge with more content (`src/scripts/edge-fade.ts`).
- **Dialogs:** the page keeps the scrollbar's width (`--scrollbar`) while one is open, so nothing shifts sideways.

## Checked and left alone

The Filter dialog's entrance, the copy menu, the toast, the mobile menu, the header that hides on scroll, and button press feedback are already right.
