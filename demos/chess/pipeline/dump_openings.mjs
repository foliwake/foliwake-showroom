// Prints every record of a indexed file of chess openings as text, one line per position and move:
//
//   FOLIWAKE_ENGINE=<built engine checkout> node pipeline/dump_openings.mjs <file.fwix>
//   <16 hex digits of the key> <uci> <white> <draws> <black> <rated> <rating sum>
//
// Read through the engine's reader and the browser's record decoder. Two dumps can be compared with `diff`.
import { once } from 'node:events';

import { decodePosition, FORMAT_TAG } from '../components/chess-explorer/opening-record.js';
import { loadIndexedFilePackage, openFileSource } from './engine.mjs';

const TEXT_CHUNK = 1 << 16;

function linesOf({ key, payload }) {
  const position = Buffer.from(key).toString('hex');
  const line = (m) => `${position} ${m.uci} ${m.white} ${m.draws} ${m.black} ${m.rated} ${m.ratingSum}\n`;
  return decodePosition(payload).map(line).join('');
}

async function print(text) {
  if (!process.stdout.write(text)) await once(process.stdout, 'drain');
}

async function main(file) {
  if (!file) throw new Error('usage: node pipeline/dump_openings.mjs <file.fwix>');
  const { openIndexedFile } = await loadIndexedFilePackage();
  const source = await openFileSource(file);
  const opened = await openIndexedFile(source, { accept: [FORMAT_TAG] });
  let text = '';
  for await (const record of opened.scan()) {
    text += linesOf(record);
    if (text.length < TEXT_CHUNK) continue;
    await print(text);
    text = '';
  }
  await print(text);
  await source.close();
}

await main(process.argv[2]);
