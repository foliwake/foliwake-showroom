// australia-map: a map that stays beside the story and shows the borders of the year that the text tells.
//
//   story.js      reads the chapters of the page: their years, places and recordings
//   sentences.js  splits the text into sentences and finds the years in it
//   cards.js      shows one chapter at a time, in one place
//   reading.js    answers what is being read: the chapter, the sentence, the year
//   pictures.js   lays the pictures on the map, and opens them large
//   marks.js      marks that year, and the sentence that the voice reads
//   files.js      loads the GeoJSON files that the block links, and knows what exists in a given year
//   projection.js turns longitude and latitude into pixels
//   drawing.js    draws the land, the colonies, the ruled lines and the names
//   strip.js      the years under the map, as a slider, and the button of the voice
//   zoom.js       buttons and fingers to look closer at the map
//   voice.js      plays the recordings of the chapters, if there are any
//   follow.js     moves the page with the voice, unless the reader moves it
//   paging.js     Space and Page Down
//
// Without JavaScript the block is a title and links to the files, and the story around it is complete.
import { defineBlock } from '@foliwake/block-kit';
import { createDrawing } from './drawing.js';
import { changeYears, existsIn, loadFiles } from './files.js';
import { createFollower } from './follow.js';
import { mark } from './marks.js';
import { watchPaging } from './paging.js';
import { placePicture } from './pictures.js';
import { createReading, stopAt } from './reading.js';
import { readStory, turnWordsIntoButtons } from './story.js';
import { createPlayButton, createStrip, createVoiceButton, runYears } from './strip.js';
import { createVoice } from './voice.js';
import { createZoom } from './zoom.js';

const YEARS = { before: 1787, today: 1940 }; // the ends of the strip: before the first border, after the last change

const REST_MS = { usual: 900, withPicture: 3500 };
const LETTERS_PER_MINUTE = 900; // when nobody has measured the recordings

/** How long the recordings are together. */
function minutesOf(chapters) {
  const minutes = chapters.filter(({ voice }) => voice).map(({ starts, sentences }) => {
    if (starts) return starts.at(-1) / 60;
    return sentences.reduce((sum, { text }) => sum + text.length, 0) / LETTERS_PER_MINUTE;
  });
  return Math.max(Math.round(minutes.reduce((sum, part) => sum + part, 0)), 1);
}

function clampToLife({ from, to }, year) {
  return Math.min(Math.max(year, from), (to ?? Infinity) - 1);
}

/** The year in which the map stands while this sentence is read. */
function yearOf({ chapter, sentence }) {
  if (chapter.isOpening) return YEARS.today;
  const stop = chapter.stops[stopAt(chapter.stops, sentence)];
  if (!stop) return YEARS.before;
  return YEARS[stop.year] ?? Number(stop.year);
}

