// chess-explorer: a board that shows what people played in the same position, read from one data file of the page.
// Without JavaScript the page shows the link to the file and the list of openings, as the author wrote them.
import { defineBlock } from '@foliwake/block-kit';
import { neighbour } from './board-view.js';
import { enableDragging } from './dragging.js';
import { explorerView } from './explorer-view.js';
import { createLookup, lineOfAddress } from './lookup.js';
import { readOpening } from './opening-names.js';
import { OpeningsFile } from './openings-file.js';
import { createPlayer } from './player.js';
import { dataLinks } from './vendor/foliwake-client.js';
import { monthOfFile } from './words.js';

function createStates(ctx) {
  return {
    line: ctx.state(lineOfAddress()),
    answer: ctx.state({ status: 'loading', rows: [], total: 0 }),
    facts: ctx.state(null),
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

/** Turns each listed opening into a link to its position; returns them. */
function linkOpenings(list) {
  return [...list.children].flatMap((item) => {
    const opening = readOpening(item.textContent);
    if (!opening) return [];
    item.replaceChildren(openingLink(opening, nameReference(item)));
    return [opening];
  });
}

/** `[Sicilian Defence](openings:B20)` arrives as a span with the moves as its title; it stays the name. */
function nameReference(item) {
  const reference = item.querySelector('[data-ref^="openings:"]');
  return reference?.textContent ? reference : null;
}

function openingLink({ name, text, link }, reference) {
  const element = document.createElement('a');
  const [title, moves] = [document.createElement('b'), document.createElement('span')];
  element.href = link;
  if (reference) title.append(reference);
  else title.textContent = name;
  moves.textContent = text;
  element.append(title, ' ', moves);
  return element;
}

/** Copies the address of the position. When the browser refuses, the button keeps offering to copy. */
async function copyAddress(copied) {
  try {
    await navigator.clipboard.writeText(location.href);
    copied.value = true;
  } catch {
    // No permission, or no clipboard on a page that is not secure: there is nothing to show but the unchanged button.
  }
}

/** The buttons under the board and in the messages, by their `data-action`. */
function createActions(states, player, lookup, file) {
  return {
    back: player.back,
    restart: player.restart,
    turn: () => { states.turned.value = !states.turned.value; },
    more: () => { states.showsAll.value = true; },
    copy: () => copyAddress(states.copied),
    retry: () => {
      file.close();
      lookup.show();
    },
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

function listenToList(ctx, states, player) {
  const isReady = () => states.answer.value.status === 'ready';
  ctx.on('click', '[data-play]', (event, button) => isReady() && player.play(button.dataset.play));
  for (const type of ['pointerover', 'focusin']) {
    ctx.on(type, (event) => {
      states.highlight.value = event.target.closest('[data-move]')?.dataset.move ?? null;
    });
  }
}

export default defineBlock('chess-explorer', (fields, ctx) => {
  const link = dataLinks(ctx.root).find(({ kind }) => kind === 'indexed');
  const file = new OpeningsFile(link?.url); // `foliwake dev` gives no address when it cannot ask for the file
  const states = createStates(ctx);
  const player = createPlayer(ctx, states);
  const lookup = createLookup(ctx, file, states);
  const actions = createActions(states, player, lookup, file);
  const page = {
    month: monthOfFile(link?.name) ?? ctx.field('data').textContent,
    openings: linkOpenings(ctx.field('openings')),
  };
  const stage = document.createElement('div');
  stage.className = 'chess-stage';
  ctx.root.prepend(stage);
  ctx.attrs(ctx.field('data'), { hidden: true });

  ctx.render(() => explorerView(states, page, player.movesFrom, (key) => ctx.t(key)), { into: stage });
  listenToBoard(ctx, states, player);
  listenToList(ctx, states, player);
  ctx.on('click', '[data-action]', (event, button) => actions[button.dataset.action]());
  ctx.on(ctx.field('openings'), 'click', 'a', () => stage.scrollIntoView({ block: 'nearest' }));
  ctx.on(window, 'hashchange', lookup.show);
  ctx.on(window, 'online', () => states.answer.value.status === 'offline' && lookup.show());
  lookup.show();
  return lookup.stop;
});
