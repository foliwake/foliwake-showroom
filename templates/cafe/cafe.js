// The script of every page of Halfpenny Coffee: the header, and the "Show blocks" switch for developers.
// The pages work without it.

const SCROLLED = 8; // pixels of scroll after which the header gets its line

/** The header gets a line under it once the page has scrolled. */
function header(bar) {
  const update = () => bar.classList.toggle('cafe-scrolled', window.scrollY > SCROLLED);
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/** The link of the page that is open is marked, for the eye and for screen readers. */
function markCurrent(bar) {
  for (const link of bar.querySelectorAll('li:not(:first-child) a')) {
    if (new URL(link.href).pathname === location.pathname) link.setAttribute('aria-current', 'page');
  }
}

/** The names of the blocks in a section, or "default content" for a section of text only. */
function namesIn(section) {
  const names = [...section.querySelectorAll('[data-component]')].map((block) => block.dataset.component);
  return names.length > 0 ? [...new Set(names)].join(' + ') : 'default content';
}

/** What "Show blocks" names: each section by its block, the header and the footer by the page they come from. */
function nameBlocks() {
  for (const section of document.querySelectorAll('main > [data-section]')) {
    section.dataset.showBlock = namesIn(section);
  }
  document.querySelector('body > header')?.setAttribute('data-show-block', 'header: nav.md');
  document.querySelector('body > footer')?.setAttribute('data-show-block', 'footer: footer.md');
}

function showBlocks(button, on) {
  button.setAttribute('aria-pressed', String(on));
  document.documentElement.classList.toggle('cafe-blocks-shown', on);
  if (on) nameBlocks();
}

/** The switch, at the end of the page. `?blocks` in the address opens the page with the blocks shown. */
function blocksSwitch() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cafe-switch';
  const knob = document.createElement('span');
  knob.className = 'cafe-knob';
  knob.setAttribute('aria-hidden', 'true');
  button.append(knob, 'Show blocks');
  button.addEventListener('click', () => showBlocks(button, button.getAttribute('aria-pressed') !== 'true'));
  document.body.append(button);
  showBlocks(button, new URLSearchParams(location.search).has('blocks'));
}

const bar = document.querySelector('body > header');
if (bar) {
  header(bar);
  markCurrent(bar);
}
blocksSwitch();
