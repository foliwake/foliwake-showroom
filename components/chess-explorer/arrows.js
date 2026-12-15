// The most played replies as arrows on the board: a little thicker for more games. All sizes are in squares.
const MOST = 5;
const MIN_SHARE = 0.02;
const THINNEST = 0.07;
const THICKEST = 0.17;
const HEAD = { length: 0.26, width: 0.3 };
const PIECE_EDGE = 0.4; // from the centre of a square
const TIP = 0.12; // how far before the centre of an empty square the arrow ends
const SHORTEST = 0.52; // longer than the head is wide, so that it always looks like an arrow

/**
 * The arrows of a position: { uci, path }, in the order to draw them. The longest come first, so that the head of a
 * shorter move on the same line lies on top. `isTaken(square)`: a piece stands there. `turned`: Black is at the bottom.
 */
export function arrowsOf(moves, isTaken, turned) {
  const total = moves.reduce((sum, { games }) => sum + games, 0);
  return moves.slice(0, MOST)
    .filter(({ games }) => games / total >= MIN_SHARE)
    .map(({ uci, games }) => ({ uci, ...arrow(uci, games / total, isTaken, turned) }))
    .sort((a, b) => b.length - a.length)
    .map(({ uci, path }) => ({ uci, path }));
}

function centre(square, turned) {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0) + 0.5;
  const rank = 8.5 - Number(square[1]);
  return turned ? [8 - file, 8 - rank] : [file, rank];
}

/** Where an arrow starts and ends between two centres: at the edge of its piece, and near the centre or at a piece. */
function reach(distance, endsAtPiece) {
  const start = PIECE_EDGE;
  const end = distance - (endsAtPiece ? PIECE_EDGE : TIP);
  const missing = Math.max(0, SHORTEST - (end - start));
  return [start - missing / 2, end + missing / 2];
}

function arrow(uci, share, isTaken, turned) {
  const [from, to] = [uci.slice(0, 2), uci.slice(2, 4)];
  const [x1, y1] = centre(from, turned);
  const [x2, y2] = centre(to, turned);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
  const point = ([along, side]) => {
    const x = x1 + dx * along - dy * side;
    const y = y1 + dy * along + dx * side;
    return `${x.toFixed(3)} ${y.toFixed(3)}`;
  };
  const outline = outlineOf(reach(length, isTaken(to)), THINNEST + (THICKEST - THINNEST) * share);
  return { length, path: `M${outline.map(point).join('L')}Z` };
}

/** The corners of an arrow, as [distance along it, distance from its middle line]. */
function outlineOf([start, end], thickness) {
  const neck = end - HEAD.length;
  const [shaft, barb] = [thickness / 2, HEAD.width / 2];
  return [
    [start, shaft], [neck, shaft], [neck, barb], [end, 0], [neck, -barb], [neck, -shaft], [start, -shaft],
  ];
}
