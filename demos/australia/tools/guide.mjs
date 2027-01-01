// Writes the page "How this is made". Run it in the folder of a demo: npm run guide
//
// A demo with a PAGE.md has a short page of its own, and its guide stays on GitHub. `{{data}}` in it stands for the
// link to the data file, which is taken from the first page of the demo. So where the showroom has a first page with
// larger data, `showroom.md`, it also gets a page "How this is made" that links the same larger data.
//
// Without a PAGE.md, the page is the text of HOW-IT-IS-MADE.md. It gets two things that a reader of the
// file on GitHub already has from GitHub: a name for each section, so that a link can lead to it, and the list of the
// sections (components/guide-contents). A section whose title changed keeps its old name when the source says so:
// `## 7. The new title <!-- #old-name -->`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const GUIDE = 'HOW-IT-IS-MADE.md';
const SHORT = 'PAGE.md';
const PAGE = 'content/how-this-is-made.md';
const SHOWROOM_PAGE = 'content/showroom-how-this-is-made.md';
const DATA_LINK = /^\[[^\]]+\]\(asset:[^)]+\)$|^\[[^\]]+\]\([^)]+\.fwix\)$/m; // a paragraph of its own
const SECTION = /^## (.+?)(?: <!-- #([a-z0-9-]+) -->)?$/;

/** "13. Limits" → "limits": without the number, so that a link stays right when a section is added. */
export function nameOf(title) {
  const words = title.toLowerCase().replace(/^\d+\.\s*/, '');
  return words.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** The lines, each with the title and the name of the section it begins. A line of code is never a title. */
function readLines(text) {
  let isCode = false;
  return text.split('\n').map((line) => {
    if (/^\s*```/.test(line)) isCode = !isCode;
    const [, title, name = title && nameOf(title)] = (!isCode && SECTION.exec(line)) || [];
    return { line, title, name };
  });
}

const contentsOf = (sections) => [
  '---', '', ':::section-metadata', '', 'style: contents', '', ':::', '',
  ':::guide-contents', '', 'Contents', '', ':::', '',
  ...sections.map(({ title, name }) => `- [${title}](#${name})`),
  '', '---', '',
];

export function guidePage(text) {
  const lines = readLines(text);
  const first = lines.findIndex(({ title }) => title);
  const page = lines.map(({ line, title, name }) => (title ? `## ${title} {#${name}}` : line));
  page.splice(first, 0, ...contentsOf(lines.filter(({ title }) => title)));
  return page.join('\n');
}

function shortPage(text, firstPage) {
  const link = DATA_LINK.exec(firstPage)?.[0];
  if (!link) throw new Error('The first page has no link to a data file in a paragraph of its own');
  return text.replace('{{data}}', () => link);
}

/** Two pages of one source need two ids. The page of the showroom keeps the id of PAGE.md. */
const withOwnId = (text) => text.replace(/^id: (.+)$/m, 'id: $1-own');

/** The pages to write, { file, text }. `read(file)` gives the text of a file of the demo, null when it has none. */
export function guidePages(read) {
  const short = read(SHORT);
  if (short === null) return [{ file: PAGE, text: guidePage(read(GUIDE)) }];
  const showroom = read('content/showroom.md');
  const pages = [{ file: PAGE, text: withOwnId(shortPage(short, read('content/index.md'))) }];
  if (showroom !== null) pages.push({ file: SHOWROOM_PAGE, text: shortPage(short, showroom) });
  return pages;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);
  for (const { file, text } of guidePages(read)) writeFileSync(file, text);
}
