// Asks which piece a pawn becomes. A native dialog keeps the focus inside, and Escape cancels the move.
import { html } from '@foliwake/block-kit';
import { pieceView } from './pieces.js';

const CHOICES = ['q', 'r', 'b', 'n'];

export function promotionView(color, t) {
  const choice = (type) => html`<button value=${type}>${pieceView({ color, type })}${t(type)}</button>`;
  return html`<dialog class="chess-promotion" aria-label=${t('promotion')}>
    <form method="dialog"><p>${t('promotion')}</p>${CHOICES.map(choice)}</form></dialog>`;
}

/** The letter of the chosen piece, or '' when the reader cancels. */
export function askPromotion(dialog) {
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
  });
}
