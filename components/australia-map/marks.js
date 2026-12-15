// Marks in the text: the year at which the map stands, and the sentence that the voice is reading. They are painted by
// the browser (CSS Custom Highlight API) and change nothing in the page: no line moves, a selection stays, and a screen
// reader hears nothing. A browser without this feature shows no marks.

/** The place of a character in an element, across links and other elements inside. */
function pointAt(element, offset) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let left = offset;
  while (walker.nextNode()) {
    const { length } = walker.currentNode;
    if (left <= length) return [walker.currentNode, left];
    left -= length;
  }
  return [element, element.childNodes.length];
}

export function rangeOf(element, start, end) {
  const range = document.createRange();
  range.setStart(...pointAt(element, start));
  range.setEnd(...pointAt(element, end));
  return range;
}

/** `name` is the name in the styles: `::highlight(<name>)`. Without a range the mark goes away. */
export function mark(name, range) {
  if (!globalThis.CSS?.highlights) return;
  if (range) CSS.highlights.set(name, new Highlight(range));
  else CSS.highlights.delete(name);
}
