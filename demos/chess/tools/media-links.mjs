// The links to files of the media catalog that `foliwake dev` could not look up, for the link checker (crawl.mjs).
//
// `[Listen](asset:voice/intro)` is then `<a href="#">Listen</a>`, and dev has one warning for the page, which names its
// Markdown file. So the links that may lead nowhere are known: those of that file, on the page made from it.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const WARNING = /class="where">([^<]+?):\d+:\d+<\/code> <strong>warning<\/strong> <code>CONTENT_ASSET_UNCHECKED</g;
const COMBINED = /(?:^|\/)combined-[^/]+\/content\/([^/]+)\/(.+)$/; // dev puts the folders of several sources together
const FENCED = /^ {0,3}(`{3,}|~{3,})[^]*?^ {0,3}\1[`~]*[ \t]*$/gm;
const INDENTED = /(?<=\n[ \t]*\n)(?:(?: {4}|\t).*\n?)+/g;
const INLINE = /`[^`\n]*`/g;
const LINK = /(?<!!)\[([^\]]*)\]\(asset:[^)\s]+\)/g; // with a "!" in front it is a picture, which has no link
const OWN_PATH = /^---\n(?:.*\n)*?path: *["']?([^\s"']+)["']?\n(?:.*\n)*?---\n/;

function readSources() {
  if (!existsSync('foliwake.config.json')) return [];
  return JSON.parse(readFileSync('foliwake.config.json', 'utf8')).sites[0].sources;
}

/** The source and the file in it that a warning names. */
function placeOf(where, sources) {
  const [, id, rest] = COMBINED.exec(where) ?? [];
  if (id) return { source: sources.find((source) => source.id === id), file: rest };
  const source = sources.find(({ settings }) => where.startsWith(`${path.posix.normalize(settings.root)}/`));
  return { source, file: source && path.posix.relative(source.settings.root, where) };
}

/** The address that the first matching rule gives to a file; undefined without one, or when the rule ignores it. */
function addressByRules(file, rules) {
  for (const { match, path: address } of rules) {
    const [before, after] = match.split('{page}');
    if (after === undefined && file === match) return address;
    if (after === undefined || !file.startsWith(before) || !file.endsWith(after)) continue;
    const page = file.slice(before.length, file.length - after.length);
    if (!page.includes('/')) return address?.replace('{page}', page);
  }
  return undefined;
}

/** Without rules, a page says its address itself, or it is the name of the file. */
function addressOf(file, text, { mappings }) {
  if (mappings) return addressByRules(file, mappings);
  return OWN_PATH.exec(text)?.[1] ?? `/${file.replace(/(?:^|\/)index\.md$|\.md$/, '')}`;
}

const withoutCode = (text) => [FENCED, INDENTED, INLINE].reduce((rest, code) => rest.replace(code, ''), text);

/** Address of a page → the words of its links that dev could not look up, from the diagnostics of dev. */
export function unresolvedLinks(diagnostics) {
  const sources = readSources();
  const pages = new Map();
  for (const [, where] of diagnostics.matchAll(WARNING)) {
    const { source, file } = placeOf(where, sources);
    if (!source) continue;
    const text = readFileSync(path.join(source.settings.root, file), 'utf8');
    const words = [...withoutCode(text).matchAll(LINK)].map((match) => match[1]);
    pages.set(addressOf(file, text, source), words);
  }
  return pages;
}
