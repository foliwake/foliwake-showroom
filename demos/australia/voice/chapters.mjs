// The chapters of the story, and the text of each one that is read aloud: its title and its paragraphs. A picture, the
// line about it and the link to the recording are not read. The text always comes from content/index.md, where it is
// written; the page that has the voice may be older until `npm run voice -- --save` writes it again.
import { existsSync, readFileSync } from 'node:fs';
import { sentencesOf } from '../components/australia-map/sentences.js';
import { spokenParagraph, spokenTitle } from './spoken.mjs';

const METADATA = /^:::section-metadata\n([^]*?)\n:::$/m;
const ADDRESS = /\((?:[^()]|\([^()]*\))*\)/; // of a link or picture; it may hold a pair of brackets itself
export const urlOf = (file) => new URL(`../${file}`, import.meta.url);
/** The story as it is written, and the same page with the voice, which only the showroom has (see voice.mjs). */
export const STORY = urlOf('content/index.md');
export const SHOWROOM = urlOf('content/showroom.md');
/** A copy made with `foliwake create` has no showroom.md: its voice goes into the story itself. */
export const VOICE_PAGE = existsSync(SHOWROOM) ? SHOWROOM : STORY;
/** The name of a chapter's recording in the media catalog of the site. */
export const itemOf = (id) => `australia/voice/${id}`;
export const AUDIO_LINK = /^\[[^\]]+\]\(asset:([a-z0-9/-]+)\)$/;
export const PICTURE = new RegExp(`!\\[[^\\]]*\\]${ADDRESS.source}`, 'g');
export const LINK = new RegExp(`\\[([^\\]]*)\\]${ADDRESS.source}`, 'g');

/** Markdown to the words a reader sees: links and emphasis keep their text only. */
const plain = (text) => text.replace(LINK, '$1').replace(/^## |\*/g, '').trim();

const isPicture = (block) => block.startsWith('![');

function isRead(block, index, blocks) {
  return !isPicture(block) && !isPicture(blocks[index - 1] ?? '') && !AUDIO_LINK.test(block);
}

/** The `key: value` lines at the beginning of a section. */
function readSettings(lines) {
  return Object.fromEntries(lines.trim().split('\n').map((line) => line.split(/: (.*)/).slice(0, 2)));
}

function readChapter(section) {
  const metadata = METADATA.exec(section);
  const settings = metadata ? readSettings(metadata[1]) : {};
  if (settings.style !== 'chapter') return [];
  const blocks = section.slice(metadata.index + metadata[0].length).trim().split(/\n{2,}/);
  const paragraphs = blocks.filter(isRead).map(plain);
  const [title, ...others] = paragraphs;
  return [{
    id: settings.id,
    file: `voice/recordings/${settings.id}.mp3`,
    settings,
    blocks,
    sentences: sentencesOf(paragraphs),
    spoken: [spokenTitle(title), ...others.map(spokenParagraph)].join('\n\n'),
  }];
}

/** The chapters as they are written; with `VOICE_PAGE`, as they are on the page that has the links and the times. */
export function readChapters(page = STORY) {
  return readFileSync(page, 'utf8').split('\n---\n').flatMap(readChapter);
}
