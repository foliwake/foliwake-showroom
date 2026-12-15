// What the page says about its data file: how little of it was read, and what it holds. `facts` are the reader's own
// numbers (OpeningsFile.facts), null before the file is open.
import { html, nothing } from '@foliwake/block-kit';
import { fill, formatBytes, formatCount } from './words.js';

/** Under the board, where a player sees it change. The bar is the file, its filled part is what was read. */
export function costView(facts, t) {
  if (!facts) return html`<div class="chess-cost"></div>`; // keeps the place, so that the buttons do not jump
  const values = { read: formatBytes(facts.bytes), size: formatBytes(facts.fileBytes), requests: facts.requests };
  const share = (facts.bytes / facts.fileBytes) * 100;
  return html`<div class="chess-cost">
    <p>${fill(t('cost'), values)}</p>
    <div class="chess-cost-bar" aria-hidden="true"><i style="width: ${share.toFixed(3)}%"></i></div>
    <p>${t('noDatabase')}</p></div>`;
}

/** `games`: how many games the file begins with. */
export function holdingsView(facts, games, month, t) {
  if (!facts || games === 0) return nothing;
  const values = { month, games: formatCount(games), positions: formatCount(facts.positions) };
  return html`<p class="chess-holdings">${fill(t('holds'), values)}</p>`;
}
