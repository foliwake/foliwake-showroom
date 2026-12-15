// Looking closer: buttons, two fingers on a touch screen, and moving the enlarged map with the mouse or the arrow keys.
// The wheel and one finger keep scrolling the page.

const STEP = 1.6; // one press of a button
const ARROWS = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
const ARROW_STEP = 80; // pixels

function createButton(sign, label, onPress) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = sign;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.addEventListener('click', onPress);
  return button;
}

const middleOf = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distanceOf = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);

/** Two fingers, or the mouse on an enlarged map. `pointers` holds where each finger was last seen. */
function watchHands(drawing, onChange) {
  const pointers = new Map();
  const { element } = drawing;

  function down(event) {
    if (event.pointerType === 'mouse' && (event.button !== 0 || !drawing.isEnlarged())) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (event.pointerType === 'mouse') element.setPointerCapture(event.pointerId);
  }

  function move(event) {
    if (!pointers.has(event.pointerId)) return;
    const isMouse = event.pointerType === 'mouse';
    const before = [...pointers.values()];
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = [...pointers.values()];
    if (isMouse) drawing.moveBy(after[0].x - before[0].x, after[0].y - before[0].y);
    if (isMouse || after.length !== 2) return;
    const [from, to] = [middleOf(before), middleOf(after)];
    drawing.enlarge(distanceOf(after) / distanceOf(before), to, { still: true });
    drawing.moveBy(to.x - from.x, to.y - from.y);
    onChange();
  }

  const up = (event) => pointers.delete(event.pointerId);
  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', up);
}

export function createZoom(drawing, labels) {
  const element = document.createElement('div');
  element.className = 'australia-zoom';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', labels.group);
  const whole = createButton('↺', labels.whole, () => press(drawing.showWhole));
  element.append(
    createButton('+', labels.closer, () => press(() => drawing.enlarge(STEP))),
    createButton('−', labels.farther, () => press(() => drawing.enlarge(1 / STEP))),
    whole,
  );

  function show() {
    const isEnlarged = drawing.isEnlarged();
    whole.disabled = !isEnlarged;
    document.documentElement.toggleAttribute('data-map-enlarged', isEnlarged);
  }

  function press(change) {
    change();
    show();
  }

  element.addEventListener('keydown', (event) => {
    if (!ARROWS[event.key] || !drawing.isEnlarged()) return;
    event.preventDefault();
    const [x, y] = ARROWS[event.key];
    drawing.moveBy(x * ARROW_STEP, y * ARROW_STEP);
  });
  watchHands(drawing, show);
  show();
  return { element, show };
}
