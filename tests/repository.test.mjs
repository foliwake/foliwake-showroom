// What the engine cannot know about the showroom: that the demos stay apart and the configuration agrees.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const MAX_COLUMNS = 120;
const FROM_CREATE_FOLIWAKE = 'scripts/components.js'; // the block loader, kept as `foliwake create` wrote it
const CODE_FOLDERS = ['components', 'scripts', 'styles', 'templates', 'tests', 'tools'];
const MEDIA_LINK = /^\[[^\]]*\]\(asset:([a-z0-9/_-]+)\)$/gm; // a paragraph of its own
const VOICE_STARTS = /^voice-starts: .*\n/gm;
const PAGE_ID = /^id: (.+)$/m;
const SHOWROOM_GUIDE = 'showroom-how-this-is-made.md'; // written by tools/guide.mjs
const IMPORT = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

const urlOf = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(urlOf(path), 'utf8');
const readJson = (path) => JSON.parse(read(path));
const demos = readdirSync(urlOf('demos/'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

/** The word that starts the names of a demo's blocks: the name of its one template. */
const codeName = (demo) => readdirSync(urlOf(`demos/${demo}/templates/`))[0];
/** A demo that shows larger data here than in its own folder has a first page for this, `showroom.md`. */
const firstPageOf = (demo) => (existsSync(urlOf(`demos/${demo}/content/showroom.md`)) ? 'showroom.md' : 'index.md');
const frameOf = (demo) => ({ header: `/frame/${demo}`, footer: `/${demo}/footer` });

function codeFiles() {
  return CODE_FOLDERS.flatMap((folder) => readdirSync(urlOf(`${folder}/`), { recursive: true })
    .map((file) => `${folder}/${file}`))
    .filter((file) => /\.(css|js|mjs)$/.test(file) && file !== FROM_CREATE_FOLIWAKE);
}

/** A block may import the kit, its own files and the blocks with the same first word: `kitchen-…`. */
function isAllowedImport(file, specifier) {
  if (specifier === '@foliwake/block-kit') return true;
  const owner = file.split('/')[1].split('-')[0];
  const target = new URL(specifier, `file:///${file}`).pathname;
  return target.startsWith(`/components/${owner}-`);
}

test('a block imports nothing from another demo', () => {
  for (const file of codeFiles().filter((name) => name.startsWith('components/') && name.endsWith('.js'))) {
    for (const [, specifier] of read(file).matchAll(IMPORT)) {
      assert.ok(isAllowedImport(file, specifier), `${file} imports ${specifier}`);
    }
  }
});

// Models and collections need no code name: `npm run copies` refuses two demos that give one name different files.
test("every block and template of a demo carries the demo's code name", () => {
  for (const demo of demos) {
    const name = codeName(demo);
    const allowed = [`components/${name}-`, `templates/${name}/`, 'components/guide-contents/'];
    for (const folder of ['components', 'templates']) {
      for (const file of readdirSync(urlOf(`demos/${demo}/${folder}/`))) {
        assert.ok(allowed.some((start) => `${folder}/${file}/`.startsWith(start)), `${demo}: ${folder}/${file}/`);
      }
    }
  }
});

test("every demo's links between its pages are its collection with the demo's code name", () => {
  for (const demo of demos) {
    const name = codeName(demo);
    const { model, from } = readJson(`demos/${demo}/collections/${name}.json`);
    assert.equal(from.path, `data/${name}.json`, demo);
    assert.ok(readJson(`demos/${demo}/models/${model}.json`).fields.some((field) => field.type === 'url'), demo);
  }
});

test('every demo has a source that gives its pages their place in the showroom', () => {
  const { sources } = readJson('foliwake.config.json').sites[0];
  assert.deepEqual(sources.map(({ id }) => id).sort(), ['home', ...demos].sort());
  for (const demo of demos) {
    const source = sources.find(({ id }) => id === demo);
    assert.deepEqual(source.owns, [`/${demo}`]);
    assert.equal(source.settings.root, `./demos/${demo}/content`);
    const rule = source.mappings.find(({ path }) => path === `/${demo}`);
    assert.deepEqual(rule, { match: firstPageOf(demo), path: `/${demo}`, metadata: frameOf(demo) });
  }
});

test('the showroom allows every kind of data file that a demo needs', () => {
  const { files } = readJson('foliwake.config.json').sites[0];
  for (const demo of demos) {
    const needed = readJson(`demos/${demo}/foliwake.config.json`).sites[0].files;
    if (!needed) continue;
    assert.ok(files, `${demo} has data files: the showroom needs "files"`);
    for (const kind of needed.allow ?? []) assert.ok(files.allow?.includes(kind), `${demo} needs "${kind}"`);
  }
});

/** A page without what a first page for the showroom may have of its own: the id, files of Media, times of a voice. */
function commonText(page) {
  return read(page).replace(PAGE_ID, '').replace(VOICE_STARTS, '').replace(MEDIA_LINK, '').replace(/\n{3,}/g, '\n\n');
}

test('a first page for the showroom differs from the one of the demo in its id and its files of Media only', () => {
  for (const demo of demos.filter((name) => firstPageOf(name) === 'showroom.md')) {
    const [showroom, own] = ['showroom.md', 'index.md'].map((page) => commonText(`demos/${demo}/content/${page}`));
    assert.equal(showroom, own, demo);
  }
});

test('every page of a demo has an id of its own, the ignored ones too', () => {
  for (const demo of demos) {
    const folder = `demos/${demo}/content/`;
    const pages = readdirSync(urlOf(folder)).filter((file) => file.endsWith('.md'));
    const ids = pages.map((page) => PAGE_ID.exec(read(folder + page))?.[1]);
    assert.equal(new Set(ids).size, pages.length, `${demo}: a sync refuses a source in which two pages share an id`);
  }
});

const mediaLinksIn = (page) => [...read(page).matchAll(MEDIA_LINK)].map((match) => match[1]);
/** The files of Media that the pages of a demo link: in the demo's own folder, and in the showroom. */
const MEDIA_FILES = {
  'demos/chess/content/index.md': ['chess/openings-2013-01'],
  'demos/chess/content/showroom.md': ['chess/openings-2017-01'],
  'demos/chess/content/how-this-is-made.md': ['chess/openings-2013-01'],
  'demos/chess/content/showroom-how-this-is-made.md': ['chess/openings-2017-01'],
  'demos/australia/content/index.md': [],
  'demos/australia/content/showroom.md': ['before-1788', 'new-south-wales', 'van-diemens-land', 'swan-river',
    'south-australia', 'victoria', 'queensland', 'northern-territory', 'federation', 'territories']
    .map((chapter) => `australia/voice/${chapter}`),
};

test('the pages of the demos link exactly their files of Media', () => {
  for (const [page, names] of Object.entries(MEDIA_FILES)) assert.deepEqual(mediaLinksIn(page), names, page);
  assert.ok(!read('demos/australia/content/index.md').includes('voice-starts:'), 'a copy gets a page without a voice');
});

const RECORDS = 'demos/australia/voice/records/';

/** A recording that nobody has measured has no times, neither in its record nor on the page. */
function assertTimesOfRecords({ page, records }) {
  const sections = page.split('\n---\n');
  for (const [chapter, { starts }] of records) {
    const section = sections.find((text) => text.includes(`\nid: ${chapter}\n`));
    assert.equal(/^voice-starts: (.*)$/m.exec(section)?.[1], starts?.join(', '), chapter);
  }
}

test('the times of the voice on the page are those of the records', () => {
  const records = readdirSync(urlOf(RECORDS)).map((file) => [file.replace('.json', ''), readJson(RECORDS + file)]);
  assertTimesOfRecords({ page: read('demos/australia/content/showroom.md'), records });
});

test('a replaced recording without measurement passes, and times on one side only do not', () => {
  const measured = '\nid: victoria\nvoice-starts: 0, 3.5\n';
  const page = `${measured}\n---\n\nid: queensland\nstyle: chapter\n`;
  const records = [['victoria', { starts: [0, 3.5] }], ['queensland', {}]];
  assertTimesOfRecords({ page, records });
  const pageOnly = page.replace('style: chapter', 'voice-starts: 0, 6');
  assert.throws(() => assertTimesOfRecords({ page: pageOnly, records }));
  const recordOnly = [records[0], ['queensland', { starts: [0, 6] }]];
  assert.throws(() => assertTimesOfRecords({ page, records: recordOnly }));
});

test('the showroom ignores the page of the demo that its own first page replaces', () => {
  const { sources } = readJson('foliwake.config.json').sites[0];
  for (const demo of demos.filter((name) => firstPageOf(name) === 'showroom.md')) {
    const rule = sources.find(({ id }) => id === demo).mappings.find(({ match }) => match === 'index.md');
    assert.equal(rule?.ignore, true, `${demo}: a rule for index.md with "ignore": true`);
  }
});

test('the files of Media that the showroom links are named after their demo, and PUBLISH.md lists them', () => {
  const guide = read('PUBLISH.md');
  for (const demo of demos) {
    for (const name of mediaLinksIn(`demos/${demo}/content/${firstPageOf(demo)}`)) {
      assert.ok(name.startsWith(`${demo}/`), `${demo} links ${name}`);
      assert.ok(guide.includes(`\`${name}\``), `PUBLISH.md does not name ${name}`);
    }
  }
});

test('the showroom allows the size of every indexed file that PUBLISH.md lists', () => {
  const { limits } = readJson('foliwake.config.json').sites[0].files;
  const sizes = [...read('PUBLISH.md').matchAll(/^\| `[^`]+` \| `[^`]+\.fwix` \| ([\d,]+) \|/gm)];
  assert.ok(sizes.length > 0);
  for (const [row, size] of sizes) assert.ok(Number(size.replaceAll(',', '')) <= limits.indexed.maxBytes, row);
});

test('no recording, no indexed file and no pointer is in Git: large files are in Media', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: urlOf('.'), encoding: 'utf8' }).split('\0');
  assert.ok(tracked.includes('demos/chess/content/index.md'));
  assert.deepEqual(tracked.filter((file) => /\.(mp3|fwix|ptr)$/.test(file)), []);
});

