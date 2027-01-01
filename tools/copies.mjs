// Keeps the copies in this repository equal to their one source.
//   node tools/copies.mjs           write the copies
//   node tools/copies.mjs --check   change nothing; fail when a copy differs
//
// Why there are copies: the engine takes a site's code from components/, templates/, models/ and collections/ at the
// root of a repository and follows no symbolic links. So the code of a demo, written in demos/<demo>/, is copied to the
// root. In the other direction each demo gets the shared files, so that its folder is a complete site when taken out.
//
// A collection names a source of its site. In the showroom a demo's pages come from the source of the demo's name, so
// a copied collection names that source. A table with addresses of pages cannot be read from there: in the showroom
// the pages live below "/<demo>". Such a table is copied into the showroom's own content/data/, with the addresses
// moved, and its collection reads the copy from the source home.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CODE_FOLDERS = ['components', 'templates', 'models', 'collections'];
const OWN_CODE = /^(components\/(showroom|guide)-|templates\/home\/|collections\/demo\.json$)/;
const TABLES = 'content/data';
const OWN_TABLES = ['content/data/demo.json'];
const HOME = 'home'; // the source of content/ in foliwake.config.json
const SHARED = [
  '.gitignore', 'LICENSE', 'access.yaml', 'jsconfig.json',
  'scripts/components.js', 'styles/styles.css',
  'tools/crawl.mjs', 'tools/media-links.mjs',
];
/** For the demos whose page "How this is made" is written from HOW-IT-IS-MADE.md. */
const GUIDE = [
  'tools/guide.mjs',
  ...['css', 'example.md', 'js', 'json'].map((ending) => `components/guide-contents/guide-contents.${ending}`),
  'components/guide-contents/code-blocks.js', 'components/guide-contents/code-tokens.js',
];
const WITH_TUTORIAL = ['kitchen-notes']; // that page is a short tutorial, written by hand

const inRoot = (file) => path.join(ROOT, file);
const readJson = (file) => JSON.parse(readFileSync(inRoot(file), 'utf8'));
const rootSources = readJson('foliwake.config.json').sites[0].sources;
const demos = readdirSync(inRoot('demos'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

function filesIn(folder) {
  if (!existsSync(inRoot(folder))) return [];
  return readdirSync(inRoot(folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => path.relative(ROOT, path.join(entry.parentPath, entry.name)));
}

/** A demo's table of pages points at "/…"; in the showroom the same pages live below "/<demo>". */
function mountLinks(table, demo) {
  return table.toString().replace(/"href": "\/([^"]*)"/g, (_, page) => `"href": "/${demo}${page && `/${page}`}"`);
}

/** The source that reads the demo's content/ in the showroom. */
function sourceOf(demo) {
  const source = rootSources.find(({ settings }) => settings.root === `./demos/${demo}/content`);
  if (!source) throw new Error(`foliwake.config.json has no source for demos/${demo}/content`);
  return source.id;
}

/** The collection as the showroom reads it, and the copy of its table when the table has addresses of pages. */
function collectionCopies(demo, source) {
  const ownSource = readJson(`demos/${demo}/foliwake.config.json`).sites[0].sources[0];
  const text = readFileSync(inRoot(source), 'utf8');
  const { from } = JSON.parse(text);
  if (from.source !== ownSource.id) throw new Error(`${source} reads another source than ${ownSource.id}`);
  const tableFile = path.join(`demos/${demo}`, ownSource.settings.root, from.path);
  const table = readFileSync(inRoot(tableFile), 'utf8');
  const mounted = mountLinks(table, demo);
  const copiesTable = mounted !== table;
  const name = path.basename(source);
  const newFrom = copiesTable ? { source: HOME, path: `data/${name}` } : { source: sourceOf(demo), path: from.path };
  const fromText = `"from": { "source": "${newFrom.source}", "path": "${newFrom.path}" }`;
  const bytes = Buffer.from(text.replace(/"from": \{[^}]*\}/, fromText));
  const collection = { source, target: `collections/${name}`, bytes };
  if (!copiesTable) return [collection];
  return [collection, { source: tableFile, target: `${TABLES}/${name}`, bytes: Buffer.from(mounted) }];
}

function codeCopies(demo) {
  const toRoot = (source) => path.relative(`demos/${demo}`, source);
  const own = CODE_FOLDERS.flatMap((folder) => filesIn(`demos/${demo}/${folder}`))
    .filter((source) => ![...SHARED, ...GUIDE].includes(toRoot(source)));
  return own.flatMap((source) => {
    const target = toRoot(source);
    if (/^collections\/[^/]+\.json$/.test(target)) return collectionCopies(demo, source);
    return [{ source, target, bytes: readFileSync(inRoot(source)) }];
  });
}

/** One copy per target. Two demos may share a file, a model for example, only when it is the same. */
function oneEach(copies) {
  const byTarget = new Map();
  const clashes = [];
  for (const copy of copies) {
    const first = byTarget.get(copy.target);
    if (!first) byTarget.set(copy.target, copy);
    else if (!first.bytes.equals(copy.bytes)) clashes.push(`${copy.target}: ${first.source} and ${copy.source} differ`);
  }
  return { copies: [...byTarget.values()], clashes };
}

function sharedCopies(demo) {
  const files = WITH_TUTORIAL.includes(demo) ? SHARED : [...SHARED, ...GUIDE];
  return files.map((source) => ({ source, target: `demos/${demo}/${source}`, bytes: readFileSync(inRoot(source)) }));
}

function readIfPresent(file) {
  try {
    return readFileSync(inRoot(file));
  } catch {
    return null;
  }
}

const { copies, clashes } = oneEach(demos.flatMap((demo) => [...codeCopies(demo), ...sharedCopies(demo)]));
const targets = new Set(copies.map(({ target }) => target));
const changed = copies.filter(({ target, bytes }) => !readIfPresent(target)?.equals(bytes));
const isOwn = (file) => OWN_CODE.test(file) || OWN_TABLES.includes(file);
const leftOver = [...CODE_FOLDERS, TABLES].flatMap(filesIn).filter((file) => !isOwn(file) && !targets.has(file));

function report() {
  for (const { source, target } of changed) console.error(`${target} is not a copy of ${source}`);
  for (const file of leftOver) console.error(`${file} has no source in demos/`);
  if (changed.length + leftOver.length === 0) console.log(`${copies.length} copies match their source`);
  else console.error('Change the source, then run: npm run copies');
  process.exitCode = changed.length + leftOver.length > 0 ? 1 : 0;
}

function write() {
  for (const file of leftOver) rmSync(inRoot(file));
  for (const { target, bytes } of changed) {
    mkdirSync(path.dirname(inRoot(target)), { recursive: true });
    writeFileSync(inRoot(target), bytes);
  }
  console.log(`${copies.length} copies, ${changed.length} written, ${leftOver.length} removed`);
}

if (clashes.length > 0) {
  for (const clash of clashes) console.error(clash);
  console.error('Two demos give one name to different files: rename one of them');
  process.exitCode = 1;
} else if (process.argv.includes('--check')) report();
else write();
