// What the reader has in front of them: the chapter, the line, the sentence, and the year that the text tells there.
// Everything else follows this one answer: the year, the map, the marks in the text and the voice.
import { createCards } from './cards.js';
import { rangeOf } from './marks.js';

/** The number of the last stop at or before this sentence; -1 in a chapter without years. */
export function stopAt(stops, sentence) {
  return stops.findLastIndex((stop) => stop.sentence <= sentence);
}

export function createReading(story) {
  const cards = createCards(story.map(({ section }) => section), story.map(({ stops }) => Math.max(stops.length, 1)));

  let isMeasured = false;

  function rangeOfSentence({ paragraphs, sentences }, number) {
    const { paragraph, start, end } = sentences[number];
    return rangeOf(paragraphs[paragraph], start, end);
  }

  /** The first line and the middle of every sentence, counted from the top of its card. */
  function measure() {
    cards.measure();
    story.forEach((chapter, index) => {
      const { top } = cards.cards[index].card.getBoundingClientRect();
      chapter.lines = chapter.sentences.map((_, number) => {
        const box = rangeOfSentence(chapter, number).getBoundingClientRect();
        return { top: box.top - top, middle: (box.top + box.bottom) / 2 - top };
      });
    });
    isMeasured = true;
  }

  /** Play or Space can be pressed before the browser has reported the first layout, long before it in a hidden tab. */
  function measureFirst() {
    if (!isMeasured) measure();
  }

  function positionOf(chapter, number, part) {
    measureFirst();
    return cards.positionOf(story.indexOf(chapter), chapter.lines[number][part]);
  }

  return {
    measure,

    /** Where the page stands: the chapter in sight and the sentence at the line being read. */
    current() {
      measureFirst();
      const { index, line } = cards.current();
      const chapter = story[index];
      return { chapter, sentence: Math.max(chapter.lines.findLastIndex(({ top }) => top <= line + 1), 0) };
    },

    /** The position of the page at which this sentence is being read. */
    positionOfSentence: (chapter, number) => positionOf(chapter, number, 'middle'),
    rangeOfSentence,

    /** The last position of a chapter: its end is in sight, with the picture when that lies in the text. */
    endOf(chapter) {
      measureFirst();
      const { start, way } = cards.cards[story.indexOf(chapter)];
      return start + way - 2;
    },

    /** The year itself in the text, to mark it. */
    rangeOfYear({ paragraphs, sentences }, { year, sentence, position }) {
      const { paragraph, start } = sentences[sentence];
      return rangeOf(paragraphs[paragraph], start + position, start + position + String(year).length);
    },

    /** Where Space and Page Down stop: each chapter, each of its years, and each window of a long one. */
    stations() {
      measureFirst();
      return story.flatMap((chapter, index) => {
        const { start, height, space } = cards.cards[index];
        const windows = Math.ceil(Math.max(height - space, 0) / (space * 0.85));
        const parts = Array.from({ length: windows }, (_, part) => Math.min((part + 1) * space * 0.85, height - space));
        const years = chapter.stops.slice(1).map(({ sentence }) => positionOf(chapter, sentence, 'top') + 1);
        return [Math.max(start, 0), ...parts.map((part) => start + part), ...years];
      });
    },
  };
}
