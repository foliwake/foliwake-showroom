// The last stage of pipeline/build_openings.py: sorted records in, one verified indexed file out.
//
//   FOLIWAKE_ENGINE=<built engine checkout> node pipeline/write_indexed_file.mjs <manifest.json> <out.fwix>
//   FOLIWAKE_ENGINE=<built engine checkout> node pipeline/write_indexed_file.mjs --check <block size>
//
// The manifest names the record files in key order, each with its records, bytes and SHA-256.
// The engine's own writer packs, compresses and indexes them, so the bytes follow the format's contract.
// The engine's own verifier then checks the whole file, and only a valid file gets its final name.
// The verifier cannot look inside a record: that is why the digests are checked before packing.
//
// Generic: nothing here knows about chess. Memory: one record file, one block and one index page at a time.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, readFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { loadIndexedFilePackage, openFileSource } from './engine.mjs';

const COPY_CHUNK_BYTES = 1 << 20;
const KEY_BYTES = 8;
const PREPARED = 'these bytes are prepared public data';

/** Builds `outPath` from the record files of `manifestPath`; returns the counts, sizes and timings. */
export async function writeIndexedFile(manifestPath, outPath) {
  const engine = await loadIndexedFilePackage();
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  checkDeclarations(manifest.declarations);
  const work = path.dirname(manifestPath);
  // The whole file is made next to its final place, so the last step is one rename on the same disk.
  const scratch = { data: path.join(work, 'data.tmp'), leaves: path.join(work, 'leaves.tmp'), file: `${outPath}.tmp` };
  const clock = startClock();
  try {
    const written = await writeSections(engine, manifest, work, scratch);
    clock.lap('pack');
    const sha256 = await assemble(written, scratch);
    clock.lap('assemble');
    await verify(engine, scratch.file, totalRecords(manifest));
    clock.lap('verify');
    await rename(scratch.file, outPath);
    return report(outPath, written, sha256, clock.seconds);
  } finally {
    for (const file of Object.values(scratch)) await rm(file, { force: true });
  }
}

/**
 * A published file can be read whole by anyone. The engine's `index build` asks the caller to state that the rows
 * are public and that opaque bytes were prepared for it. Its writer library does not ask yet, so this does.
 */
function checkDeclarations(declarations) {
  const acknowledge = declarations?.public?.acknowledge;
  if (typeof acknowledge !== 'string' || !/^every row of .+ is public$/.test(acknowledge)) {
    throw new Error('the manifest must state: public.acknowledge "every row of <source> is public"');
  }
  if (declarations.prepared !== PREPARED) throw new Error(`the manifest must state: prepared "${PREPARED}"`);
}

/** Data blocks and leaf pages go to their own files: the head in front of them is known only at the end. */
async function writeSections(engine, manifest, recordFolder, scratch) {
  const data = await openSection(scratch.data);
  const leaves = await openSection(scratch.leaves);
  try {
    const writer = new engine.IndexedFileWriter({
      meta: manifest.meta,
      blockSize: manifest.blockSize,
      onData: data.append,
      onLeaf: leaves.append,
    });
    for (const part of manifest.parts) await addRecords(writer, recordFolder, part);
    const { head, header } = await writer.finish();
    return { head, header, largestBlock: data.largest(), largestLeaf: header.levels === 2 ? leaves.largest() : 0 };
  } finally {
    await data.close();
    await leaves.close();
  }
}

async function openSection(file) {
  const handle = await open(file, 'w');
  let largest = 0;
  return {
    append: async (member) => {
      largest = Math.max(largest, member.length);
      await handle.writeFile(member);
    },
    largest: () => largest,
    close: () => handle.close(),
  };
}

