// cafe-hours: adds the line "Open now · until 18:00" under the title, read from the hours the author wrote.
// Without JavaScript the hours stay as written.
import { defineBlock } from '@foliwake/block-kit';
import { readWeek } from './hours.js';
import { keepStatus } from './status.js';

/** "Saturday: 8:00 – 16:00" → the day and the time as two cells of the table of hours. */
function splitDay(item) {
  const [, day, time] = /^(.+?):\s+(.+)$/.exec(item.textContent.trim()) ?? [];
  if (!day) return;
  const cells = [day, time].map((text) => Object.assign(document.createElement('span'), { textContent: text }));
  item.replaceChildren(...cells);
}

export default defineBlock('cafe-hours', ({ hours }, ctx) => {
  const week = readWeek(hours);
  if (!week) return undefined;
  for (const item of ctx.field('hours').children) splitDay(item);
  const line = document.createElement('p');
  line.className = 'cafe-status';
  ctx.field('title').after(line);
  return keepStatus(line, week, ctx);
});
