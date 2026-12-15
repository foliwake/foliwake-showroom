// The whole explorer as one view of its states: the board with the cost of reading and its buttons, the side, and
// what the file holds.
import { html, nothing } from '@foliwake/block-kit';
import { boardView } from './board-view.js';
import { costView, holdingsView } from './file-view.js';
import { nameOfLine } from './opening-names.js';
import { promotionView } from './promotion.js';
import { sideView } from './side-view.js';

/** `page`: { openings, month } from the page itself; `movesFrom(square)` gives the possible moves of a piece. */
export function explorerView(states, page, movesFrom, t) {
  const { game } = states.line.value;
  return html`<div class="chess-play">${boardView(positionOf(states), choiceOf(states, movesFrom), t)}
      ${costView(states.facts.value, t)}
      ${controlsView(states, t)}</div>
    <div class="chess-side">${sideView(sideOf(states, page), t)}</div>
    ${holdingsView(states.facts.value, states.games.value, page.month, t)}
    ${promotionView(game.turn(), t)}`;
}

function positionOf({ line, answer, turned }) {
  const moves = answer.value.status === 'ready' ? answer.value.rows : [];
  return { game: line.value.game, turned: turned.value, moves };
}

function choiceOf({ from, focus, highlight }, movesFrom) {
  const targets = from.value ? movesFrom(from.value).map(({ to }) => to) : [];
  return { from: from.value, targets, focus: focus.value, highlight: highlight.value };
}

function sideOf({ line, answer, showsAll }, { openings, month }) {
  const name = nameOfLine(openings, line.value.game.history());
  return { line: line.value, name, answer: answer.value, month, showsAll: showsAll.value };
}

function controlsView({ line, copied }, t) {
  const atStart = line.value.game.history().length === 0;
  const button = (action, label, disabled) => html`<button type="button" data-action=${action}
    .disabled=${disabled}>${t(label)}</button>`;
  return html`<p class="chess-controls">
    ${button('back', 'back', atStart)} ${button('restart', 'restart', atStart)} ${button('turn', 'turn', false)}
    ${navigator.clipboard ? button('copy', copied.value ? 'copied' : 'copy', false) : nothing}</p>`;
}
