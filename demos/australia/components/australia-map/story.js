// The story around the map. A chapter is a section of the page with `style: chapter`. Its other settings:
//   years: 1859, 1861, 1862       the years that its text tells, in the order of the text. The map stands at a year
//                                 from the beginning of the sentence that says it, at the first one from the title on.
//                                 "today" is a year too. A chapter without years is the time before the first border.
//   extent: 126, -39, 146, -23    west, south, east, north; without it the whole continent is shown
//   show: queensland, brisbane    the areas and towns that stand out
//   picture: 151, -35, 162, -45  the piece of sea in which its picture lies on a wide screen: west, north, east, south
//   picture-place: sydney         the town to which a line leads from the picture
//   voice-starts: 0, 6.08, 15.22  when each sentence begins in the recording, and when the last one ends, in seconds;
//                                 `npm run voice -- --measure` writes it
import { readPicture } from './pictures.js';
import { findStops, sentencesOf } from './sentences.js';

const SECTIONS = '[data-section-style="opening"], [data-section-style="chapter"]';
const WORDS = 'span[data-ref^="australia:"]';
const RECORDING = 'a[data-file="audio"]';

const listOf = (text) => text?.split(',').map((part) => part.trim());

/** The title and the paragraphs that the voice reads: no picture, no line about it, no link to the recording. */
function spokenIn(section) {
  return [...section.querySelectorAll(':scope > h2, :scope > p')].filter((element) => {
    const isCaption = element.previousElementSibling?.querySelector('img');
    return !element.querySelector(`img, ${RECORDING}`) && !isCaption;
  });
}

function readChapter(section, closeLabel) {
  const { sectionYears, sectionExtent, sectionShow, sectionVoiceStarts } = section.dataset;
  const { sectionPicture, sectionPicturePlace } = section.dataset;
  const paragraphs = spokenIn(section);
  const sentences = sentencesOf(paragraphs.map((element) => element.textContent));
  return {
    section,
    paragraphs,
    sentences,
    stops: findStops(listOf(sectionYears) ?? [], sentences),
    extent: listOf(sectionExtent)?.map(Number),
    show: listOf(sectionShow) ?? [],
    picture: readPicture(section, closeLabel),
    pictureArea: listOf(sectionPicture)?.map(Number),
    picturePlace: sectionPicturePlace,
    voice: section.querySelector(RECORDING)?.href,
    starts: listOf(sectionVoiceStarts)?.map(Number),
  };
}

/** The opening and the chapters, in their order. The opening has no sentences: it shows the map of today. */
export function readStory(page, closeLabel) {
  return [...page.querySelectorAll(SECTIONS)].map((section) => {
    if (section.dataset.sectionStyle === 'chapter') return readChapter(section, closeLabel);
    return { section, isOpening: true, paragraphs: [], sentences: [], stops: [], show: [] };
  });
}

/**
 * `[Queensland](australia:queensland)` arrives as a span. Here it becomes a button that shows the place. It stays a
 * span, because a `<button>` cannot break over two lines.
 */
export function turnWordsIntoButtons(page, onWord, signal) {
  for (const word of page.querySelectorAll(WORDS)) {
    const show = () => onWord(word.dataset.ref.slice('australia:'.length));
    word.classList.add('australia-word');
    word.setAttribute('role', 'button');
    word.tabIndex = 0;
    word.addEventListener('click', show, { signal });
    word.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault(); // the space bar would scroll the page
      show();
    }, { signal });
  }
}
