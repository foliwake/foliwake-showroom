// Amounts as an author writes them after a colon: "Plain flour: 250 g", "Lemon: 1/2", "Salt: to taste".

const FRACTIONS = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
const OUNCES = { g: { factor: 1 / 28.35, unit: 'oz' }, ml: { factor: 1 / 29.57, unit: 'fl oz' } };
const AMOUNT = /^(\d+)(?:\/(\d+))?\s*(.*)$/;

export function readLine(line) {
  const colon = line.lastIndexOf(':');
  const name = line.slice(0, colon).trim();
  const written = line.slice(colon + 1).trim();
  const match = AMOUNT.exec(written);
  if (!match) return { name, written };
  const [, number, divisor, unit] = match;
  return { name, written, quantity: Number(number) / Number(divisor ?? 1), unit };
}

function stepOf(unit) {
  if (unit === 'g' || unit === 'ml') return 5;
  return unit === '' ? 0.5 : 0.25; // half an egg can be measured, a quarter cannot
}

function roundedFor(unit, quantity) {
  const step = stepOf(unit);
  return Math.max(step, Math.round(quantity / step) * step);
}

function withFraction(quantity) {
  const whole = Math.floor(quantity);
  const fraction = FRACTIONS[quantity - whole] ?? '';
  return `${whole || !fraction ? whole : ''}${fraction}`;
}

/** Whether the amount is a weight or a volume that ounces can replace. Spoons stay spoons. */
export const isMetric = (line) => line.unit in OUNCES;

/**
 * The amount for `factor` times the recipe, rounded to what a kitchen scale or a spoon can measure. With `inOunces`,
 * grams become ounces and millilitres become US fluid ounces.
 */
export function scaled(line, factor, inOunces = false) {
  if (line.quantity === undefined) return line.written;
  const ounces = inOunces ? OUNCES[line.unit] : undefined;
  const unit = ounces?.unit ?? line.unit;
  const quantity = withFraction(roundedFor(unit, line.quantity * factor * (ounces?.factor ?? 1)));
  return unit ? `${quantity} ${unit}` : quantity;
}
