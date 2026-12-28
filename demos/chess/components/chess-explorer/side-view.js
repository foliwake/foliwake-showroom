// Everything beside the board: the name of the line, its moves, and what the file says about the position.
import { html, nothing } from '@foliwake/block-kit';
import { linkOfGame, playLine } from './line.js';
import { movesView } from './moves-view.js';
import { fill, formatCount, hintFor } from './words.js';

const ROWS_AT_FIRST = 8;
const CAN_RETRY = ['offline', 'unavailable', 'changed', 'damaged'];

export function sideView({ line, name, answer, month, showsAll }, t) {
  const { game } = line;
  const rows = showsAll ? answer.rows : answer.rows.slice(0, ROWS_AT_FIRST);
  return html`<h2>${name ?? titleOf(game, t)}</h2>
    ${lineView(game.history(), answer.status, t)}
    ${line.refused ? html`<p class="chess-note">${fill(t('refused'), { move: line.refused })}</p>` : nothing}
    <p class="chess-status" role="status">${statusText(answer, game, month, t)}</p>
    ${helpView(answer.status, game, t)}
    <div class="chess-answer" aria-busy=${String(answer.status === 'loading')}>
      ${rows.length > 0 ? movesView(rows, answer.total, answer.rows.length - rows.length, t) : nothing}</div>`;
}

function titleOf(game, t) {
  const moves = game.history();
  return moves.length === 0 ? t('start') : fill(t('after'), { move: numbered(moves.at(-1), moves.length - 1) });
}

const numbered = (san, ply) => `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '…'} ${san}`;

/** The moves so far, each a link back to its position. */
function lineView(moves, status, t) {
  if (moves.length === 0) return html`<p class="chess-hint">${t(hintFor(status))}</p>`;
  const item = (san, ply) => html`<li><a href=${linkOfGame(playLine(moves.slice(0, ply + 1)).game)}
    aria-current=${ply === moves.length - 1 ? 'step' : nothing}>${ply % 2 === 0 ? numbered(san, ply) : san}</a></li>`;
  return html`<ol class="chess-line" aria-label=${t('line')}>${moves.map(item)}</ol>`;
}

function statusText({ status, total }, game, month, t) {
  const side = game.turn() === 'w' ? t('whiteToMove') : t('blackToMove');
  if (status === 'ready') return fill(t(total === 1 ? 'oneGame' : 'games'), { side, count: formatCount(total), month });
  if (status === 'over') return t(game.isCheckmate() ? 'isMate' : 'isDraw');
  return fill(t(status), { month });
}

/** The way on from a place without moves. */
function helpView(status, game, t) {
  if (status === 'empty' && game.history().length > 0) return html`<p class="chess-help">${t('emptyHelp')}</p>`;
  if (!CAN_RETRY.includes(status)) return nothing;
  return html`<p class="chess-help"><button type="button" data-action="retry">${t('retry')}</button></p>`;
}
