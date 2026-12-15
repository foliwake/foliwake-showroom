import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readLine, scaled } from '../components/kitchen-ingredients/amounts.js';
import { readMinutes } from '../components/kitchen-time/minutes.js';

const amount = (line, factor, inOunces) => scaled(readLine(line), factor, inOunces);

test('amounts follow the number of servings', () => {
  assert.equal(amount('Plain flour: 250 g', 2), '500 g');
  assert.equal(amount('Eggs: 3', 2), '6');
});

test('amounts are rounded to what a scale or a spoon can measure', () => {
  assert.equal(amount('Plain flour: 250 g', 1 / 3), '85 g');
  assert.equal(amount('Salt: 1 tsp', 1 / 4), '¼ tsp');
  assert.equal(amount('Salt: 1/4 tsp', 1 / 4), '¼ tsp');
  assert.equal(amount('Lemon: 1/2', 3), '1½');
});

test('eggs and other whole things are rounded to a half', () => {
  assert.equal(amount('Eggs: 3', 0.4), '1');
  assert.equal(amount('Eggs: 3', 0.5), '1½');
});

test('grams and millilitres can be shown as ounces; spoons and whole things stay', () => {
  assert.equal(amount('Plain flour: 250 g', 1, true), '8¾ oz');
  assert.equal(amount('Water: 1200 ml', 1, true), '40½ fl oz');
  assert.equal(amount('Salt: 1 tsp', 1, true), '1 tsp');
  assert.equal(amount('Eggs: 4', 1, true), '4');
});

test('an amount without a number stays as written', () => {
  assert.equal(amount('Salt: to taste', 3), 'to taste');
});

test('a name may hold a comma and a hyphen', () => {
  assert.equal(readLine('Long-grain rice, rinsed: 300 g').name, 'Long-grain rice, rinsed');
});

test('minutes are read from the text an author wrote', () => {
  assert.deepEqual(readMinutes('10 min hands-on, 25 min waiting'), { handsOn: 10, waiting: 25, total: 35 });
  assert.deepEqual(readMinutes('15 min hands-on'), { handsOn: 15, waiting: 0, total: 15 });
});
