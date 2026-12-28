// Moves, numbers and names in plain words, for people who do not read chess notation. `t` gives the block's labels.
const UNITS = ['B', 'kB', 'MB', 'GB'];
const MONTH_IN_NAME = /(\d{4})-(\d{2})/;

/** A label with its values: "{count} games". */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);

export const formatCount = (count) => count.toLocaleString('en');

export function formatBytes(bytes) {
  const unit = Math.min(Math.floor(Math.log10(Math.max(bytes, 1)) / 3), UNITS.length - 1);
  const value = bytes / 1000 ** unit;
  return `${value.toLocaleString('en', { maximumFractionDigits: value < 100 && unit > 0 ? 1 : 0 })} ${UNITS[unit]}`;
}

export function formatShare(part, whole) {
  const percent = (100 * part) / whole;
  return percent > 0 && percent < 1 ? '<1%' : `${Math.round(percent)}%`;
}

/** "January 2013" of a file named like `openings-2013-01.fwix`; null when the name has no month. */
export function monthOfFile(name) {
  const [, year, month] = MONTH_IN_NAME.exec(name ?? '') ?? [];
  if (!year) return null;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1));
  return date.toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** "Knight takes e5, check" of a move as chess.js describes it. */
export function describeMove(move, t) {
  return movement(move, t) + ending(move, t);
}

function movement(move, t) {
  if (move.san.startsWith('O-O-O')) return t('castlesQueenside');
  if (move.san.startsWith('O-O')) return t('castlesKingside');
  return `${t(move.piece)} ${move.captured ? t('takes') : t('to')} ${move.to}`;
}

function ending(move, t) {
  const promotion = move.promotion ? `, ${t('becomes')} ${t(move.promotion).toLowerCase()}` : '';
  if (move.san.endsWith('#')) return `${promotion}, ${t('mate')}`;
  return move.san.endsWith('+') ? `${promotion}, ${t('check')}` : promotion;
}

/** "White pawn", for the label of a square. */
export function namePiece(piece, t) {
  return `${piece.color === 'w' ? t('white') : t('black')} ${t(piece.type).toLowerCase()}`;
}

/** What to do first. Without the file of games there is no list of replies to choose from. */
export const hintFor = (status) => (status === 'noFile' ? 'hintNoFile' : 'hint');
