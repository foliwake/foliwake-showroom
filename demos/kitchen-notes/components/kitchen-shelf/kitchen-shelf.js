// kitchen-shelf: puts every recipe on one time scale and marks those that fit the time the reader has.
// Without JavaScript the list stays as written: a picture, a link and the minutes.
import { defineBlock, html } from '@foliwake/block-kit';
import { readMinutes } from '../kitchen-time/minutes.js';

const SCALE = 75; // minutes from the left end of the bars to the right end
const STEP = 5;
const START = 45;
const TICKS = [15, 30, 45, 60];

const percent = (minutes) => `${(minutes / SCALE) * 100}%`;

function addBar(item, { handsOn, waiting }) {
  const bar = document.createElement('span');
  bar.className = 'kitchen-bar';
  bar.setAttribute('aria-hidden', 'true');
  bar.style.setProperty('--hands-on', percent(handsOn));
  bar.style.setProperty('--waiting', percent(waiting));
  item.append(bar);
}

function controlView(ctx, limit, fitting, count) {
  const time = `${limit.value} ${ctx.t('minutes')}`;
  return html`
    <label for=${ctx.id('time')}>${ctx.t('question')} <strong>${time}</strong></label>
    <span class="kitchen-scale">
      <input id=${ctx.id('time')} type="range" min="0" max=${SCALE} step=${STEP} .value=${String(limit.value)}
        aria-valuetext=${time} @input=${(event) => { limit.value = Number(event.target.value); }}>
      <span class="kitchen-ticks" aria-hidden="true">
        ${TICKS.map((tick) => html`<i style="left: ${percent(tick)}">${tick}</i>`)}
      </span>
    </span>
    <output for=${ctx.id('time')}>${fitting} ${ctx.t('of')} ${count} ${ctx.t('fits')}</output>`;
}

export default defineBlock('kitchen-shelf', (fields, ctx) => {
  const items = [...ctx.field('recipes').children];
  const times = items.map((item) => readMinutes(item.textContent));
  const limit = ctx.state(START);
  const fits = (time) => time.total <= limit.value;
  const control = document.createElement('div');
  control.className = 'kitchen-control';
  ctx.root.prepend(control);

  items.forEach((item, index) => addBar(item, times[index]));
  ctx.effect(() => {
    ctx.root.style.setProperty('--limit', percent(limit.value));
    items.forEach((item, index) => ctx.attrs(item, { 'data-fits': String(fits(times[index])) }));
  });
  ctx.render(() => controlView(ctx, limit, times.filter(fits).length, items.length), { into: control });
});
