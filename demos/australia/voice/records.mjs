// The record beside a recording, `<chapter>.mp3.source.json`: which text the voice read, and when.
//   sha256  the written chapter, as Foliwake counts it. `foliwake dev` compares it by itself and warns.
//   spoken  the text that was read aloud. It also changes with the rules in spoken.mjs. `npm test` compares it.
//   audio   the recording itself: another file needs new times.
//   starts  when each sentence begins, in seconds, and when the last one ends. The page
//           has the same list in the settings of the chapter.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { LINK, PICTURE } from './chapters.mjs';

const hash = (data) => createHash('sha256').update(data).digest('hex');
export const urlOf = (file) => new URL(`../${file}`, import.meta.url);
const recordUrlOf = ({ file }) => urlOf(`${file}.source.json`);

/** Foliwake's rule: the pieces of text in their order, joined by spaces. A link or emphasis is a piece of its own. */
function writtenText(blocks) {
  return blocks.join(' ')
    .replace(PICTURE, ' ')
    .replace(LINK, ' $1 ')
    .replace(/^## |\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const hasRecording = ({ file }) => existsSync(urlOf(file));

/** The record as it must be for the text and the recording that are here now, without the times. */
export function recordOf({ file, blocks, spoken }) {
  return {
    schema: 'narration-source/1',
    sha256: hash(writtenText(blocks)),
    spoken: hash(spoken),
    audio: hash(readFileSync(urlOf(file))),
  };
}

/** The record that was written with the recording; empty without one. */
export function savedRecordOf(chapter) {
  const record = recordUrlOf(chapter);
  return existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')) : {};
}

/** The saved times, as long as they belong to this text and this recording. */
export function validStartsOf(chapter) {
  const { spoken, audio, starts } = savedRecordOf(chapter);
  const now = recordOf(chapter);
  return spoken === now.spoken && audio === now.audio ? starts : undefined;
}

export function saveRecord(chapter, starts) {
  writeFileSync(recordUrlOf(chapter), `${JSON.stringify({ ...recordOf(chapter), starts })}\n`);
}
