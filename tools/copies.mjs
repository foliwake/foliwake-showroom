// Keeps the copies in this repository equal to their one source.
//   node tools/copies.mjs           write the copies
//   node tools/copies.mjs --check   change nothing; fail when a copy differs
//
// Why there are copies: the engine takes a site's code from components/, templates/ and references/ at the root of a
// repository and follows no symbolic links. So the blocks of a demo, written in demos/<demo>/, are copied to the root.
// In the other direction each demo gets the shared files, so that its folder is a complete site when it is taken out.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CODE_FOLDERS = ['components', 'templates', 'references'];
const OWN_CODE = /^(components\/(showroom|guide)-|templates\/home\/|references\/demo\.json$)/;
const SHARED = [
  '.gitignore', 'LICENSE', 'access.yaml', 'jsconfig.json',
  'scripts/components.js', 'styles/styles.css', 'tools/crawl.mjs', 'tools/guide.mjs',
  ...['css', 'example.md', 'js', 'json'].map((ending) => `components/guide-contents/guide-contents.${ending}`),
  'components/guide-contents/code-blocks.js', 'components/guide-contents/code-tokens.js',
];

const inRoot = (file) => path.join(ROOT, file);
/** A demo that the home page links at an address of its own is a site at "/" there too: its links stay as they are. */
const homeLinks = JSON.parse(readFileSync(inRoot('references/demo.json'), 'utf8')).sets['*'];
const isOwnSite = (demo) => homeLinks[demo]?.href.startsWith('https://') ?? false;
const demos = readdirSync(inRoot('demos'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

function filesIn(folder) {
  return readdirSync(inRoot(folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => path.relative(ROOT, path.join(entry.parentPath, entry.name)));
}

/** A demo's link table points at "/…"; in the showroom the same pages live below "/<demo>". */
function mountLinks(table, demo) {
  return table.toString().replace(/"href": "\/([^"]*)"/g, (_, page) => `"href": "/${demo}${page && `/${page}`}"`);
}

function codeCopies(demo) {
  const toRoot = (source) => path.relative(`demos/${demo}`, source);
  const own = CODE_FOLDERS.flatMap((folder) => filesIn(`demos/${demo}/${folder}`))
    .filter((source) => !SHARED.includes(toRoot(source)));
  return own.map((source) => {
    const target = toRoot(source);
    const bytes = readFileSync(inRoot(source));
    const mounted = target.startsWith('references/') && !isOwnSite(demo);
    return { source, target, bytes: mounted ? Buffer.from(mountLinks(bytes, demo)) : bytes };
  });
}

function sharedCopies(demo) {
  return SHARED.map((source) => ({ source, target: `demos/${demo}/${source}`, bytes: readFileSync(inRoot(source)) }));
}

function readIfPresent(file) {
  try {
    return readFileSync(inRoot(file));
  } catch {
    return null;
  }
}

const copies = demos.flatMap((demo) => [...codeCopies(demo), ...sharedCopies(demo)]);
const targets = new Set(copies.map(({ target }) => target));
const changed = copies.filter(({ target, bytes }) => !readIfPresent(target)?.equals(bytes));
const leftOver = CODE_FOLDERS.flatMap(filesIn).filter((file) => !OWN_CODE.test(file) && !targets.has(file));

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

if (process.argv.includes('--check')) report();
else write();