test('PUBLISH.md names every picture of the home page, which must be in Media before the first sync', () => {
  const pictures = [...read('content/index.md').matchAll(/^!\[[^\]]*\]\(asset:([a-z0-9/-]+)\)$/gm)];
  assert.ok(pictures.length > 0);
  for (const [, name] of pictures) assert.ok(read('PUBLISH.md').includes(`\`${name}\``), name);
});

test('PUBLISH.md sends a picture and the file of games before the first sync, from where the build writes it', () => {
  const beforeSync = read('PUBLISH.md').split('\n## 7. ')[0];
  assert.ok(beforeSync.includes('foliwake asset add chess.png --as screenshots/chess '));
  const [name] = mediaLinksIn('demos/chess/content/showroom.md');
  const file = `demos/chess/content/data/${name.split('/').at(-1)}.fwix`;
  assert.ok(beforeSync.includes(`foliwake asset add ${file} --as ${name} `));
  assert.ok(beforeSync.includes('\ncd demos/chess\n'));
});

test('no demo contains the Foliwake wordmark, which is a trademark and not free to copy', () => {
  const wordmark = readFileSync(urlOf('content/images/foliwake-logo.png'));
  const files = readdirSync(urlOf('demos/'), { recursive: true }).filter((file) => file.endsWith('.png'));
  for (const file of files) assert.ok(!readFileSync(urlOf(`demos/${file}`)).equals(wordmark), file);
});

