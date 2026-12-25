/** Section cards before the first sponsored card (the end of the top row on desktop), and between repeats. */
const FIRST = 3;
const EVERY = 40;

/** How many section cards come before sponsored card `n`, in a grid of `total`; null when it gets none. */
export function sponsorSlot(n: number, total: number): number | null {
  if (n === 0) return total > 0 ? Math.min(total, FIRST) : null;
  const slot = FIRST + n * EVERY;
  return slot < total ? slot : null;
}

/** Puts the sponsored cards back in their slots after a grid's cards change, adding or removing repeats. */
export function placeSponsors(grid: HTMLElement, sponsors: HTMLElement[]) {
  if (!sponsors.length) return;
  const cards = grid.querySelectorAll<HTMLElement>(':scope > li:not([hidden], [data-sponsor])');
  let n = 0;
  for (let slot = sponsorSlot(0, cards.length); slot !== null; slot = sponsorSlot(++n, cards.length)) {
    if (!sponsors[n]) {
      // Repeats alternate between the versions, like the ones in the page's HTML.
      sponsors[n] = (sponsors[n - 2] ?? sponsors[0]).cloneNode(true) as HTMLElement;
      sponsors[n].classList.remove('eager');
    }
    const before = cards[slot - 1];
    if (before.nextElementSibling !== sponsors[n]) before.after(sponsors[n]);
  }
  for (const extra of sponsors.slice(n)) extra.remove();
}
