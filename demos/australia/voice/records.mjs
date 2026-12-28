// The record of a recording, `voice/records/<chapter>.json`: which text the voice read, and when. The recording itself
// is in the media catalog of the site. A chapter with a record has a recording there.
//   spoken  the hash of the text that was read aloud. It also changes with the rules in spoken.mjs. `npm test`
//           compares it.
//   audio   the SHA-256 of the recording, which the catalog names too. Another file needs new times.
//   starts  when each sentence begins, in seconds, and when the last one ends. The page
//           has the same list in the settings of the chapter.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { urlOf } from './chapters.mjs';

const FOLDER = 'voice/records';
const hash = (data) => createHash('sha256').update(data).digest('hex');
const recordUrlOf = ({ id }) => urlOf(`${FOLDER}/${id}.json`);

/** Whether the file is on this computer. It has to be only while it is new. */
export const hasFile = ({ file }) => existsSync(urlOf(file));
export const hasRecording = (chapter) => existsSync(recordUrlOf(chapter));

/** The record that was written with the recording; empty without one. */
export function savedRecordOf(chapter) {
  return hasRecording(chapter) ? JSON.parse(readFileSync(recordUrlOf(chapter), 'utf8')) : {};
}

/** The record as it must be now, without the times: for this text, and for the recording when its file is here. */
export function recordOf(chapter) {
  const audio = hasFile(chapter) ? hash(readFileSync(urlOf(chapter.file))) : savedRecordOf(chapter).audio;
  return { spoken: hash(chapter.spoken), audio };
}

/** The saved times, as long as they belong to this text and this recording. */
export function validStartsOf(chapter) {
  const { spoken, audio, starts } = savedRecordOf(chapter);
  const now = recordOf(chapter);
  return spoken === now.spoken && audio === now.audio ? starts : undefined;
}

/** Whether the text changed and the recording did not: then the voice reads something else than the page says. */
export function isOutdated(chapter) {
  if (!hasRecording(chapter)) return false;
  const saved = savedRecordOf(chapter);
  const now = recordOf(chapter);
  return saved.spoken !== now.spoken && saved.audio === now.audio;
}

/** Whether the file on this computer is another recording than the one of the record. */
export function isNewFile(chapter) {
  return hasFile(chapter) && savedRecordOf(chapter).audio !== recordOf(chapter).audio;
}

export function saveRecord(chapter, starts) {
  mkdirSync(urlOf(FOLDER), { recursive: true });
  writeFileSync(recordUrlOf(chapter), `${JSON.stringify({ ...recordOf(chapter), starts })}\n`);
}
