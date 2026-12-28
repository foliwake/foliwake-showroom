// The voice: what is spoken, whether each recording still reads the text of the page, and how the player behaves.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createVoice, sentenceAt } from '../components/australia-map/voice.js';
import { AUDIO_LINK, itemOf, readChapters, VOICE_PAGE } from '../voice/chapters.mjs';
import { hasRecording, recordOf, savedRecordOf, validStartsOf } from '../voice/records.mjs';
import { spokenParagraph, spokenTitle } from '../voice/spoken.mjs';

const chapters = readChapters(); // the text as it is written
const onPage = readChapters(VOICE_PAGE); // the links and the times

test('years, dates, degrees and numbers are spoken as words', () => {
  const spoken = {
    'on 26 January 1788': 'On the twenty-sixth of January seventeen eighty-eight',
    '1,400 people and 250 languages': 'One thousand four hundred people and two hundred and fifty languages',
    'between 26° and 29° S': 'Between twenty-six degrees and twenty-nine degrees south',
    'at 10°37′ S': 'At ten degrees thirty-seven minutes south',
    'about 3.6 km': 'About three point six kilometres',
    'in 1606, 1900 and 1901': 'In sixteen oh six, nineteen hundred and nineteen oh one',
    'on 31 July, 12 August and 3 June': 'On the thirty-first of July, the twelfth of August and the third of June',
  };
  for (const [written, expected] of Object.entries(spoken)) assert.equal(spokenParagraph(written), expected);
  assert.equal(spokenTitle('1911: two territories'), 'Nineteen eleven. Two territories.');
});

test('no digit and no sign is left for a voice to guess', () => {
  assert.equal(chapters.length, 10);
  for (const { id, spoken } of chapters) assert.match(spoken, /^[A-Za-z\s.,;:'"-]+$/, id);
});

test('every recording was made from the text as it is now', () => {
  for (const chapter of chapters.filter(hasRecording)) {
    const advice = `${chapter.id}: the text changed. Record it again, then run: npm run voice -- --save`;
    const { starts, ...saved } = savedRecordOf(chapter);
    assert.match(saved.audio, /^[0-9a-f]{64}$/, chapter.id);
    assert.deepEqual(saved, recordOf(chapter), advice);
  }
});

test('measured times: one for each sentence and the end, rising, the same in the record and on the page', () => {
  for (const chapter of onPage.filter(hasRecording)) {
    const starts = validStartsOf(chapter);
    assert.equal(chapter.settings['voice-starts'], starts?.join(', '), `${chapter.id}: npm run voice -- --save`);
    if (!starts) continue;
    assert.equal(starts.length, chapter.sentences.length + 1, chapter.id);
    assert.ok(starts.every((start, index) => index === 0 || start > starts[index - 1]), chapter.id);
  }
});

test('the sentence being read: by the measured times, or by the length of the text', () => {
  const sentences = ['1861.', 'A much longer sentence, without any number in it.', 'End.'].map((text) => ({ text }));
  const measured = { sentences, starts: [0, 2, 6, 7] };
  assert.deepEqual([0, 1.9, 2, 6.5, 7.5].map((time) => sentenceAt(measured, time, 7.2)), [0, 0, 1, 2, 2]);
  assert.deepEqual([0, 4, 9.9].map((time) => sentenceAt({ sentences }, time, 10)), [0, 1, 2]);
});

test('a chapter links its own recording when there is one, and only then', () => {
  for (const chapter of onPage) {
    const links = chapter.blocks.flatMap((block) => AUDIO_LINK.exec(block)?.[1] ?? []);
    assert.deepEqual(links, hasRecording(chapter) ? [itemOf(chapter.id)] : [], chapter.id);
  }
});

/** The browser's player, as far as the voice uses it. `bad` are addresses that do not play. */
function fakePlayer(bad = []) {
  const audio = new EventTarget();
  const played = [];
  return Object.assign(audio, {
    played,
    duration: 10,
    currentTime: 0,
    pause() {},
    async play() {
      played.push(audio.src);
      if (bad.includes(audio.src)) queueMicrotask(() => audio.dispatchEvent(new Event('error')));
    },
  });
}

const story = ['a', 'b', 'c'].map((voice) => ({ voice }));
const settled = () => new Promise((resolve) => { setTimeout(resolve, 5); });

test('nothing is loaded before the first press; then one chapter follows the other to the end', async () => {
  const audio = fakePlayer();
  const voice = createVoice({ chapters: story, onChange() {}, audio });
  assert.equal(audio.src, undefined);
  assert.equal(audio.preload, 'none');
  voice.playFrom(story[1]);
  audio.dispatchEvent(new Event('ended'));
  await settled();
  assert.equal(voice.isPlaying(), true);
  audio.dispatchEvent(new Event('ended'));
  await settled();
  assert.equal(voice.isPlaying(), false);
  assert.equal(voice.isFinished(), true);
  assert.deepEqual(audio.played, ['b', 'c']);
  voice.playFrom(story[0]);
  assert.equal(voice.isFinished(), false, 'it can be played again');
});

test('after a pause the voice goes on in the same chapter, or begins where the reader is now', () => {
  const audio = fakePlayer();
  const voice = createVoice({ chapters: story, onChange() {}, audio });
  voice.playFrom(story[0]);
  voice.pause();
  audio.src = 'a, halfway';
  voice.playFrom(story[0]);
  assert.equal(audio.src, 'a, halfway', 'the file is not loaded again');
  voice.pause();
  voice.playFrom(story[2]);
  assert.equal(audio.src, 'c');
});

test('a chapter without a recording, or with a broken one, is passed over', async () => {
  const audio = fakePlayer(['b']);
  const silent = { voice: undefined };
  const voice = createVoice({ chapters: [silent, ...story], onChange() {}, audio });
  voice.playFrom(silent);
  assert.equal(audio.src, 'a');
  audio.dispatchEvent(new Event('ended'));
  await settled();
  assert.deepEqual(audio.played, ['a', 'b', 'c']);
});

test('when no recording plays, the control is told so', async () => {
  const voice = createVoice({ chapters: story, onChange() {}, audio: fakePlayer(['a', 'b', 'c']) });
  voice.playFrom(story[0]);
  await settled();
  assert.equal(voice.isPlaying(), false);
  assert.equal(voice.canPlay(), false);
  assert.equal(createVoice({ chapters: [{}], onChange() {}, audio: fakePlayer() }).canPlay(), false);
});
