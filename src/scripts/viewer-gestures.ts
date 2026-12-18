// Touch gestures for the section viewer: swipe sideways between sections, and pull the phone
// sheet down to close it. While a finger is down the content follows it exactly, with no
// easing; on release a CSS transition finishes the move, and a new touch can catch it midway.

type Dir = 1 | -1;

interface Options {
  dialog: HTMLDialogElement;
  panel: HTMLElement;
  /** Header: pulls the sheet. */
  bar: HTMLElement;
  /** Scroll area: swipes sideways, and pulls the sheet when it is scrolled to the top. */
  stage: HTMLElement;
  img: HTMLImageElement;
  /** Draws the next (1) or previous (-1) section into an image; false when there is none. */
  paint: (to: HTMLImageElement, dir: Dir) => boolean;
  step: (dir: Dir) => void;
  dismiss: () => void;
  closing: () => boolean;
}

const SLOP = 4; // px before a touch counts as a drag
const MIN_FLICK = 20; // px a flick must cover, so a shaky tap does nothing
const FLICK = 0.11; // px/ms
const SWIPE = 60; // px that commit a slow swipe
const PULL = 120; // px that commit a slow pull
const COMMIT_MS = 250;
const CANCEL_MS = 200;
export const PULL_MS = 300; // matches .lb.is-pulled in Lightbox.astro

