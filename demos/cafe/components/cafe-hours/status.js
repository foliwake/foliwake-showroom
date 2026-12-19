// Keeps one element saying whether the café is open now, in the reader's time. Used by cafe-hours and cafe-facts.
import { statusAt, statusText } from './hours.js';

const MINUTE = 60_000;

/** Writes the status into `element` now and every minute, until the block ends. */
export function keepStatus(element, week, ctx) {
  const update = () => {
    const status = statusAt(week, new Date());
    element.textContent = statusText(status, (key) => ctx.t(key), document.documentElement.lang || 'en');
    element.dataset.open = String(status.open);
  };
  update();
  const timer = setInterval(update, MINUTE);
  return () => clearInterval(timer);
}
