// Walks through the story in small steps, as a reader scrolls, and checks at every position:
// - one chapter is in sight: whole, or filling its place when it is longer, with its title at the beginning;
// - the year of the map is the year that is marked in this chapter's text;
// - a picture on the map covers no land that has a border, no name, not the year and not a button.
//   node tests/browser/walk.mjs http://127.0.0.1:3000/ [390x844,…]     (needs Chrome; about a minute)
import { startChrome } from './chrome.mjs';

const SIZES = process.argv[3]?.split(',') ?? ['1440x900', '1280x720', '1920x1080', '800x1080', '390x844', '360x640'];
const STEP = 90; // pixels

/** Runs in the page. */
async function waitForMap() {
  const deadline = Date.now() + 15_000;
  while (!document.querySelector('.australia-card[data-shown]')) {
    if (Date.now() > deadline) throw new Error('The map did not appear');
    await new Promise((resolve) => { setTimeout(resolve, 100); });
  }
  await document.fonts.ready;
  await new Promise((resolve) => { setTimeout(resolve, 600); });
  const sources = document.querySelector('[data-section-style="sources"]');
  return sources.getBoundingClientRect().top + scrollY - innerHeight; // where the story ends
}

/** Runs in the page: what is wrong at this position. */
async function inspect(position) {
  scrollTo(0, position);
  const frame = () => new Promise((resolve) => { requestAnimationFrame(resolve); });
  await frame();
  await frame();
  await frame();
  const found = [];
  const near = 3;
  const boxOf = (element) => element.getBoundingClientRect();
  const isSeen = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

  const cards = [...document.querySelectorAll('.australia-card')].filter(isSeen);
  if (cards.length !== 1) return { found: [`${cards.length} chapters in sight`] };
  const [card] = cards;
  const name = card.parentElement.id || 'opening';
  const style = getComputedStyle(card.parentElement);
  const [top, space] = [parseFloat(style.scrollMarginTop), parseFloat(style.scrollMarginBottom)];
  const box = boxOf(card);
  const isWhole = box.top >= top - near && box.bottom <= innerHeight + near;
  const isFilling = box.top <= top + near && box.bottom >= top + space - near;
  const isArriving = scrollY < boxOf(document.querySelector('body > header')).height + near;
  if (!isWhole && !isFilling && !isArriving) found.push(`the text stands from ${box.top} to ${box.bottom}`);

  const year = document.querySelector('.australia-year').textContent;
  const [marked] = CSS.highlights.get('australia-year') ?? [];
  const expected = { opening: 'Today', 'before-1788': 'Before 1788' }[name] ?? String(marked);
  if (year.toLowerCase() !== expected.toLowerCase()) found.push(`the map says ${year}, the text ${expected}`);
  if (marked && !card.contains(marked.startContainer)) found.push('the marked year is in another chapter');

  const picture = card.querySelector('.australia-picture[data-on-map]');
  if (picture) {
    const frame = boxOf(picture);
    const names = '.australia-name[data-shown] .australia-name-text';
    const controls = '.australia-strip, .australia-zoom button:enabled';
    for (const other of [...document.querySelectorAll(`${names}, ${controls}`)].filter(isSeen)) {
      if (overlap(frame, boxOf(other))) found.push(`the picture covers ${other.className} ${other.textContent}`);
    }
    if (frame.right > innerWidth || frame.top < 0) found.push('the picture leaves the window');
    for (const border of document.querySelectorAll('.australia-area[data-shown] .australia-border')) {
      const toMap = border.getScreenCTM().inverse();
      const points = Array.from({ length: 121 }, (_, index) => new DOMPoint(
        frame.left + ((index % 11) / 10) * frame.width,
        frame.top + (Math.floor(index / 11) / 10) * frame.height,
      ));
      if (points.some((point) => border.isPointInFill(point.matrixTransform(toMap)))) {
        found.push(`the picture covers ${border.parentElement.dataset.id}`);
      }
    }
  }
  return { name, year, found };
}

const [url] = process.argv.slice(2);
if (!url) {
  console.error('Usage: node tests/browser/walk.mjs <address of the story>');
  process.exit(2);
}

const chrome = await startChrome();
let problems = 0;
try {
  for (const size of SIZES) {
    const [width, height] = size.split('x').map(Number);
    const { run, close } = await chrome.open(url, { width, height });
    await new Promise((resolve) => { setTimeout(resolve, 1500); });
    const end = await run(waitForMap);
    const path = [];
    for (let position = 0; position < end; position += STEP) {
      const { name, year, found } = await run(inspect, position);
      const stop = `${name} ${year}`;
      if (path.at(-1) !== stop) path.push(stop);
      for (const problem of found) console.error(`${size} at ${position}, ${name}: ${problem}`);
      problems += found.length;
    }
    await close();
    console.log(`${size}: ${Math.ceil(end / STEP)} positions, ${path.length} stops: ${path.join(', ')}`);
  }
} finally {
  await chrome.stop();
}
console.log(`${problems} problems`);
process.exit(problems > 0 ? 1 : 0);
