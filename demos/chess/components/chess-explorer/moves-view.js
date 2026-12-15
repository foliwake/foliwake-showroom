// The replies as a table: what was played, how often, how the games ended, and who chose it.
import { html, nothing } from '@foliwake/block-kit';
import { describeMove, formatCount, formatShare } from './words.js';

const RESULTS = ['white', 'draws', 'black'];
const LABEL_FROM = 0.16; // the smallest share with room for its percentage

/** `rows`: the moves of the position with `games` and the `move` of chess.js; `hidden`: how many more there are. */
export function movesView(rows, total, hidden, t) {
  return html`<table class="chess-moves">
    <thead><tr>
      <th scope="col">${t('move')}</th><th scope="col">${t('played')}</th>
      <th scope="col">${t('results')}</th><th scope="col">${t('rating')}</th>
    </tr></thead>
    <tbody>${rows.map((row) => rowView(row, total, t))}</tbody>
  </table>
  ${hidden > 0 ? html`<button type="button" class="chess-more" data-action="more">
    ${t('more').replace('{n}', String(hidden))}</button>` : nothing}`;
}

function rowView(row, total, t) {
  return html`<tr data-move=${row.uci}>
    <th scope="row"><button type="button" data-play=${row.uci}>
      <b>${row.move.san}</b> <span>${describeMove(row.move, t)}</span></button></th>
    <td>${formatShare(row.games, total)} <small>${formatCount(row.games)}</small></td>
    <td>${resultView(row, t)}</td>
    <td>${row.rating || t('unknown')}</td>
  </tr>`;
}

function resultView(row, t) {
  const part = (name) => {
    const share = row[name] / row.games;
    const text = share >= LABEL_FROM ? formatShare(row[name], row.games) : '';
    return html`<span data-result=${name} .style=${`flex-grow: ${share}`}>${text}</span>`;
  };
  const label = RESULTS.map((name) => `${t(name)} ${formatShare(row[name], row.games)}`).join(', ');
  return html`<span class="chess-results" role="img" aria-label=${label}>${RESULTS.map(part)}</span>`;
}
