// Moves the page with the voice, so that the sentence being read is always in sight. The reader's hand comes first:
// when the page moves and it was not this script, the page is left alone until the voice reaches the reader's place.

const MOVED = 2; // pixels: a browser may round the position it is given
const NEAR = 40; // pixels between the voice and the page, at which they go together again
const EASE = 0.1; // the part of the way that is left, covered in each frame
const REST_MS = 900; // how long the page must stand still before the reader counts as arrived

/**
 * `target()` is the position of the page for the sentence being read; `isNextChapter()` tells that it lies in another
 * chapter than the one shown. `onFrame()` is called in every frame while the voice plays, `onArrive()` when the reader
 * has moved the page and it stands still again.
 */
export function createFollower({ isPlaying, target, isNextChapter, onFrame, onArrive, reducedMotion }) {
  let isTogether = false;
  let position = null;
  let movedAt = 0;
  let nextFrame = 0;

  function noticeReader(now) {
    if (position === null || Math.abs(scrollY - position) <= MOVED) return;
    isTogether = false;
    movedAt = now;
  }

  function checkArrival(now) {
    if (movedAt === 0 || now - movedAt < REST_MS) return;
    movedAt = 0;
    onArrive();
  }

  function move() {
    const way = target() - scrollY;
    if (!isTogether && movedAt === 0 && Math.abs(way) < NEAR) isTogether = true;
    if (!isTogether || Math.abs(way) < 1) return;
    const isJump = reducedMotion || isNextChapter(); // chapters change in place: there is nothing to glide past
    const step = isJump ? way : Math.sign(way) * Math.max(Math.abs(way * EASE), 1);
    scrollTo({ top: scrollY + step, behavior: 'instant' });
  }

  function frame(now) {
    if (!isPlaying()) {
      isTogether = false;
      return;
    }
    noticeReader(now);
    checkArrival(now);
    move();
    position = scrollY;
    onFrame();
    nextFrame = requestAnimationFrame(frame);
  }

  return {
    isTogether: () => isTogether && isPlaying(),

    /** Called when the reader presses play: page and voice go together from here. */
    start() {
      isTogether = true;
      position = null;
      movedAt = 0;
      cancelAnimationFrame(nextFrame);
      nextFrame = requestAnimationFrame(frame);
    },
  };
}
