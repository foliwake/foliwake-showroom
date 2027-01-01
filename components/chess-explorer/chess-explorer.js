// chess-explorer: a board that shows what people played in the same position, read from one data file of the page.
// Without JavaScript the page shows the link to the file and the list of openings, as the author wrote them.
import { defineBlock } from '@foliwake/block-kit';
import { explorerView } from './explorer-view.js';
import { readOpening } from './opening-names.js';
import { OpeningsFile } from './openings-file.js';
import { createPlaying } from './playing.js';
import { dataLinks } from './vendor/foliwake-client.js';
import { monthOfFile } from './words.js';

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
  const playing = createPlaying(ctx, file);
  const { states, player, lookup } = playing;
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
  listenToList(ctx, states, player);
  ctx.on('click', '[data-action]', (event, button) => actions[button.dataset.action]());
  ctx.on(ctx.field('openings'), 'click', 'a', () => stage.scrollIntoView({ block: 'nearest' }));
  return playing.start();
});
