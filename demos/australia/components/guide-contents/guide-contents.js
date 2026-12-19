// guide-contents: takes the list of sections below it, folds it on a narrow window, and marks the section that is being
// read. It is on every guide, so it also gives the code of the guide its colours. Without JavaScript the title and the
// list are there, open and without the mark.
import { defineBlock } from '@foliwake/block-kit';

import { enhanceCode } from './code-blocks.js';

const WIDE = '(min-width: 75rem)'; // the same as in guide-contents.css
const READING_LINE = 0.3; // a section is being read when its title is above this part of the window

/** The links with the headings they lead to, in the order of the page. */
function sectionsOf(list) {
  return [...list.querySelectorAll('a')]
    .map((link) => ({ link, heading: document.getElementById(link.hash.slice(1)) }))
    .filter(({ heading }) => heading);
}

function markCurrent(sections) {
  const line = innerHeight * READING_LINE;
  const isAtEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const read = sections.filter(({ heading }) => heading.getBoundingClientRect().top <= line);
  const current = isAtEnd ? sections.at(-1) : read.at(-1);
  for (const section of sections) {
    if (section === current) section.link.setAttribute('aria-current', 'true');
    else section.link.removeAttribute('aria-current');
  }
}

function fold(title, list, ctx) {
  const summary = document.createElement('summary');
  summary.textContent = title.textContent;
  const details = document.createElement('details');
  title.replaceWith(details);
  details.append(summary, list);
  const wide = matchMedia(WIDE);
  const adapt = () => { details.open = wide.matches; };
  ctx.on(wide, 'change', adapt);
  adapt();
}

/** Marks the current section at most once a frame, and not after the block is gone. */
function markerOf(sections, signal) {
  let isWaiting = false;
  return () => {
    if (isWaiting) return;
    isWaiting = true;
    requestAnimationFrame(() => {
      isWaiting = false;
      if (!signal.aborted) markCurrent(sections);
    });
  };
}

export default defineBlock('guide-contents', (fields, ctx) => {
  enhanceCode(ctx.root.closest('main'));
  const title = ctx.field('title');
  const list = ctx.root.nextElementSibling;
  if (!list?.matches('ul')) return;
  ctx.root.setAttribute('role', 'navigation');
  ctx.root.setAttribute('aria-label', title.textContent);
  fold(title, list, ctx);

  // The block follows the whole page, so its listeners are on the window: ctx.signal removes them with the block.
  const update = markerOf(sectionsOf(list), ctx.signal);
  addEventListener('scroll', update, { passive: true, signal: ctx.signal });
  ctx.on(window, 'resize', update);
  update();
});
