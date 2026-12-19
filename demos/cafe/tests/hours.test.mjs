// The opening hours as authors write them, and the status line that the reader sees.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clock, readWeek, statusAt, statusText } from '../components/cafe-hours/hours.js';

const LABELS = {
  open: 'Open now', until: 'until', closed: 'Closed', opens: 'opens', tomorrow: 'tomorrow', on: 'on', at: 'at',
};
const t = (key) => LABELS[key];
const SHORT = 'Mon–Fri 7–18, Sat 8–16, Sun 8–14';
const LONG = ['Monday – Friday: 7:00 – 18:00', 'Saturday: 8:00 – 16:00', 'Sunday: 8:00 – 14:00'];
/** 21 December 2026 is a Monday. */
const at = (day, hours, minutes = 0) => new Date(2026, 11, 21 + day, hours, minutes);
const lineAt = (week, ...moment) => statusText(statusAt(week, at(...moment)), t, 'en');

test('a short line and a list of long lines give the same week', () => {
  assert.deepEqual(readWeek([SHORT]), readWeek(LONG));
  assert.deepEqual(readWeek([SHORT])[1], { opens: 420, closes: 1080 });
  assert.deepEqual(readWeek([SHORT])[0], { opens: 480, closes: 840 });
});

test('text that is no opening time gives no week', () => {
  assert.equal(readWeek(['14 Mill Lane, by the bakery']), null);
  assert.equal(readWeek(['Ethiopia Guji filter · cardamom buns']), null);
});

test('a day can be closed, and a range can run over the weekend', () => {
  const week = readWeek(['Fri–Mon 9:30–17:00', 'Sunday: closed']);
  assert.deepEqual(week.map((day) => day && clock(day.opens)), [null, '9:30', null, null, null, '9:30', '9:30']);
});

test('the status says when the café closes, or when it opens next', () => {
  const week = readWeek([SHORT]);
  assert.equal(lineAt(week, 0, 9), 'Open now · until 18:00');
  assert.equal(lineAt(week, 0, 6, 59), 'Closed · opens at 7:00');
  assert.equal(lineAt(week, 0, 18), 'Closed · opens tomorrow at 7:00');
  assert.equal(lineAt(week, 6, 15), 'Closed · opens tomorrow at 7:00');
});

test('after a closed day the status names the day it opens', () => {
  const week = readWeek(['Mon–Fri 7–18', 'Sat closed', 'Sun closed']);
  assert.equal(lineAt(week, 4, 19), 'Closed · opens on Monday at 7:00');
});
