// The opening hours as an author writes them, read into a week, and what they mean at one moment.
// "Mon–Fri 7–18, Sat 8–16" and "Monday – Friday: 7:00 – 18:00" both work; "Sunday: closed" too.

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY = '([A-Za-z]{3,9})';
const TIME = '(\\d{1,2})(?::(\\d{2}))?';
const DASH = '\\s*[–—-]\\s*';
const OPEN = new RegExp(`^${DAY}(?:${DASH}${DAY})?:?\\s+${TIME}${DASH}${TIME}$`);
const CLOSED = new RegExp(`^${DAY}(?:${DASH}${DAY})?:?\\s+closed$`, 'i');

const dayIndex = (word) => DAYS.indexOf(word.slice(0, 3).toLowerCase());
const minutesOf = (hours, minutes = '0') => Number(hours) * 60 + Number(minutes);

/** "Mon" to "Fri" → [1, 2, 3, 4, 5]; "Fri" to "Mon" goes over the weekend. */
function daysFrom(first, last = first) {
  const start = dayIndex(first);
  const end = dayIndex(last);
  if (start < 0 || end < 0) return [];
  const count = ((end - start + 7) % 7) + 1;
  return Array.from({ length: count }, (_, step) => (start + step) % 7);
}

/** One part, such as "Sat 8–16": the days it names and its hours, or null when it is no opening time. */
function readPart(text) {
  const open = OPEN.exec(text.trim());
  if (open) {
    const [, first, last, openHours, openMinutes, closeHours, closeMinutes] = open;
    const hours = { opens: minutesOf(openHours, openMinutes), closes: minutesOf(closeHours, closeMinutes) };
    return { days: daysFrom(first, last), hours };
  }
  const closed = CLOSED.exec(text.trim());
  return closed ? { days: daysFrom(closed[1], closed[2]), hours: null } : null;
}

/**
 * The week from lines or from one line of parts split by commas: an array of seven days from Sunday, each
 * { opens, closes } in minutes after midnight, or null when closed. Null when no part is an opening time.
 */
export function readWeek(lines) {
  const parts = lines.flatMap((line) => line.split(/[,;]/)).map(readPart).filter(Boolean);
  const week = Array(7).fill(null);
  for (const { days, hours } of parts) for (const day of days) week[day] = hours;
  return parts.some(({ hours, days }) => hours && days.length > 0) ? week : null;
}

/** 420 → "7:00". */
export function clock(minutes) {
  const hours = Math.floor(minutes / 60);
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

/** The next day that opens after `day`, and how many days ahead it is. */
function nextOpening(week, day) {
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const hours = week[(day + ahead) % 7];
    if (hours) return { ahead, day: (day + ahead) % 7, opens: hours.opens };
  }
  return null;
}

/**
 * What the hours mean at `now` (local time):
 * { open: true, closes } | { open: false, opens, ahead, day } | { open: false } when the week has no hours.
 */
export function statusAt(week, now) {
  const day = now.getDay();
  const minute = now.getHours() * 60 + now.getMinutes();
  const today = week[day];
  if (today && minute >= today.opens && minute < today.closes) return { open: true, closes: today.closes };
  if (today && minute < today.opens) return { open: false, opens: today.opens, ahead: 0, day };
  return { open: false, ...nextOpening(week, day) };
}

/** The status as one line, with the labels of the block (`t`) and the reader's language for the day's name. */
export function statusText(status, t, lang) {
  if (status.open) return `${t('open')} · ${t('until')} ${clock(status.closes)}`;
  if (status.opens === undefined) return t('closed');
  const when = ['', t('tomorrow')][status.ahead] ?? `${t('on')} ${weekdayName(status.day, lang)}`;
  return `${t('closed')} · ${t('opens')} ${when} ${t('at')} ${clock(status.opens)}`.replace(/\s+/g, ' ');
}

function weekdayName(day, lang) {
  const sunday = new Date(2026, 0, 4); // a Sunday
  sunday.setDate(sunday.getDate() + day);
  return sunday.toLocaleDateString(lang, { weekday: 'long' });
}
