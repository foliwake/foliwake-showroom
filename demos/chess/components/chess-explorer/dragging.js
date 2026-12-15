// Moving a piece by dragging it with a mouse or a pen. A finger taps two squares, so that it can still scroll.
const STARTS_AFTER = 4; // pixels

/** `canMove(square)` says whether a piece may start; `drop(from, to)` is called when it was let go over a square. */
export function enableDragging(board, { signal, canMove, drop }) {
  board.addEventListener('pointerdown', (event) => {
    const square = event.target.closest('[data-square]');
    if (event.pointerType === 'touch' || event.button !== 0 || !square) return;
    if (canMove(square.dataset.square)) followPointer(event, square, drop);
  }, { signal });
}

function followPointer(start, square, drop) {
  const piece = square.querySelector('svg');
  const listening = new AbortController();
  let moved = false;

  const follow = ({ clientX, clientY }) => {
    const [x, y] = [clientX - start.clientX, clientY - start.clientY];
    moved ||= Math.hypot(x, y) > STARTS_AFTER;
    if (moved) piece.style.translate = `${x}px ${y}px`;
    square.toggleAttribute('data-dragging', moved);
  };
  const stop = () => {
    listening.abort();
    piece.style.translate = '';
    square.removeAttribute('data-dragging');
  };
  const finish = ({ clientX, clientY }) => {
    stop();
    const target = document.elementFromPoint(clientX, clientY)?.closest('[data-square]');
    if (moved && target && target !== square) drop(square.dataset.square, target.dataset.square);
  };

  start.preventDefault(); // no text selection while dragging
  square.focus({ preventScroll: true });
  window.addEventListener('pointermove', follow, { signal: listening.signal });
  window.addEventListener('pointerup', finish, { signal: listening.signal });
  window.addEventListener('pointercancel', stop, { signal: listening.signal });
}
