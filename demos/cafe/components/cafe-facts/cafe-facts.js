// cafe-facts: a fact whose value is opening hours ("**Today** Mon–Fri 7:00–18:00, …") becomes the status of now.
// Without JavaScript the hours stay as written.
import { defineBlock } from '@foliwake/block-kit';
import { readWeek } from '../cafe-hours/hours.js';
import { keepStatus } from '../cafe-hours/status.js';

/** The text of a fact after its name in bold. */
function valueOf(item) {
  const name = item.querySelector('strong');
  return name ? item.textContent.slice(name.textContent.length).trim() : '';
}

/** Puts a status line in place of the value, and keeps the written hours as its tooltip. */
function statusInPlace(item, week, ctx) {
  const name = item.querySelector('strong');
  const line = document.createElement('span');
  line.className = 'cafe-status';
  line.title = valueOf(item);
  item.replaceChildren(name, ' ', line);
  return keepStatus(line, week, ctx);
}

export default defineBlock('cafe-facts', (fields, ctx) => {
  const items = [...ctx.field('facts').children];
  const withHours = items.map((item) => ({ item, week: readWeek([valueOf(item)]) })).filter(({ week }) => week);
  const stops = withHours.map(({ item, week }) => statusInPlace(item, week, ctx));
  return () => stops.forEach((stop) => stop());
});
