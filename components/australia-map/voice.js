// The voice: plays the recordings of the chapters one after another. A chapter without a recording is passed over, and
// so is one whose file does not play. Nothing is loaded before the first press, and nothing is kept between visits.

const DIGIT = 5; // "1861" is spoken as "eighteen sixty-one": a digit takes as long as about five letters

/** Without measured times: when each sentence begins, if every letter takes the same time. */
export function estimateStarts(sentences, duration) {
  const lengths = sentences.map(({ text }) => text.length + (DIGIT - 1) * (text.match(/\d/g) ?? []).length);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  return lengths.map((_, index) => {
    return (lengths.slice(0, index).reduce((sum, length) => sum + length, 0) / total) * duration;
  });
}

/** `starts` are the measured times of a chapter in seconds: the beginning of each sentence, and the end of the last. */
export function sentenceAt({ sentences, starts }, time, duration) {
  const times = starts?.length === sentences.length + 1 ? starts : estimateStarts(sentences, duration || 0);
  return Math.min(Math.max(times.findLastIndex((start) => start <= time), 0), sentences.length - 1);
}

/**
 * `chapters` are all chapters of the story; `voice` is the address of a recording, if there is one.
 * `onChange()` is called when the voice starts, pauses, moves on or ends. `restOf(chapter)` is the pause after a
 * chapter in milliseconds. `audio` is the browser's player, or a test's.
 */
export function createVoice({ chapters, onChange, restOf = () => 0, signal, audio = new Audio() }) {
  const broken = new Set();
  let current = null;
  let isPlaying = false;
  let isFinished = false;
  let rest = 0;
  audio.preload = 'none';

  const playable = () => chapters.filter((chapter) => chapter.voice && !broken.has(chapter));
  const following = () => playable().find((chapter) => chapters.indexOf(chapter) > chapters.indexOf(current));

  function stop() {
    isPlaying = false;
    clearTimeout(rest);
    audio.pause();
    onChange();
  }

  function play() {
    isPlaying = true;
    isFinished = false;
    onChange();
    const started = current;
    // A pause or another chapter also ends the promise with an error; only a refusal by the browser counts here.
    audio.play().catch((error) => error.name === 'NotAllowedError' && started === current && stop());
  }

  function read(chapter) {
    clearTimeout(rest);
    if (!chapter) {
      isFinished = true;
      stop();
      return;
    }
    current = chapter;
    audio.src = chapter.voice;
    play();
  }

  function onEnded() {
    rest = setTimeout(() => isPlaying && read(following()), restOf(current));
  }

  function onError() {
    broken.add(current);
    if (isPlaying) read(following());
    else onChange();
  }

  audio.addEventListener('ended', onEnded, { signal });
  audio.addEventListener('error', onError, { signal });
  signal?.addEventListener('abort', stop);

  return {
    isPlaying: () => isPlaying,
    isFinished: () => isFinished,
    canPlay: () => playable().length > 0,
    current: () => current,
    pause: stop,

    /** Goes on where it stopped when that is still the reader's chapter, else begins at the reader's chapter. */
    playFrom(chapter) {
      const first = Math.max(chapters.indexOf(chapter), 0);
      const next = playable().find((candidate) => chapters.indexOf(candidate) >= first) ?? playable()[0];
      if (next !== current || isFinished) read(next);
      else if (audio.ended) read(following());
      else play();
    },

    /** The chapter has been read and the next one has not begun. */
    isResting: () => isPlaying && Boolean(audio.ended),

    /** The number of the sentence that is being read. */
    sentence: () => sentenceAt(current, audio.currentTime, audio.duration),
  };
}
