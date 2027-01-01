// Reads the file for the line in the address: now, and after every change of it.
import { askFile, totalGames } from './answer.js';
import { movesOfLink, playLine } from './line.js';
import { polyglotKey } from './zobrist.js';

const SLIDE_MS = 180;

export const lineOfAddress = () => playLine(movesOfLink(location.hash));

export function createLookup(ctx, file, states) {
  let running = new AbortController();

  async function show() {
    running.abort();
    running = new AbortController();
    const { signal } = running;
    const hadFocus = ctx.root.contains(document.activeElement);
    const before = readSoFar(file);
    startLoading(states);
    slideLastMove(ctx.root, states);
    const answer = await askFile(file, states.line.value.game, signal);
    if (!answer || signal.aborted) return;
    states.showsAll.value = false;
    states.answer.value = answer;
    states.facts.value = file.facts() ?? states.facts.value;
    states.cost.value = costSince(before, file);
    if (hadFocus) requestAnimationFrame(() => keepFocus(ctx.root));
    await countGames(ctx, file, states);
  }

  return { show, stop: () => running.abort() };
}

const readSoFar = (file) => file.facts() ?? { bytes: 0, requests: 0 };

function costSince(before, file) {
  const { bytes, requests } = readSoFar(file);
  return { bytes: bytes - before.bytes, requests: requests - before.requests };
}

function startLoading(states) {
  states.line.value = lineOfAddress();
  states.from.value = null;
  states.highlight.value = null;
  states.copied.value = false;
  states.answer.value = { ...states.answer.value, status: 'loading' };
}

/** The number of games in the file: those that went on from the start position. Asked once. */
async function countGames(ctx, file, states) {
  if (states.games.value > 0 || !file.facts()) return;
  const moves = await file.movesAt(polyglotKey(playLine([]).game), ctx.signal).catch(() => null);
  states.games.value = totalGames(moves ?? []);
  states.facts.value = file.facts();
}

/** The chosen reply may be gone with its row: the keyboard then goes on at "Take back". */
function keepFocus(root) {
  if (document.activeElement === document.body) root.querySelector('[data-action="back"]').focus();
}

/** Moves the piece from its old square to the new one, unless the reader's own hand just did. */
function slideLastMove(root, states) {
  const last = states.line.value.game.history({ verbose: true }).at(-1);
  const isWanted = states.slides.value && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  states.slides.value = true;
  if (!last || !isWanted) return;
  requestAnimationFrame(() => {
    const [from, to] = [last.from, last.to].map((name) => root.querySelector(`[data-square="${name}"]`));
    const [start, end] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
    const translate = `${start.x - end.x}px ${start.y - end.y}px`;
    to.querySelector('svg')?.animate([{ translate }, { translate: '0' }], { duration: SLIDE_MS, easing: 'ease-out' });
  });
}
