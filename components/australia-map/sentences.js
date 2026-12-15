// The text of a chapter as a list of sentences. The map changes its year at a sentence, the voice is measured in
// sentences, and the one being read is marked. The script that measures the recordings uses the same list.

const END = /[.!?][”")]*\s+(?=[“"(]?[A-Z])/g;

/** Where each sentence of a paragraph begins and ends: `[{ start, end }, …]`, counted in characters. */
export function splitSentences(text) {
  const ends = [...text.matchAll(END)].map((match) => match.index + match[0].length);
  return [0, ...ends].map((start, index) => ({ start, end: ends[index] ?? text.length }));
}

/** All sentences of a chapter, from its title on: `{ text, paragraph, start, end }`. */
export function sentencesOf(paragraphs) {
  return paragraphs.flatMap((text, paragraph) => splitSentences(text)
    .map(({ start, end }) => ({ text: text.slice(start, end).trim(), paragraph, start, end })));
}

/**
 * Finds the years of a chapter in its text. Each is searched from where the one before it was found, so the order
 * counts. A year changes the map at the beginning of its sentence. `year` is a number or "today".
 */
export function findStops(years, sentences) {
  let from = { sentence: 0, position: 0 };
  return years.map((year) => {
    for (let sentence = from.sentence; sentence < sentences.length; sentence += 1) {
      const start = sentence === from.sentence ? from.position : 0;
      const position = sentences[sentence].text.indexOf(String(year), start);
      if (position < 0) continue;
      from = { sentence, position: position + String(year).length };
      return { year, sentence, position };
    }
    throw new Error(`The chapter "${sentences[0].text}" does not say "${year}" after the year before it`);
  });
}
