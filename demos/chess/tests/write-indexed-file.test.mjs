// The last stage of the builder: record files in, a file that the engine's reader accepts out.
// Needs a built engine checkout: FOLIWAKE_ENGINE=<checkout> npm test. Without it these tests are skipped.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

import { loadIndexedFilePackage, openFileSource } from '../pipeline/engine.mjs';
import { writeIndexedFile } from '../pipeline/write_indexed_file.mjs';

const skip = process.env.FOLIWAKE_ENGINE ? false : 'FOLIWAKE_ENGINE is not set';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const DECLARATIONS = {
  public: { acknowledge: 'every row of the test is public' },
  prepared: 'these bytes are prepared public data',
};
const META = { key: [{ name: 'position', type: 'hash64' }], payload: 'bytes', tag: 'test-records/1' };

let folder;
beforeEach(() => (folder = mkdtempSync(path.join(tmpdir(), 'indexed-file-test-'))));
afterEach(() => rmSync(folder, { recursive: true, force: true }));

/** `count` framed records whose keys start with the byte `prefix`; payloads of 200 hard to compress bytes. */
function recordFile(prefix, count) {
  const payloadBytes = 200;
  const length = [payloadBytes % 128 + 128, 1];
  const records = Array.from({ length: count }, (_, i) => {
    const key = [prefix, 0, 0, 0, 0, i >> 16, (i >> 8) & 255, i & 255];
    const payload = Array.from({ length: payloadBytes }, (_, j) => (i * 7919 + j * j * 31 + prefix) % 251);
    return Uint8Array.from([...key, ...length, ...payload]);
  });
  return Buffer.concat(records);
}

/** Writes the record files and their manifest; `change` may spoil the manifest or a file. */
function manifestOf(counts, change = () => {}) {
  const parts = counts.map((records, prefix) => {
    const bytes = recordFile(prefix, records);
    writeFileSync(path.join(folder, `records-${prefix}.bin`), bytes);
    return { file: `records-${prefix}.bin`, records, bytes: bytes.length, sha256: sha256(bytes) };
  });
  const manifest = { declarations: DECLARATIONS, meta: META, blockSize: 4096, parts };
  change(manifest);
  const file = path.join(folder, 'manifest.json');
  writeFileSync(file, JSON.stringify(manifest));
  return file;
}

async function readAll(file) {
  const { openIndexedFile } = await loadIndexedFilePackage();
  const source = await openFileSource(file);
  const records = [];
  for await (const { key, payload } of (await openIndexedFile(source)).scan()) {
    records.push(Buffer.concat([key, Uint8Array.of(200, 1), payload]));
  }
  await source.close();
  return Buffer.concat(records);
}

test('the records of all parts come back, over an empty part too', { skip, timeout: 60_000 }, async () => {
  const out = path.join(folder, 'out.fwix');
  const report = await writeIndexedFile(manifestOf([30, 0, 45]), out);
  assert.equal(report.records, 75);
  assert.equal(report.index_levels, 1);
  assert.deepEqual(await readAll(out), Buffer.concat([recordFile(0, 30), recordFile(2, 45)]));
});

test('a block may span two parts: the split into parts does not change the file', { skip }, async () => {
  const whole = recordFile(0, 100);
  const { sha256: one } = await writeIndexedFile(manifestOf([100]), path.join(folder, 'one.fwix'));
  const cut = 37 * (whole.length / 100);
  const manifest = manifestOf([100], (m) => {
    m.parts = [['a.bin', whole.subarray(0, cut)], ['b.bin', whole.subarray(cut)]].map(([file, bytes]) => {
      writeFileSync(path.join(folder, file), bytes);
      return { file, records: bytes.length / (whole.length / 100), bytes: bytes.length, sha256: sha256(bytes) };
    });
  });
  const { sha256: two } = await writeIndexedFile(manifest, path.join(folder, 'two.fwix'));
  assert.equal(one, two);
});

const spoiled = {
  'a record file shorter than the manifest says': (m) => (m.parts[0].bytes += 1),
  'fewer records than the manifest says': (m) => (m.parts[0].records += 1),
  'parts out of key order': (m) => m.parts.reverse(),
  'a changed byte in a payload, same length': (m) => {
    const file = path.join(folder, m.parts[1].file);
    const bytes = readFileSync(file);
    bytes[50] ^= 1;
    writeFileSync(file, bytes);
  },
  'no statement that the rows are public': (m) => (m.declarations = { ...DECLARATIONS, public: undefined }),
  'no statement that the bytes were prepared': (m) => (m.declarations = { ...DECLARATIONS, prepared: undefined }),
};

for (const [why, change] of Object.entries(spoiled)) {
  test(`refused, and nothing is left behind: ${why}`, { skip }, async () => {
    const manifest = manifestOf([20, 20], change);
    await assert.rejects(writeIndexedFile(manifest, path.join(folder, 'out.fwix')));
    assert.deepEqual(readdirSync(folder).filter((name) => name.endsWith('.tmp') || name === 'out.fwix'), []);
  });
}
