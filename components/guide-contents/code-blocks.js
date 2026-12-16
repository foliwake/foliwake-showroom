// The code of a guide: colours by its language, and a button that copies it. Without JavaScript it is plain code.
import { codeTokens } from './code-tokens.js';

const OUTPUT = 'text'; // what a command printed: there is nothing to copy
const SAID_FOR = 2000; // how long the button says what it did, in milliseconds

const languageOf = (code) => /(?:^|\s)language-([\w-]+)/.exec(code.className)?.[1] ?? OUTPUT;

function pieceOf({ kind, text }) {
  if (kind === null) return text;
  const span = document.createElement('span');
  span.className = `code-${kind}`;
  span.textContent = text;
  return span;
}

function copyButton(text) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  let timer;
  button.addEventListener('click', async () => {
    const isCopied = await navigator.clipboard.writeText(text).then(() => true, () => false);
    button.textContent = isCopied ? 'Copied' : 'Select the text to copy it';
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = 'Copy'; }, SAID_FOR);
  });
  return button;
}

/** A frame around the code: the code scrolls sideways under the button, not with it. */
function addCopyButton(pre, text) {
  const frame = document.createElement('div');
  frame.className = 'code-frame';
  pre.replaceWith(frame);
  frame.append(pre, copyButton(text));
}

export function enhanceCode(page) {
  for (const code of page.querySelectorAll('pre > code')) {
    const language = languageOf(code);
    const text = code.textContent;
    code.replaceChildren(...codeTokens(language, text).map(pieceOf));
    // Only a secure page (https, or this computer) may write to the clipboard.
    if (language !== OUTPUT && navigator.clipboard) addCopyButton(code.parentElement, text.replace(/\n$/, ''));
  }
}
