// kitchen-command: adds a button that copies the commands. Its place is kept in kitchen-command.css, so nothing moves.
import { defineBlock } from '@foliwake/block-kit';

const SAID_FOR = 2000; // how long the button says what it did, in milliseconds

/** A narrow window may break a command between two words, never inside `--template`. */
function keepWordsWhole(code) {
  const words = code.textContent.split(' ').map((word) => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  code.replaceChildren(...words.flatMap((word, index) => (index === 0 ? [word] : [' ', word])));
}

export default defineBlock('kitchen-command', (fields, ctx) => {
  const commands = [...ctx.root.querySelectorAll('code')];
  const text = commands.map((code) => code.textContent).join('\n');
  commands.forEach(keepWordsWhole);
  if (!navigator.clipboard) return; // only a secure page (https, or this computer) may write to the clipboard
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  button.setAttribute('aria-live', 'polite');
  let timer;
  ctx.on(button, 'click', async () => {
    const isCopied = await navigator.clipboard.writeText(text).then(() => true, () => false);
    button.textContent = isCopied ? 'Copied' : 'Not copied';
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = 'Copy'; }, SAID_FOR);
  });
  ctx.root.append(button);
});
