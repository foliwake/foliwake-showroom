// One chapter at a time. The text of a chapter is a card that keeps its place beside the map while the page scrolls:
// the section around it is taller than the card, and that difference is the way the reader scrolls until the next
// chapter takes the place. Only one card is shown, so there are never two halves and never an empty screen. A card
// that is taller than its place moves up as one scrolls, like any text, and stops at its last line.
// The sizes come from templates/australia/australia.css: --place, --space and --step.

/** How far down the card one has read at `progress` (0 to 1) of its way: from the first line to the last. */
export function lineAt(progress, { height, space, way }) {
  const hidden = Math.max(height - space, 0);
  return Math.min(progress * way, hidden) + progress * Math.min(height, space);
}

/** The other way round: the progress at which one reads this line. */
export function progressAt(line, { height, space, way }) {
  const hidden = Math.max(height - space, 0);
  const shown = Math.min(height, space);
  const whileMoving = line / (way + shown);
  return whileMoving * way <= hidden ? whileMoving : (line - hidden) / shown;
}

function wrap(section) {
  const card = document.createElement('div');
  card.className = 'australia-card';
  card.append(...section.childNodes);
  section.append(card);
  return { section, card };
}

/** The place of the cards in the window, in pixels: `scroll-margin-top` is --place, `scroll-margin-bottom` --space. */
function readPlace(section) {
  const style = getComputedStyle(section);
  return { top: parseFloat(style.scrollMarginTop), space: parseFloat(style.scrollMarginBottom) };
}

/** `steps` are the numbers of years that each section shows: a chapter with more of them is a longer way. */
export function createCards(sections, steps) {
  const cards = sections.map(wrap);
  let shown = null;

  function measure() {
    const { top, space } = readPlace(sections[0]);
    cards.forEach(({ section, card }, index) => {
      section.style.setProperty('--steps', steps[index]);
      section.style.setProperty('--card', `${card.offsetHeight}px`);
      section.toggleAttribute('data-long', card.offsetHeight > space);
    });
    for (const item of cards) {
      const height = item.card.offsetHeight;
      const start = item.section.getBoundingClientRect().top + scrollY - top;
      Object.assign(item, { height, space, start, way: item.section.offsetHeight - space });
    }
  }

  function show(item) {
    if (item === shown) return;
    shown?.card.removeAttribute('data-shown');
    item.card.setAttribute('data-shown', '');
    shown = item;
  }

  return {
    cards,
    measure,

    /** The card for this position of the page, and the line in it that is being read. Shows the card. */
    current() {
      const index = Math.max(cards.findLastIndex(({ start }) => start <= scrollY + 1), 0);
      const item = cards[index];
      const progress = Math.min(Math.max((scrollY - item.start) / item.way, 0), 1);
      show(item);
      item.card.toggleAttribute('data-more', progress * item.way < item.height - item.space - 1);
      return { index, line: lineAt(progress, item) };
    },

    /** The position of the page at which this line of a card is being read. */
    positionOf(index, line) {
      const item = cards[index];
      return Math.max(item.start + progressAt(line, item) * item.way, 0);
    },
  };
}
