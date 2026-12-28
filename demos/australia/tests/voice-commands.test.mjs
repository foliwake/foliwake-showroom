// `npm run voice` and its two commands, run in a copy of this folder: which text is recorded, and that no recording is
// ever noted for a text that it does not read.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('../', import.meta.url));
const TIMEOUT_MS = 20_000;
const FILE = 'voice/recordings/queensland.mp3';
const RECORD = 'voice/records/queensland.json';
const STORY = 'content/index.md';
const SHOWROOM = 'content/showroom.md';
const SENTENCE = 'Then two lines moved.';
const CHANGED = 'After that, two borders moved.';

let folder;
const at = (file) => path.join(folder, file);
const read = (file) => readFileSync(at(file), 'utf8');
const changeText = () => writeFileSync(at(STORY), read(STORY).replace(SENTENCE, CHANGED));

function voice(...args) {
  const options = { cwd: folder, encoding: 'utf8', timeout: TIMEOUT_MS };
  const { status, stdout, stderr } = spawnSync(process.execPath, ['voice/voice.mjs', ...args], options);
  return { status, stdout, stderr };
}

/** A folder with one recording that is noted; `hasShowroom`: with the page that only the showroom has. */
function prepare(hasShowroom) {
  for (const part of ['package.json', 'content', 'components', 'voice']) {
    cpSync(path.join(HERE, part), at(part), { recursive: true });
  }
  const own = ['voice/records', 'voice/recordings', SHOWROOM];
  for (const part of own) rmSync(at(part), { recursive: true, force: true });
  if (hasShowroom) writeFileSync(at(SHOWROOM), read(STORY));
  mkdirSync(at('voice/recordings'), { recursive: true });
  writeFileSync(at(FILE), 'the first recording');
  const { status, stdout } = voice('--save');
  assert.equal(status, 0);
  assert.match(stdout, /Send it: foliwake asset add \S+ --as australia\/voice\/queensland\n/);
}

beforeEach(() => { folder = mkdtempSync(path.join(tmpdir(), 'voice-')); });
afterEach(() => rmSync(folder, { recursive: true, force: true }));

for (const [place, hasShowroom] of [['the showroom', true], ['a copy', false]]) {
  const page = hasShowroom ? SHOWROOM : STORY;

  test(`${place}: a changed text is printed at once, and its recording is reported`, () => {
    prepare(hasShowroom);
    assert.doesNotMatch(voice().stdout, /record it again/);
    changeText();
    const { stdout } = voice();
    assert.ok(stdout.includes(CHANGED));
    assert.ok(!stdout.includes(SENTENCE));
    assert.match(stdout, /queensland\.mp3, \d+ characters, record it again: the text changed/);
    assert.equal(stdout.match(/record it again/g).length, 1);
  });

  for (const command of ['--save', '--measure']) {
    for (const hasFile of [true, false]) {
      const where = hasFile ? 'with its file here' : 'with its file on the server only';
      test(`${place}: ${command} refuses a changed text with the old recording, ${where}`, () => {
        prepare(hasShowroom);
        if (!hasFile) rmSync(at(FILE));
        changeText();
        const before = [RECORD, page].map(read);
        const { status, stderr } = voice(command);
        assert.equal(status, 1);
        assert.match(stderr, /queensland: the text changed.*Record it again as voice\/recordings\/queensland\.mp3/);
        assert.deepEqual([RECORD, page].map(read), before);
      });
    }
  }

  test(`${place}: a new recording of the changed text is noted, linked, and sent as a new version`, () => {
    prepare(hasShowroom);
    changeText();
    writeFileSync(at(FILE), 'the second recording');
    const { status, stdout } = voice('--save');
    assert.equal(status, 0);
    assert.match(stdout, /--as australia\/voice\/queensland --update\n/);
    assert.ok(read(page).includes(CHANGED));
    assert.ok(read(page).includes('(asset:australia/voice/queensland)'));
    assert.doesNotMatch(voice().stdout, /record it again/);
  });
}

test('--measure asks for --save first, so that a new file gets its link and its command', () => {
  prepare(false);
  writeFileSync(at(FILE), 'the second recording');
  const before = read(RECORD);
  const { status, stderr } = voice('--measure');
  assert.equal(status, 1);
  assert.match(stderr, /queensland\.mp3 is new\. First run: npm run voice -- --save/);
  assert.equal(read(RECORD), before);
});

test('a recording that was taken out leaves neither link nor record', () => {
  prepare(true);
  for (const file of [FILE, RECORD]) rmSync(at(file));
  assert.equal(voice('--save').status, 0);
  assert.ok(!read(SHOWROOM).includes('asset:australia/voice/'));
  assert.ok(!existsSync(at(RECORD)));
});
