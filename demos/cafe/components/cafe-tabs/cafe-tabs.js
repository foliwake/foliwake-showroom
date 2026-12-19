// cafe-tabs: the first of several cafe-tabs blocks in a row puts a row of tabs above them, and shows one at a time.
// Each block is one panel; its title names its tab. Without JavaScript all panels are shown, one under the other.
// The arrow keys, Home and End move between the tabs (the ARIA "tabs" pattern, with automatic activation).
import { defineBlock } from '@foliwake/block-kit';

const SELECTOR = '[data-component="cafe-tabs"]';
const KEYS = { ArrowRight: 1, ArrowLeft: -1 };

/** The blocks of the same set: this one and the cafe-tabs blocks directly before and after it. */
function setOf(root) {
  const panels = [root];
  for (let node = root.previousElementSibling; node?.matches(SELECTOR); node = node.previousElementSibling) {
    panels.unshift(node);
  }
  for (let node = root.nextElementSibling; node?.matches(SELECTOR); node = node.nextElementSibling) panels.push(node);
  return panels;
}

function tabFor(panel, ctx, index) {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.textContent = panel.querySelector('[data-field="title"]').textContent;
  ctx.attrs(tab, { role: 'tab', id: ctx.id(`tab-${index}`), 'aria-controls': ctx.id(`panel-${index}`) });
  ctx.attrs(panel, { role: 'tabpanel', id: ctx.id(`panel-${index}`), 'aria-labelledby': ctx.id(`tab-${index}`) });
  return tab;
}

function select(tabs, panels, chosen) {
  tabs.forEach((tab, index) => {
    const on = index === chosen;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    panels[index].hidden = !on;
  });
}

/** Which tab a key leads to from `current`, or -1 for any other key. */
function targetOf(key, current, count) {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return KEYS[key] ? (current + KEYS[key] + count) % count : -1;
}

/** "**Espresso** *2.80* Double shot." → the line after the name and the price gets a row of its own. */
function wrapAbout(item) {
  const rest = [...item.childNodes].filter((node) => !node.matches?.('strong, em'));
  const about = document.createElement('span');
  about.className = 'cafe-about';
  about.append(...rest);
  about.normalize();
  about.textContent = about.textContent.trim();
  if (about.textContent) item.append(about);
}

export default defineBlock('cafe-tabs', (fields, ctx) => {
  for (const item of ctx.field('items').children) wrapAbout(item);
  const panels = setOf(ctx.root);
  if (panels[0] !== ctx.root) return undefined;
  const tabs = panels.map((panel, index) => tabFor(panel, ctx, index));
  const list = document.createElement('div');
  ctx.attrs(list, { role: 'tablist', 'aria-label': ctx.t('tabs'), class: 'cafe-tablist' });
  list.append(...tabs);
  ctx.root.before(list);
  ctx.on(list, 'click', '[role="tab"]', (event, tab) => select(tabs, panels, tabs.indexOf(tab)));
  ctx.on(list, 'keydown', (event) => {
    const next = targetOf(event.key, tabs.indexOf(document.activeElement), tabs.length);
    if (next < 0) return;
    event.preventDefault();
    select(tabs, panels, next);
    tabs[next].focus();
  });
  select(tabs, panels, 0);
  return () => list.remove();
});
