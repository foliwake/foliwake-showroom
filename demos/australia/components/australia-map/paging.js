// Space and Page Down go to the next thing to see: the rest of a long chapter, its next year, or the next chapter.
// Shift with Space and Page Up go back. The browser's own step, almost a window, would jump over whole chapters.

const KEEPS_ITS_KEYS = 'a, button, input, select, textarea, summary, [role="button"], [contenteditable]';
const NEAR = 60; // pixels: two stations closer than this are one

function directionOf(event) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return 0;
  if (event.key === ' ') return event.shiftKey ? -1 : 1;
  return { PageDown: 1, PageUp: -1 }[event.key] ?? 0;
}

/** The next position in this direction; undefined at the ends, where the browser does what it always does. */
export function nextStation(stations, direction, position) {
  const sorted = stations.toSorted((a, b) => a - b).filter((station, index, all) => {
    return index === 0 || station - all[index - 1] >= NEAR;
  });
  if (direction > 0) return sorted.find((station) => station > position + 2);
  return sorted.findLast((station) => station < position - 2);
}

/** `stationsNow()` gives the positions of the page at which to stop. */
export function watchPaging(stationsNow, signal) {
  document.addEventListener('keydown', (event) => {
    const direction = directionOf(event);
    if (direction === 0 || event.target.closest?.(KEEPS_ITS_KEYS)) return;
    const station = nextStation(stationsNow(), direction, scrollY);
    if (station === undefined) return;
    event.preventDefault();
    scrollTo({ top: station, behavior: 'instant' }); // the chapters change in place, so there is nothing to glide past
  }, { signal });
}
