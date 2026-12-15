// The chapters of the story as they are written in content/index.md, and the text of each one that is read aloud:
// its title and its paragraphs. A picture, the line about it and the link to the recording are not read.
import { readFileSync } from 'node:fs';
import { sentencesOf } from '../components/australia-map/sentences.js';
import { spokenParagraph, spokenTitle } from './spoken.mjs';

const METADATA = /^:::section-metadata\n([^]*?)\n:::$/m;
const ADDRESS = /\((?:[^()]|\([^()]*\))*\)/; // of a link or picture; it may hold a pair of brackets itself
export const AUDIO_LINK = /^\[[^\]]+\]\(\.\/audio\/([a-z0-9-]+\.mp3)\)$/;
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
    file: `content/audio/${settings.id}.mp3`,
    settings,
    blocks,
    sentences: sentencesOf(paragraphs),
    spoken: [spokenTitle(title), ...others.map(spokenParagraph)].join('\n\n'),
  }];
}

export function readChapters() {
  const page = readFileSync(new URL('../content/index.md', import.meta.url), 'utf8');
  return page.split('\n---\n').flatMap(readChapter);
}
