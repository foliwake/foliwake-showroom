// Writes the guide's page from HOW-IT-IS-MADE.md. Run it in the folder of a demo: npm run guide
//
// The page is the same text. It gets two things that a reader of the file on GitHub already has from GitHub: a name
// for each section, so that a link can lead to it, and the list of the sections (components/guide-contents). A section
// whose title changed keeps its old name when the source says so: `## 7. The new title <!-- #old-name -->`.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SOURCE = 'HOW-IT-IS-MADE.md';
const PAGE = 'content/how-this-is-made.md';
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

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(PAGE, guidePage(readFileSync(SOURCE, 'utf8')));
}
