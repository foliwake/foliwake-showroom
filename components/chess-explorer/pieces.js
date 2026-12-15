// The pieces, drawn for this demo: one closed outline each, and a second path for the lines inside.
// The box is 45 by 45. Colours come from the stylesheet.
import { html } from '@foliwake/block-kit';

const SHAPES = {
  p: {
    outline: 'M22.5 9a5.6 5.6 0 0 1 3.7 9.8c2 .8 3.2 1.9 3.2 3.7h-3.1c.3 5 2 8 5.7 10.6V38H13v-4.9c3.7-2.6 '
      + '5.4-5.6 5.7-10.6h-3.1c0-1.8 1.2-2.9 3.2-3.7A5.6 5.6 0 0 1 22.5 9z',
    lines: 'M14 33.5h17',
  },
  r: {
    outline: 'M11.5 8.5h5v3.5h3.7V8.5h4.6V12h3.7V8.5h5v8.5l-3.5 3 1.2 10.5 3.3 2.7V38h-24v-4.8l3.3-2.7'
      + 'L15 20l-3.5-3z',
    lines: 'M15 20h15M13.8 30.5h17.4M11.5 33.5h22',
  },
  n: {
    outline: 'M13 38v-4.5c1.5-4.5 4.5-7 7-10-2.5 1-4.7 1.3-6.5 3.8L10.5 28 7 24.5c1.2-4.2 3-8 6-11.5l-.5-6 '
      + '5 3c7.5-1.5 15 4 16.3 14.5.5 4 .2 7 .2 9V38z',
    lines: 'M13.5 33.5H34M15.8 16.5v.1M23 13c4.5 2.5 6.5 7 6.7 12.5',
  },
  b: {
    outline: 'M22.5 5.5a2.9 2.9 0 0 1 2 5c4.3 3 6.7 6.6 6.7 10.5 0 3-1.5 5.2-3.7 6.7l.8 3.8 5.2 2.5v4h-22'
      + 'v-4l5.2-2.5.8-3.8c-2.2-1.5-3.7-3.7-3.7-6.7 0-3.9 2.4-7.5 6.7-10.5a2.9 2.9 0 0 1 2-5z',
    lines: 'M17.5 27.7h10M16.7 31.5h11.6M22.5 14.5v7M19 18h7',
  },
  q: {
    outline: 'M9 12.5l5.5 8L16.3 9l6.2 10.5L28.7 9l1.8 11.5 5.5-8-3.8 16.5 1.5 4.5V38H11.3v-4.5l1.5-4.5z',
    lines: 'M12.8 29h19.4M11.3 33.5h22.4M9 11v.1M16.3 7.5v.1M28.7 7.5v.1M36 11v.1',
  },
  k: {
    outline: 'M21 4.5h3v3h3v3h-3v4c5-2.5 11.5-.5 11.5 5.5 0 3.5-2 6.5-4 9l1.5 4.5V38H12v-4.5l1.5-4.5c-2-2.5-4-5.5-4-9 '
      + '0-6 6.5-8 11.5-5.5v-4h-3v-3h3z',
    lines: 'M13.5 29h18M12 33.5h21M22.5 15v10',
  },
};

/** A piece as a view: { color: 'w' | 'b', type: 'p' … 'k' }. */
export function pieceView(piece) {
  const { outline, lines } = SHAPES[piece.type];
  const color = piece.color === 'w' ? 'white' : 'black';
  return html`<svg class="chess-piece chess-piece-${color}" viewBox="0 0 45 45" aria-hidden="true">
    <path d=${outline}></path><path class="chess-piece-lines" d=${lines}></path></svg>`;
}
