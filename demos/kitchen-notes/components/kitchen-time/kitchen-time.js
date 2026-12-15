// kitchen-time: draws the two times of a recipe as one bar above the written facts.
import { defineBlock, html } from '@foliwake/block-kit';
import { readMinutes } from './minutes.js';

export default defineBlock('kitchen-time', ({ facts }, ctx) => {
  const { handsOn, waiting } = readMinutes(facts.join(', '));
  const bar = document.createElement('div');
  bar.className = 'kitchen-time-bar';
  bar.setAttribute('aria-hidden', 'true');
  ctx.root.prepend(bar);
  ctx.render(() => html`<i style="flex-grow: ${handsOn}"></i><i style="flex-grow: ${waiting}"></i>`, { into: bar });
});