export function viewerGestures({ dialog, panel, bar, stage, img, paint, step, dismiss, closing }: Options) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const sheet = matchMedia('(max-width: 720px)');

  // The neighbour that slides in beside the current screenshot.
  const peer = new Image();
  peer.className = 'lb-img lb-peer';
  peer.alt = '';
  peer.hidden = true;
  peer.setAttribute('aria-hidden', 'true');
  stage.append(peer);

  let finger = -1; // identifier of the touch being followed
  let zone: 'bar' | 'stage' = 'stage';
  let axis: '' | 'x' | 'y' = '';
  let fromX = 0, fromY = 0, fromT = 0; // where the drag started
  let base = 0; // offset the content already had when the drag started
  let at = 0; // current offset along the axis
  let last = 0, lastT = 0, speed = 0; // recent movement, to notice a change of mind
  let side: Dir | 0 = 0; // which neighbour the peer shows
  let landing: Dir | 0 = 0; // section the running settle ends on
  let landings = 0; // counts them, so only the latest one hides the peer
  let timer = 0;
  let pullTimer = 0;

  const offsetOf = (el: HTMLElement, axis: 'x' | 'y') => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return axis === 'x' ? m.m41 : m.m42;
  };
  /** Past an edge, things move less the further they are dragged. */
  const resist = (px: number, limit: number) => Math.sign(px) * limit * (1 - Math.exp(-Math.abs(px) / 120));

  // --- Sideways: between sections ---------------------------------------------------

  /** Puts the peer exactly where the viewer will show that section. */
  function placePeer() {
    const pad = parseFloat(getComputedStyle(stage).paddingTop);
    const w = Math.min(1100, stage.clientWidth - 2 * pad);
    const h = (w * peer.height) / peer.width;
    const spare = stage.clientHeight - 2 * pad - h;
    peer.style.width = `${w}px`;
    peer.style.left = `${(stage.clientWidth - w) / 2}px`;
    peer.style.top = `${stage.scrollTop + pad + Math.max(0, spare / 2)}px`;
  }

  function moveX(x: number) {
    const dir: Dir = x < 0 ? 1 : -1;
    if (x && side !== dir) {
      side = paint(peer, dir) ? dir : 0;
      peer.hidden = !side;
      if (side) placePeer();
    }
    at = side || !x ? x : resist(x, 48);
    img.style.transform = `translateX(${at}px)`;
    if (side) peer.style.transform = `translateX(${at + side * stage.clientWidth}px)`;
  }

  function clearX() {
    clearTimeout(timer);
    timer = 0;
    landing = side = 0;
    img.style.transition = img.style.transform = '';
    peer.style.transition = peer.style.transform = '';
    peer.hidden = true;
  }

  /** Ends on the neighbour the swipe was heading for, or back where it started. */
  function settleX(dir: Dir | 0) {
    const ms = reduce.matches ? 0 : dir ? COMMIT_MS : CANCEL_MS;
    const glide = `transform ${ms}ms var(${dir ? '--ease-drawer' : '--ease-out-expo'})`;
    img.style.transition = peer.style.transition = glide;
    img.style.transform = `translateX(${-dir * stage.clientWidth}px)`;
    peer.style.transform = `translateX(${dir ? 0 : side * stage.clientWidth}px)`;
    landing = dir;
    timer = window.setTimeout(landX, ms);
  }

  function landX() {
    const dir = landing;
    if (!dir || closing() || !dialog.open) return clearX();
    step(dir);
    // The peer already shows this section in this spot: keep it on top until the viewer's
    // own image has decoded, so nothing blinks.
    clearX();
    side = dir;
    peer.hidden = false;
    placePeer();
    const mine = ++landings;
    img.decode().catch(() => {}).then(() => {
      if (mine === landings && axis !== 'x' && !timer) clearX();
    });
  }

  /** A touch during a settle picks the screenshot up where it is. */
  function catchX() {
    const x = timer ? offsetOf(img, 'x') : 0;
    const dir = landing;
    clearX();
    if (!dir) return x;
    step(dir);
    return x + dir * stage.clientWidth;
  }

  // --- Down: pull the sheet to close it ----------------------------------------------

  function moveY(y: number) {
    at = y < 0 ? resist(y, 24) : y;
    panel.style.transform = `translateY(${at}px)`;
    dialog.style.setProperty('--dim', String(1 - Math.max(0, at) / panel.offsetHeight));
  }

  /** Hands the sheet back to the stylesheet, which moves it from wherever it is now. */
  function release({ keepPlace = false } = {}) {
    dialog.classList.remove('is-dragging');
    dialog.style.removeProperty('--dim');
    if (!keepPlace) panel.style.transform = '';
  }

  function settleY() {
    dialog.classList.add('is-pulled');
    release();
    pullTimer = window.setTimeout(() => dialog.classList.remove('is-pulled'), PULL_MS);
  }

  // --- Touches -----------------------------------------------------------------------

  panel.addEventListener('touchstart', (e) => {
    if (axis) return; // a second finger doesn't disturb a drag
    finger = -1;
    const target = e.target as HTMLElement;
    const zoomed = (window.visualViewport?.scale ?? 1) > 1.01;
    if (e.touches.length > 1 || zoomed || closing() || target.closest('[data-lb-menu]')) return;
    if (bar.contains(target)) zone = 'bar';
    else if (stage.contains(target)) zone = 'stage';
    else return;
    const t = e.changedTouches[0];
    finger = t.identifier;
    fromX = t.clientX;
    fromY = t.clientY;
    fromT = e.timeStamp;
  }, { passive: true });

  // Not passive: the first move decides between scrolling (the browser's) and dragging (ours).
  panel.addEventListener('touchmove', (e) => {
    const t = [...e.changedTouches].find((c) => c.identifier === finger);
    if (!t) return;
    let dx = t.clientX - fromX, dy = t.clientY - fromY;
    if (!axis) {
      if (Math.hypot(dx, dy) < SLOP) return;
      const sideways = Math.abs(dx) > Math.abs(dy);
      if (sideways && zone === 'stage') {
        axis = 'x';
        base = catchX();
      } else if (!sideways && e.cancelable && sheet.matches && (zone === 'bar' || (dy > 0 && stage.scrollTop <= 0))) {
        axis = 'y';
        base = offsetOf(panel, 'y');
        clearTimeout(pullTimer);
        dialog.classList.remove('is-pulled');
        dialog.classList.add('is-dragging');
      } else {
        finger = -1;
        return;
      }
      // Start from here, so crossing the slop doesn't show as a jump.
      fromX = t.clientX;
      fromY = t.clientY;
      dx = dy = last = speed = 0;
      lastT = e.timeStamp;
    }
    if (e.cancelable) e.preventDefault();
    const d = axis === 'x' ? dx : dy;
    // Smoothed, so a wobble as the finger lifts isn't taken for turning back.
    if (e.timeStamp > lastT) speed = speed * 0.7 + (0.3 * (d - last)) / (e.timeStamp - lastT);
    last = d;
    lastT = e.timeStamp;
    if (axis === 'x') moveX(base + d);
    else moveY(base + d);
  }, { passive: false });

  const end = (e: TouchEvent) => {
    if (![...e.changedTouches].some((c) => c.identifier === finger)) return;
    finger = -1;
    if (!axis) return;
    const was = axis;
    axis = '';
    const toward = Math.sign(at);
    const flicked = last * toward >= MIN_FLICK && (last * toward) / (e.timeStamp - fromT) > FLICK;
    const turnedBack = speed * toward < -FLICK;
    const commit = (limit: number) => e.type === 'touchend' && !turnedBack && (Math.abs(at) >= limit || flicked);
    if (was === 'x') settleX(side && commit(SWIPE) ? side : 0);
    else if (at > 0 && commit(PULL)) dismiss();
    else settleY();
  };
  panel.addEventListener('touchend', end);
  panel.addEventListener('touchcancel', end);

  return {
    /** Lets go of the sheet as it closes. With reduced motion it fades where it is. */
    release: () => release({ keepPlace: reduce.matches }),
    /** Back to rest, once the viewer is closed. */
    reset() {
      clearX();
      clearTimeout(pullTimer);
      dialog.classList.remove('is-pulled');
      release();
      finger = -1;
      axis = '';
    },
  };
}
