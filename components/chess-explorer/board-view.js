// The board: 64 buttons in a grid, the arrows under the pieces, and the keys that move between squares.
import { html, nothing } from '@foliwake/block-kit';
import { arrowsOf } from './arrows.js';
import { pieceView } from './pieces.js';
import { namePiece } from './words.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];
const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const asSeen = (list, turned) => (turned ? list.toReversed() : list);

/**
 * `position`: { game, moves, turned }; `choice`: { from, targets, focus, highlight }: the chosen square, where its
 * piece can go, the square in the tab order, and the reply the reader points at in the list.
 */
export function boardView(position, choice, t) {
  const { turned, moves } = position;
  const files = asSeen(FILES, turned);
  const ranks = asSeen(RANKS, turned);
  const last = position.game.history({ verbose: true }).at(-1);
  const look = { last, edge: [files[0], ranks[7]], choice, t };
  const isTaken = (name) => Boolean(position.game.get(name));
  const square = (file, rank) => squareView(file + rank, position.game, look);
  return html`<div class="chess-board" role="grid" aria-label=${t('board')}>
    ${ranks.map((rank) => html`<div role="row">${files.map((file) => square(file, rank))}</div>`)}
    ${arrowsOf(moves, isTaken, turned).map((arrow) => arrowView(arrow, choice.highlight))}
  </div>`;
}

function arrowView({ uci, path }, highlight) {
  const state = highlight === null ? nothing : String(highlight === uci);
  return html`<svg class="chess-arrow" viewBox="0 0 8 8" aria-hidden="true" data-on=${state}>
    <path d=${path}></path></svg>`;
}

function squareView(name, game, { last, edge, choice, t }) {
  const [file, rank] = name;
  const piece = game.get(name);
  const isTarget = choice.targets.includes(name);
  return html`<div role="gridcell" class="chess-square" data-shade=${shadeOf(name)}
    data-last=${last?.from === name || last?.to === name ? '' : nothing}>
    ${rank === edge[1] ? html`<i class="chess-file" aria-hidden="true">${file}</i>` : nothing}
    ${file === edge[0] ? html`<i class="chess-rank" aria-hidden="true">${rank}</i>` : nothing}
    <button type="button" data-square=${name} tabindex=${name === choice.focus ? 0 : -1}
      data-target=${isTarget ? '' : nothing} aria-pressed=${choice.from === name ? 'true' : nothing}
      aria-label=${squareLabel(name, piece, isTarget, t)}>${piece ? pieceView(piece) : nothing}</button>
  </div>`;
}

function shadeOf(name) {
  return (name.charCodeAt(0) + Number(name[1])) % 2 === 0 ? 'dark' : 'light';
}

function squareLabel(name, piece, isTarget, t) {
  const parts = [name, piece ? namePiece(piece, t) : t('emptySquare')];
  return (isTarget ? [...parts, t('canMoveHere')] : parts).join(', ');
}

/** The square an arrow key leads to, or null for another key or at the edge of the board. */
export function neighbour(name, key, turned) {
  if (!(key in STEPS)) return null;
  const sign = turned ? -1 : 1;
  const file = FILES[FILES.indexOf(name[0]) + sign * STEPS[key][0]];
  const rank = RANKS[RANKS.indexOf(name[1]) + sign * STEPS[key][1]];
  return file && rank ? file + rank : null;
}