/**
 * A rule of a demo that the command takes: `match` and `path`, or an ignore rule for one Markdown file that a copy
 * does not get (its template.json leaves it out). The copy does not get that rule either.
 */
function assertTakenRule(demo, rule, { root, leaveOut }) {
  if (!('ignore' in rule)) {
    assert.deepEqual(Object.keys(rule), ['match', 'path'], `${demo}: the command takes no other key in a rule`);
    return;
  }
  assert.deepEqual(Object.keys(rule), ['match', 'ignore'], `${demo}: an ignore rule has only "match" and "ignore"`);
  assert.equal(rule.ignore, true, `${demo}: "ignore" can only be true`);
  assert.match(rule.match, /^[\w.-]+(\/[\w.-]+)*\.md$/, `${demo}: an ignore rule names one Markdown file`);
  const file = `${root.replace(/^\.\//, '')}/${rule.match}`;
  assert.ok(leaveOut.includes(file), `${demo}: it ignores ${file}, so template.json must leave it out`);
}

test('`foliwake create --template` can take every demo', () => {
  for (const demo of demos) {
    const { leaveOut = [], note = '', ...unknown } = readJson(`demos/${demo}/template.json`);
    assert.deepEqual(unknown, {}, `${demo}: unknown keys in template.json`);
    for (const path of leaveOut) assert.ok(existsSync(urlOf(`demos/${demo}/${path}`)), `${demo} has no ${path}`);
    assert.ok(note.length <= 300 && !/\p{Cc}/u.test(note), `${demo}: the note is one line of at most 300 characters`);
    const { settings, mappings } = readJson(`demos/${demo}/foliwake.config.json`).sites[0].sources[0];
    for (const rule of mappings) assertTakenRule(demo, rule, { root: settings.root, leaveOut });
    assert.ok(mappings.some((rule) => 'path' in rule), `${demo}: at least one rule gives a "path"`);
  }
});