/** Adds the records of one file, after its size and digest were found as the builder wrote them. */
async function addRecords(writer, folder, part) {
  const bytes = await readFile(path.join(folder, part.file));
  if (bytes.length !== part.bytes) throw new Error(`${part.file}: ${bytes.length} bytes, expected ${part.bytes}`);
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== part.sha256) throw new Error(`${part.file}: changed since it was written (SHA-256 differs)`);
  let count = 0;
  for (const { key, payload } of framedRecords(bytes, part.file)) {
    await writer.add(key, payload);
    count += 1;
  }
  if (count !== part.records) throw new Error(`${part.file}: ${count} records, expected ${part.records}`);
}

/** Records framed as inside a block: key (8 bytes), payload length (varint), payload. Views, not copies. */
function* framedRecords(bytes, name) {
  let at = 0;
  while (at < bytes.length) {
    const [length, start] = readLength(bytes, at + KEY_BYTES);
    const end = start + length;
    if (!(end <= bytes.length)) throw new Error(`${name}: ends inside a record`);
    yield { key: bytes.subarray(at, at + KEY_BYTES), payload: bytes.subarray(start, end) };
    at = end;
  }
}

/** [value, next position] of an unsigned LEB128 length; a truncated one gives NaN, which the caller refuses. */
function readLength(bytes, at) {
  let value = 0;
  let scale = 1;
  for (;;) {
    const byte = bytes[at];
    at += 1;
    value += (byte & 0x7f) * scale;
    if (!(byte >= 0x80)) return [byte === undefined ? NaN : value, at];
    scale *= 128;
  }
}

/** Head, leaf pages (two levels only), data blocks. Returns the SHA-256 of the file. */
async function assemble({ head, header }, scratch) {
  const hash = createHash('sha256');
  const out = await open(scratch.file, 'w');
  const append = async (chunk) => {
    hash.update(chunk);
    await out.writeFile(chunk);
  };
  try {
    await append(head);
    if (header.levels === 2) await copyFile(scratch.leaves, append);
    await copyFile(scratch.data, append);
    await out.sync();
  } finally {
    await out.close();
  }
  return hash.digest('hex');
}

async function copyFile(file, append) {
  for await (const chunk of createReadStream(file, { highWaterMark: COPY_CHUNK_BYTES })) await append(chunk);
}

async function verify(engine, file, expectedRecords) {
  const source = await openFileSource(file);
  try {
    const { records } = await engine.verifyIndexedFile(source);
    if (records !== expectedRecords) throw new Error(`the file holds ${records} records, not ${expectedRecords}`);
  } finally {
    await source.close();
  }
}

function totalRecords(manifest) {
  return manifest.parts.reduce((sum, part) => sum + part.records, 0);
}

function startClock() {
  const seconds = {};
  let last = performance.now();
  const lap = (name) => {
    const now = performance.now();
    seconds[name] = Math.round(now - last) / 1000;
    last = now;
  };
  return { seconds, lap };
}

function report(outPath, { header, largestBlock, largestLeaf }, sha256, seconds) {
  return {
    path: outPath,
    file_bytes: header.fileSize,
    sha256,
    records: header.recordCount,
    blocks: header.blockCount,
    block_size: header.blockSize,
    largest_block_bytes: largestBlock,
    index_levels: header.levels,
    root_bytes: header.rootBytes,
    leaf_pages: header.leafCount,
    leaf_bytes: header.leafBytes,
    largest_leaf_bytes: largestLeaf,
    seconds,
    max_rss_mib: Math.round(process.resourceUsage().maxRSS / 1024),
  };
}

/** Fails early when the engine cannot be loaded or refuses the block size. */
async function checkSetup(blockSize) {
  const engine = await loadIndexedFilePackage();
  const meta = { key: [{ name: 'key', type: 'hash64' }], payload: 'bytes', tag: 'check/1' };
  new engine.IndexedFileWriter({ meta, blockSize, onData: () => {}, onLeaf: () => {} });
}

async function main([first, second]) {
  if (!second) throw new Error('usage: node pipeline/write_indexed_file.mjs <manifest.json> <out.fwix>');
  if (first === '--check') await checkSetup(Number(second));
  else console.log(JSON.stringify(await writeIndexedFile(first, second), null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
