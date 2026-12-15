// showroom-demo: folds the last two lines away, so that several demos fit on the home page without a wall of text.
// Without JavaScript all six lines are shown.
import { defineBlock } from '@foliwake/block-kit';

const FOLDED = 2; // "Data and licence" and "What it does not show"

export default defineBlock('showroom-demo', (fields, ctx) => {
  const lines = ctx.field('lines');
  const rest = document.createElement('ul');
  rest.append(...[...lines.children].slice(-FOLDED));

  const summary = document.createElement('summary');
  summary.textContent = ctx.t('more');
  const details = document.createElement('details');
  details.append(summary, rest);
  lines.after(details);
});
