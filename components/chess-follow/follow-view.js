// The board, what it cost to answer for the position on it, and two buttons.
import { html, nothing } from '@foliwake/block-kit';
import { playingBoard } from '../chess-explorer/playing.js';
import { promotionView } from '../chess-explorer/promotion.js';
import { fill, formatBytes, formatCount } from '../chess-explorer/words.js';

const FIRST_MOVE = { uci: 'e2e4', san: 'e4' }; // to play when there are no numbers to choose by
const OTHER_PROBLEMS = ['unavailable', 'changed', 'damaged'];

/** `page`: { month }; `movesFrom(square)` gives the possible moves of a piece. */
export function followView(states, page, movesFrom, t) {
  const { game } = states.line.value;
  return html`<div class="chess-follow-board">${playingBoard(states, movesFrom, t)}</div>
    <div class="chess-found" role="status" aria-busy=${String(states.answer.value.status === 'loading')}>
      ${costView(states.facts.value, states.cost.value, t)}
      <p>${foundText(states, page.month, t)}</p></div>
    ${controlsView(states, t)}
    ${promotionView(game.turn(), t)}`;
}

/** The most played move from here, { uci, san }; null when nobody went on. */
export function favouriteOf({ answer, line }) {
  const [first] = answer.value.rows;
  if (first) return { uci: first.uci, san: first.move.san };
  return line.value.game.history().length === 0 ? FIRST_MOVE : null;
}

/** `facts`: the reader's own numbers in all, null before the file is open; `cost`: those for this position alone. */
function costView(facts, cost, t) {
  if (!facts) return nothing;
  const all = { read: formatBytes(facts.bytes), requests: facts.requests, size: formatBytes(facts.fileBytes) };
  return html`<p class="chess-cost"><strong>${cost.bytes === 0 ? t('nothing') : formatBytes(cost.bytes)}</strong>
      ${fill(t(cost.requests === 1 ? 'oneRequest' : 'requests'), cost)}</p>
    <p>${fill(t('soFar'), all)}</p>`;
}

function foundText({ answer, line }, month, t) {
  const { status, rows, total } = answer.value;
  const { game } = line.value;
  if (status === 'over') return t(game.isCheckmate() ? 'isMate' : 'isDraw');
  if (OTHER_PROBLEMS.includes(status)) return t('unavailable');
  if (status !== 'ready') return fill(t(status), { month });
  const values = { count: formatCount(total), month, move: rows[0].move.san };
  if (game.history().length === 0) return fill(t('start'), values);
  return fill(t(total === 1 ? 'oneGame' : 'games'), values);
}

function controlsView(states, t) {
  const favourite = favouriteOf(states);
  const atStart = states.line.value.game.history().length === 0;
  const label = favourite ? fill(t('play'), { move: favourite.san }) : t('noPlay');
  return html`<p class="chess-follow-controls">
    <button type="button" data-action="play" aria-disabled=${String(!favourite)}>${label}</button>
    <button type="button" data-action="back" aria-disabled=${String(atStart)}>${t('back')}</button></p>`;
}
