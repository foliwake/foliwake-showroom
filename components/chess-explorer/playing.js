// A board to play on: its states, the moves by hand and by keyboard, and the numbers of the file for each position.
// A block that shows such a board draws `playingBoard` and then calls `start`.
import { boardView, neighbour } from './board-view.js';
import { enableDragging } from './dragging.js';
import { createLookup, lineOfAddress } from './lookup.js';
import { createPlayer } from './player.js';

function createStates(ctx) {
  return {
    line: ctx.state(lineOfAddress()),
    answer: ctx.state({ status: 'loading', rows: [], total: 0 }),
    facts: ctx.state(null),
    cost: ctx.state({ bytes: 0, requests: 0 }), // read for this position; nothing when the page still had it
    games: ctx.state(0), // in the whole file
    turned: ctx.state(false),
    showsAll: ctx.state(false),
    from: ctx.state(null), // the square of the piece in the reader's hand
    focus: ctx.state('e2'), // the one square in the tab order
    highlight: ctx.state(null), // the reply pointed at in the list
    copied: ctx.state(false),
    slides: ctx.state(false), // whether the next move is shown as a motion
  };
}

function listenToBoard(ctx, states, player) {
  ctx.on('click', '[data-square]', (event, button) => player.chooseSquare(button.dataset.square));
  ctx.on('keydown', '[data-square]', (event, button) => {
    if (event.key === 'Escape') states.from.value = null;
    const next = neighbour(button.dataset.square, event.key, states.turned.value);
    if (!next) return;
    event.preventDefault();
    states.focus.value = next;
    ctx.root.querySelector(`[data-square="${next}"]`).focus();
  });
  enableDragging(ctx.root, {
    signal: ctx.signal,
    canMove: (square) => player.movesFrom(square).length > 0,
    drop: (from, to) => {
      states.slides.value = false;
      player.move(from, to);
    },
  });
}

export function createPlaying(ctx, file) {
  const states = createStates(ctx);
  const player = createPlayer(ctx, states);
  const lookup = createLookup(ctx, file, states);

  /** Listens to the board and the address, and reads the first position. Returns what stops the reading. */
  function start() {
    listenToBoard(ctx, states, player);
    ctx.on(window, 'hashchange', lookup.show);
    ctx.on(window, 'online', () => states.answer.value.status === 'offline' && lookup.show());
    lookup.show();
    return lookup.stop;
  }

  return { states, player, lookup, start };
}

/** The board of these states, with the arrows of the replies. `movesFrom(square)`: the possible moves of a piece. */
export function playingBoard(states, movesFrom, t) {
  return boardView(positionOf(states), choiceOf(states, movesFrom), t);
}

function positionOf({ line, answer, turned }) {
  const moves = answer.value.status === 'ready' ? answer.value.rows : [];
  return { game: line.value.game, turned: turned.value, moves };
}

function choiceOf({ from, focus, highlight }, movesFrom) {
  const targets = from.value ? movesFrom(from.value).map(({ to }) => to) : [];
  return { from: from.value, targets, focus: focus.value, highlight: highlight.value };
}
