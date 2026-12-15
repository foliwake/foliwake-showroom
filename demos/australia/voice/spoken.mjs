// How the written text is spoken: a short list of rules, applied from top to bottom. The text on the page is the
// transcript, so a rule may only change how something is said, never what is said. No digit and no sign may be left.

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORDINALS = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth',
  twelve: 'twelfth' };
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const DIRECTIONS = { N: 'north', S: 'south', E: 'east', W: 'west' };

function belowHundred(value) {
  if (value < 20) return SMALL[value];
  const unit = value % 10;
  return TENS[Math.floor(value / 10)] + (unit > 0 ? `-${SMALL[unit]}` : '');
}

/** 1400 → "one thousand four hundred" */
export function numberInWords(value) {
  if (value < 100) return belowHundred(value);
  const [size, name, joint] = value < 1000 ? [100, 'hundred', ' and '] : [1000, 'thousand', ' '];
  const rest = value % size;
  return `${numberInWords(Math.floor(value / size))} ${name}${rest > 0 ? joint + numberInWords(rest) : ''}`;
}

/** 1788 → "seventeen eighty-eight", 1901 → "nineteen oh one", 1900 → "nineteen hundred" */
export function yearInWords(year) {
  const rest = year % 100;
  const start = belowHundred(Math.floor(year / 100));
  if (rest === 0) return `${start} hundred`;
  return `${start} ${rest < 10 ? `oh ${SMALL[rest]}` : belowHundred(rest)}`;
}

/** 26 → "twenty-sixth" */
export function dayInWords(day) {
  const words = belowHundred(day).split('-');
  const last = words.pop();
  return [...words, ORDINALS[last] ?? `${last.replace(/y$/, 'ie')}th`].join('-');
}

const words = (digits) => numberInWords(Number(digits.replace(',', '')));

const RULES = [
  // Names and signs
  [/Mabo v Queensland \(No 2\)/g, 'Mabo and Queensland, number two'], // how a case is named aloud in Australia
  [/[“”]/g, '"'],
  // 10°37′ S → ten degrees thirty-seven minutes south
  [/(\d+)°(\d+)′ ([NSEW])\b/g, (_, degrees, minutes, side) => {
    return `${words(degrees)} degrees ${words(minutes)} minutes ${DIRECTIONS[side]}`;
  }],
  // 141° E → one hundred and forty-one degrees east
  [/(\d+)° ([NSEW])\b/g, (_, degrees, side) => `${words(degrees)} degrees ${DIRECTIONS[side]}`],
  [/(\d+)°/g, (_, degrees) => `${words(degrees)} degrees`],
  // 3.6 km → three point six kilometres
  [/(\d+)\.(\d) km\b/g, (_, whole, tenth) => `${words(whole)} point ${words(tenth)} kilometres`],
  // 26 January → the twenty-sixth of January
  [new RegExp(`(\\d+) (${MONTHS})`, 'g'), (_, day, month) => `the ${dayInWords(Number(day))} of ${month}`],
  // 1859–1862 → 1859 to 1862; then every number from 1500 to 1999 without a comma is a year
  [/(\d{4})–(\d{4})/g, '$1 to $2'],
  [/\b1[5-9]\d\d\b/g, (year) => yearInWords(Number(year))],
  // 1,400 and 250
  [/\d{1,3}(?:,\d{3})?/g, words],
];

const capitalized = (text) => text.replace(/^("?)([a-z])/, (_, quote, letter) => quote + letter.toUpperCase());

/** One paragraph, as a voice should read it. */
export function spokenParagraph(text) {
  return capitalized(RULES.reduce((result, [pattern, spoken]) => result.replace(pattern, spoken), text));
}

/** "1788: New South Wales" → "Seventeen eighty-eight. New South Wales." A pause where the eye sees a title. */
export function spokenTitle(text) {
  return text.split(': ').map((part) => `${spokenParagraph(part)}.`).join(' ');
}
