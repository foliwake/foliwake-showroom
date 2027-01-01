// chess-follow: a small board that says what each position cost to look up, in bytes and requests.
// Without JavaScript the page shows the link to the file, as the author wrote it.
import { defineBlock } from '@foliwake/block-kit';
import { OpeningsFile } from '../chess-explorer/openings-file.js';
import { createPlaying } from '../chess-explorer/playing.js';
import { dataLinks } from '../chess-explorer/vendor/foliwake-client.js';
import { monthOfFile } from '../chess-explorer/words.js';
import { favouriteOf, followView } from './follow-view.js';

/** What the two buttons do. A button that has nothing to do stays in the tab order and does nothing. */
function createActions(states, player) {
  return {
    play: () => {
      const favourite = favouriteOf(states);
      if (favourite && states.answer.value.status !== 'loading') player.play(favourite.uci);
    },
    back: () => {
      if (states.line.value.game.history().length > 0) player.back();
    },
  };
}

export default defineBlock('chess-follow', (fields, ctx) => {
  const link = dataLinks(ctx.root).find(({ kind }) => kind === 'indexed');
  const playing = createPlaying(ctx, new OpeningsFile(link?.url));
  const { states, player } = playing;
  const actions = createActions(states, player);
  const page = { month: monthOfFile(link?.name) ?? ctx.field('data').textContent };
  const stage = document.createElement('div');
  stage.className = 'chess-follow-stage';
  ctx.root.prepend(stage);
  ctx.attrs(ctx.field('data'), { hidden: true });

  ctx.render(() => followView(states, page, player.movesFrom, (key) => ctx.t(key)), { into: stage });
  ctx.on('click', '[data-action]', (event, button) => actions[button.dataset.action]());
  return playing.start();
});