export default defineBlock('australia-map', async (fields, ctx) => {
  const files = await loadFiles(ctx.field('files'), ctx.signal);
  const story = readStory(document, ctx.t('close'));
  const chapters = story.filter(({ isOpening }) => !isOpening);
  const { reducedMotion } = ctx.host;
  const changes = changeYears(files.colonies);
  const drawing = createDrawing(files);
  const button = createVoiceButton({ listen: ctx.t('listen'), pause: ctx.t('pause'), onPress: pressVoice });
  const strip = createStrip({ years: YEARS, changes, label: ctx.t('year'), onYear: holdYear, button: button.element });
  const years = runYears({ onYear: showYear, reducedMotion });
  const voice = createVoice({ chapters, onChange: showVoice, restOf, signal: ctx.signal });
  const zoom = createZoom(drawing, {
    group: ctx.t('zoom'), closer: ctx.t('closer'), farther: ctx.t('farther'), whole: ctx.t('whole'),
  });
  const length = `${minutesOf(chapters)} ${ctx.t('minutes')}`;
  const [playFirst, playAgain] = ['play', 'again'].map((key) => createPlayButton(ctx.t(key), length, playAll));
  story[0].section.querySelector('h1').after(playFirst);
  chapters.at(-1).section.append(playAgain);

  ctx.root.append(drawing.element, zoom.element, strip.element);
  const reading = createReading(story);
  const follower = createFollower({
    isPlaying: voice.isPlaying,
    target: () => {
      if (voice.isResting()) return reading.endOf(voice.current());
      return reading.positionOfSentence(voice.current(), voice.sentence());
    },
    isNextChapter: () => reading.current().chapter !== voice.current(),
    onFrame: followStory,
    onArrive: callVoice,
    reducedMotion,
  });
  const isWide = matchMedia('(min-width: 56rem)');
  let moment = {};

  function nameOf(year) {
    if (year <= YEARS.before) return `${ctx.t('before')} ${changes[0]}`;
    return year >= YEARS.today ? ctx.t('today') : String(year);
  }

  function showYear(year) {
    const alive = files.colonies.filter((area) => existsIn(area, year)).map(({ properties }) => properties.name);
    const description = `${nameOf(year)}: ${alive.join(', ') || ctx.t('nothing')}`;
    drawing.showYear(year, description);
    strip.showYear(year, nameOf(year), description);
  }

  /** A year chosen by hand stays until the story reaches another one. */
  function holdYear(year) {
    years.stop();
    showYear(year);
  }

  function showVoice() {
    button.show(voice.isPlaying(), voice.canPlay());
    playFirst.hidden = !voice.canPlay();
    playAgain.hidden = !voice.isFinished();
    if (!voice.isPlaying()) mark('australia-voice', null);
  }

  function pressVoice() {
    if (voice.isPlaying()) {
      voice.pause();
      return;
    }
    voice.playFrom(reading.current().chapter);
    follower.start();
  }

  /** The whole story from its beginning, like a film. From here on the small button pauses it. */
  function playAll() {
    voice.pause();
    voice.playFrom(chapters[0]);
    follower.start();
    button.element.focus({ preventScroll: true });
  }

  /** A breath between two chapters; longer when the picture lies at the end of the text and is seen only now. */
  function restOf({ picture }) {
    const isPictureInText = picture && !picture.figure.hasAttribute('data-on-map');
    return isPictureInText ? REST_MS.withPicture : REST_MS.usual;
  }

  /** The reader has moved to another chapter and stays there: the voice comes to them. */
  function callVoice() {
    const { chapter } = reading.current();
    if (!chapter.isOpening && chapter !== voice.current()) voice.playFrom(chapter);
  }

  /** What is being read: by the voice when the page goes with it, else by the reader. */
  function momentNow() {
    const byReader = reading.current();
    const isWithVoice = follower.isTogether() && byReader.chapter === voice.current();
    return isWithVoice ? { chapter: voice.current(), sentence: voice.sentence(), isSpoken: true } : byReader;
  }

  function showMarks({ chapter, sentence, isSpoken }) {
    const stop = chapter.stops[stopAt(chapter.stops, sentence)];
    mark('australia-year', stop && reading.rangeOfYear(chapter, stop));
    mark('australia-voice', isSpoken && reading.rangeOfSentence(chapter, sentence));
  }

  function layPicture({ picture, pictureArea, picturePlace }) {
    const isOnMap = picture && pictureArea && isWide.matches && placePicture(picture, drawing.boxOf(pictureArea));
    drawing.leadTo(picturePlace, isOnMap && picture.figure.getBoundingClientRect());
  }

  function followStory() {
    const next = { ...momentNow() };
    next.year = yearOf(next);
    const isSame = ['chapter', 'sentence', 'isSpoken'].every((key) => next[key] === moment[key]);
    if (isSame) return;
    if (next.chapter !== moment.chapter) {
      drawing.emphasize(next.chapter.show);
      drawing.moveTo(next.chapter.extent);
      layPicture(next.chapter);
    }
    if (next.year !== moment.year) {
      if (drawing.isEnlarged()) drawing.showWhole();
      years.runTo(next.year, strip.year());
    }
    zoom.show();
    showMarks(next);
    moment = next;
  }

  /** A word of the text was pressed: show what it names, in a year in which it existed. */
  function showWord(id) {
    const named = [...files.colonies, ...files.places].filter(({ properties }) => properties.id === id);
    const match = named.find((item) => existsIn(item, strip.year())) ?? named[0];
    drawing.emphasize([id]);
    holdYear(clampToLife(match.properties, strip.year()));
  }

  /** Everything again for another size of the window. The pictures first: on the map they make the text shorter. */
  function resize() {
    drawing.moveTo();
    for (const { picture, pictureArea } of chapters.filter((chapter) => chapter.picture)) {
      if (isWide.matches) placePicture(picture, drawing.boxOf(pictureArea));
      else picture.figure.removeAttribute('data-on-map');
    }
    reading.measure();
    moment = {};
    followStory();
    drawing.resize();
  }

  showVoice();
  turnWordsIntoButtons(document, showWord, ctx.signal);
  watchPaging(reading.stations, ctx.signal);
  ctx.on(window, 'scroll', () => requestAnimationFrame(followStory));
  const observer = new ResizeObserver(() => requestAnimationFrame(resize)); // after the layout that it reports
  observer.observe(drawing.element);
  for (const { section } of story) observer.observe(section.firstElementChild);
  return () => observer.disconnect();
});
