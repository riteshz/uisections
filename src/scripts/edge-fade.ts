/**
 * Marks which edges of a scrolling row hide more content, for the [data-over] fades in
 * global.css. Returns the check, to run again after the row's content changes.
 */
export function edgeFade(row: HTMLElement) {
  const update = () => {
    const max = row.scrollWidth - row.clientWidth;
    const x = row.scrollLeft;
    row.dataset.over = max <= 2 ? '' : x <= 2 ? 'end' : x >= max - 2 ? 'start' : 'both';
  };
  row.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  new ResizeObserver(update).observe(row);
  update();
  return update;
}
