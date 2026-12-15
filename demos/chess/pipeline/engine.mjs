// The engine's reference implementation of the indexed file (@foliwake/indexed-file), and files on disk for it.
// The package is not on npm yet, so it is loaded from a built checkout of the engine named by FOLIWAKE_ENGINE.
import { open } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PACKAGE_ENTRY = 'packages/indexed-file/dist/index.js';
const EXPECTED_PROFILE = 'fwix-writer/1';

/** The module @foliwake/indexed-file. Another writer profile would give other bytes, so it is refused. */
export async function loadIndexedFilePackage(engine = process.env.FOLIWAKE_ENGINE) {
  if (!engine) throw new Error('set FOLIWAKE_ENGINE to a built checkout of the Foliwake engine (HOW-IT-IS-MADE.md)');
  const module = await import(pathToFileURL(path.resolve(engine, PACKAGE_ENTRY)).href);
  if (module.WRITER_PROFILE !== EXPECTED_PROFILE) {
    throw new Error(`the engine writes ${module.WRITER_PROFILE}, this builder expects ${EXPECTED_PROFILE}`);
  }
  return module;
}

/** A range source over a file on disk, as the reader and the verifier of the package want it. */
export async function openFileSource(file) {
  const handle = await open(file, 'r');
  const { size } = await handle.stat();
  return { size, read: (offset, length) => readRange(handle, offset, length), close: () => handle.close() };
}

/** The bytes [offset, offset + length), fewer only at the end of the file. */
async function readRange(handle, offset, length) {
  const bytes = new Uint8Array(length);
  let done = 0;
  while (done < length) {
    const { bytesRead } = await handle.read(bytes, done, length - done, offset + done);
    if (bytesRead === 0) break;
    done += bytesRead;
  }
  return bytes.subarray(0, done);
}
