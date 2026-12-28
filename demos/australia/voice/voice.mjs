// The voice of the story. Nothing here calls a speech service: it says what to record, and keeps the books.
//   npm run voice                 the text to read for each chapter, its length and the file to write
//   npm run voice -- --save       after recordings came or went: puts their links into the chapters, and notes the text
//   npm run voice -- --measure    optional, after --save: finds out when each sentence begins (see measure.mjs)
//
// Only the showroom has the recordings of this demo. So it has a first page of its own, content/showroom.md, and --save
// writes it: content/index.md with another id, the links and the times. In a copy the voice goes into index.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AUDIO_LINK, itemOf, PAGE, readChapters, SHOWROOM, STORY, urlOf } from './chapters.mjs';
import { measure } from './measure.mjs';
import { hasFile, hasRecording, recordOf, savedRecordOf, saveRecord, validStartsOf } from './records.mjs';

const PAGE_ID = /^id: .+$/m;
const SHOWROOM_ID = 'id: australia-index';
const STARTS = /\nvoice-starts: .*/g;

const changePage = (change) => writeFileSync(PAGE, change(readFileSync(PAGE, 'utf8')));
const linkTo = (id) => `[Listen to this chapter](asset:${itemOf(id)})`;

function print() {
  const chapters = readChapters();
  for (const { file, spoken } of chapters) console.log(`=== ${file}, ${spoken.length} characters\n\n${spoken}\n`);
  const total = chapters.reduce((sum, { spoken }) => sum + spoken.length, 0);
  console.log(`=== ${chapters.length} chapters, ${total} characters`);
}

/** The link stands below the title of its chapter. The map's script turns it into the control. */
function addLink({ id, blocks }) {
  const [title] = blocks;
  if (blocks.some((block) => AUDIO_LINK.test(block))) return;
  changePage((page) => page.replace(`\n${title}\n`, () => `\n${title}\n\n${linkTo(id)}\n`));
}

/** A chapter whose recording is gone keeps neither the link nor the times. */
function removeLink({ id }) {
  changePage((page) => page.replace(`\n${linkTo(id)}\n`, ''));
  writeStarts(id, undefined);
}

/** Writes the times into the record and into the settings of the chapter, where the page finds them. */
function saveStarts(chapter, starts) {
  saveRecord(chapter, starts);
  writeStarts(chapter.id, starts);
}

function writeStarts(id, starts) {
  const line = starts ? `\nvoice-starts: ${starts.join(', ')}` : '';
  changePage((page) => page.split('\n---\n').map((section) => {
    if (!section.includes(`\nid: ${id}\n`)) return section;
    return section.replace(STARTS, '').replace('\nstyle: chapter', () => `\nstyle: chapter${line}`);
  }).join('\n---\n'));
}

/** The page of the showroom begins again as the story; the links and the times come from the records. */
function renewShowroomPage() {
  writeFileSync(SHOWROOM, readFileSync(STORY, 'utf8').replace(PAGE_ID, SHOWROOM_ID));
}

/** A file on this computer may be new: its record is written, and the command that sends it is printed. */
function noteFile(chapter) {
  const { audio } = savedRecordOf(chapter);
  const isNew = audio !== recordOf(chapter).audio;
  const update = audio ? ' --update' : '';
  saveRecord(chapter, validStartsOf(chapter));
  if (isNew) console.log(`Send it: foliwake asset add ${chapter.file} --as ${itemOf(chapter.id)}${update}`);
}

function save() {
  if (PAGE === SHOWROOM) renewShowroomPage();
  readChapters().filter(hasFile).forEach(noteFile);
  const recorded = readChapters().filter(hasRecording);
  recorded.forEach(addLink);
  for (const chapter of recorded) writeStarts(chapter.id, validStartsOf(chapter));
  console.log(`Chapters with a recording: ${recorded.length}`);
  const missing = readChapters().filter((chapter) => !hasRecording(chapter));
  missing.forEach(removeLink);
  for (const { file } of missing) console.log(`No recording: ${file}`);
}

function measureAll() {
  for (const chapter of readChapters().filter((one) => hasFile(one) && !validStartsOf(one))) {
    const { starts, doubts } = measure(fileURLToPath(urlOf(chapter.file)), chapter.sentences);
    saveStarts(chapter, starts);
    console.log(`${chapter.id}: ${starts.length - 1} sentences`);
    for (const doubt of doubts) console.log(`  Listen here, there is no silence before it: ${doubt}`);
  }
}

const run = { undefined: print, '--save': save, '--measure': measureAll }[process.argv[2]];
if (!run) {
  console.error('Usage: npm run voice [-- --save | --measure]');
  process.exit(2);
}
run();
