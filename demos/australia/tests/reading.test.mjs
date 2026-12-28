// Where the page stands, asked before the browser has reported a layout: Play can be pressed that early.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createReading } from '../components/australia-map/reading.js';
import { sentencesOf } from '../components/australia-map/sentences.js';

const LINE = 20; // pixels: every sentence is one line
const PLACE = 400;
const CARD = 100;
const SECTION = 900;

/** An element of the page as far as the story measures it. */
function fakeElement({ top = 0, height = 0 } = {}) {
  return {
    offsetHeight: height,
    childNodes: [],
    style: { setProperty() {} },
    append() {},
    setAttribute() {},
    removeAttribute() {},
    toggleAttribute() {},
    getBoundingClientRect: () => ({ top, bottom: top + height }),
  };
}

/** The browser as far as cards.js and marks.js use it. A range is the line of its sentence. */
function fakeBrowser(sentences) {
  const lineOf = (start) => sentences.findIndex((sentence) => sentence.start === start) * LINE;
  const createRange = () => {
    let top = 0;
    return {
      setStart(_, offset) { top = lineOf(offset); },
      setEnd() {},
      getBoundingClientRect: () => ({ top, bottom: top + LINE }),
    };
  };
  const createTreeWalker = () => {
    const nodes = [{ length: Infinity }];
    return {
      currentNode: undefined,
      nextNode() {
        this.currentNode = nodes.shift();
        return this.currentNode;
      },
    };
  };
  Object.assign(globalThis, {
    scrollY: 0,
    NodeFilter: { SHOW_TEXT: 4 },
    getComputedStyle: () => ({ scrollMarginTop: '0', scrollMarginBottom: `${PLACE}` }),
    document: { createElement: () => fakeElement({ height: CARD }), createRange, createTreeWalker },
  });
}

function storyOf(text) {
  const sentences = sentencesOf([text]);
  fakeBrowser(sentences);
  return [{ section: fakeElement({ height: SECTION }), paragraphs: [fakeElement()], sentences, stops: [] }];
}

const questions = {
  'the place of a sentence, which the voice asks for': (reading, [chapter]) => reading.positionOfSentence(chapter, 1),
  'the end of a chapter': (reading, [chapter]) => reading.endOf(chapter),
  'the chapter in sight, which the small button asks for': (reading) => reading.current().sentence,
  'the stops of the space bar': (reading) => reading.stations(),
};

for (const [question, ask] of Object.entries(questions)) {
  test(`asked before the first layout: ${question}`, () => {
    const story = storyOf('One sentence. Another one. The last.');
    const early = ask(createReading(story), story);
    const measured = createReading(story);
    measured.measure();
    assert.deepEqual(early, ask(measured, story));
    for (const number of [early].flat()) assert.ok(Number.isFinite(number), `${number}`);
  });
}
