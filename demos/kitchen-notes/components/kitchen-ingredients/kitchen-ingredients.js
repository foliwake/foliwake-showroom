// kitchen-ingredients: splits "name: amount" into two columns and lets the reader change the number of servings
// and the units.
import { defineBlock, html } from '@foliwake/block-kit';
import { isMetric, readLine, scaled } from './amounts.js';

const MOST = 24;

function servingsView(ctx, name, count) {
  const button = (label, sign, next) => html`
    <button type="button" aria-label=${`${label}: ${name}`} ?disabled=${next < 1 || next > MOST}
      @click=${() => { count.value = next; }}>${sign}</button>`;
  return html`
    <span>${name}</span>
    ${button(ctx.t('fewer'), '−', count.value - 1)}
    <output>${count.value}</output>
    ${button(ctx.t('more'), '+', count.value + 1)}`;
}

function unitsView(ctx, inOunces) {
  return html`<button type="button" class="kitchen-units" @click=${() => { inOunces.value = !inOunces.value; }}>
    ${ctx.t(inOunces.value ? 'showGrams' : 'showOunces')}</button>`;
}

export default defineBlock('kitchen-ingredients', ({ makes, items }, ctx) => {
  const written = readLine(makes);
  const count = ctx.state(written.quantity);
  const inOunces = ctx.state(false);
  const servings = ctx.field('makes');
  servings.textContent = '';
  ctx.render(() => servingsView(ctx, written.name, count), { into: servings });

  const lines = items.map(readLine);
  for (const item of ctx.field('items').children) item.textContent = '';
  ctx.list('items', (item, value, index) => html`
    <span>${lines[index].name}</span> <b>${scaled(lines[index], count.value / written.quantity, inOunces.value)}</b>`);
  if (lines.some(isMetric)) ctx.render(() => unitsView(ctx, inOunces));
});
