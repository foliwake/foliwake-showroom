// The pictures. On a wide screen the picture of a chapter lies on the map, in the piece of sea that the author chose,
// with a thin line to the place it shows. On a narrow one it stays at the end of the text. It never leaves its place in
// the page, so a screen reader meets it once, after the text of its chapter. Pressing it opens it large.

const MARGIN = 16; // pixels to the edge of the window
const FRAME = 12; // of paper, both sides together
const LARGEST = 260;
const SMALLEST = 130; // a smaller one is no longer a picture: it stays in the text

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

/** Shows the picture large. The browser does the rest: Esc closes the dialog, and the focus goes back to the button. */
function openLarge(image, credit, closeLabel) {
  const close = createElement('button', 'australia-close', closeLabel);
  close.autofocus = true;
  const large = image.cloneNode();
  large.sizes = '90vw';
  const dialog = createElement('dialog', 'australia-dialog', large, credit.cloneNode(true), close);
  dialog.setAttribute('aria-label', credit.textContent);
  dialog.addEventListener('click', (event) => event.target.closest('a, img, p') || dialog.close());
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

/** Turns the picture of a section and the line about it into a figure with a button; undefined without a picture. */
export function readPicture(section, closeLabel) {
  const image = section.querySelector(':scope > p > img');
  if (!image) return undefined;
  image.style.setProperty('--ratio', image.getAttribute('width') / image.getAttribute('height')); // before it is loaded
  const paragraph = image.parentElement;
  const credit = paragraph.nextElementSibling;
  const button = createElement('button', 'australia-open', image);
  const figure = createElement('figure', 'australia-picture', button);
  paragraph.replaceWith(figure);
  figure.append(credit);
  button.addEventListener('click', () => openLarge(image, credit, closeLabel));
  return { figure };
}

/** Puts the picture into `area`, a box in pixels, as large as it fits. Returns whether there was room. */
export function placePicture({ figure }, area) {
  figure.removeAttribute('data-on-map');
  const width = Math.min(area.right, innerWidth - MARGIN) - area.left;
  const height = area.bottom - Math.max(area.top, MARGIN);
  figure.setAttribute('data-on-map', '');
  figure.style.left = `${area.left}px`;
  figure.style.top = `${Math.max(area.top, MARGIN)}px`;
  const widest = Math.min(width - FRAME, LARGEST);
  for (let size = widest; size >= SMALLEST; size -= 8) {
    figure.style.setProperty('--width', `${size}px`); // the line below it needs more height when it gets narrower
    if (figure.offsetHeight <= height) return true;
  }
  figure.removeAttribute('data-on-map');
  return false;
}