test('the showroom has its own page "How this is made" where the demo writes one for it', () => {
  const { sources } = readJson('foliwake.config.json').sites[0];
  for (const demo of demos.filter((name) => existsSync(urlOf(`demos/${name}/content/${SHOWROOM_GUIDE}`)))) {
    const { mappings } = sources.find(({ id }) => id === demo);
    const rule = mappings.find(({ match }) => match === SHOWROOM_GUIDE);
    assert.deepEqual(rule, { match: SHOWROOM_GUIDE, path: `/${demo}/how-this-is-made`, metadata: frameOf(demo) });
    assert.equal(mappings.find(({ match }) => match === 'how-this-is-made.md')?.ignore, true, demo);
    assert.ok(readJson(`demos/${demo}/template.json`).leaveOut.includes(`content/${SHOWROOM_GUIDE}`), demo);
  }
});

test('a copy of a demo does not get the first page of the showroom', () => {
  for (const demo of demos.filter((name) => firstPageOf(name) === 'showroom.md')) {
    const { leaveOut } = readJson(`demos/${demo}/template.json`);
    assert.ok(leaveOut.includes('content/showroom.md'), demo);
  }
});

test('the home page lists every demo, with its guide', () => {
  const home = read('content/index.md');
  const listed = [...home.matchAll(/^\[Open [^\]]+\]\(demo:([a-z0-9-]+)\)$/gm)].map((match) => match[1]);
  const links = Object.fromEntries(readJson('content/data/demo.json').map(({ id, ...row }) => [id, row]));
  /** A demo in a repository of its own, such as the café, is only linked, at an address of its own. */
  const elsewhere = Object.keys(links).filter((name) => !name.endsWith('-guide') && /^https:/.test(links[name].href));
  assert.deepEqual(listed.sort(), [...demos, ...elsewhere].sort());
  for (const demo of demos) {
    assert.equal(links[demo]?.href, `/${demo}`);
    assert.equal(links[`${demo}-guide`]?.href, `/${demo}/how-this-is-made`);
  }
  for (const demo of elsewhere) {
    assert.equal(links[`${demo}-guide`]?.href, new URL('how-this-is-made', links[demo].href).href);
  }
  for (const demo of listed) assert.ok(home.includes(`(demo:${demo}-guide)`), `${demo}: no link to its guide`);
});

test(`code lines have at most ${MAX_COLUMNS} columns`, () => {
  for (const file of codeFiles()) {
    read(file).split('\n').forEach((line, index) => {
      assert.ok(line.length <= MAX_COLUMNS, `${file}:${index + 1} has ${line.length} columns`);
    });
  }
});
