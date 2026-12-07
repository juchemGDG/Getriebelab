// Rechenkern: Zahlen für die Anzeige
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatZahl, formatGroesse, leseZahl } = require('../../js/kern/zahlen.js');

test('formatZahl: deutsches Komma, keine überflüssigen Nullen', () => {
  assert.equal(formatZahl(0.035), '0,035');
  assert.equal(formatZahl(2.5), '2,5');
  assert.equal(formatZahl(40), '40');
  assert.equal(formatZahl(0.00225, 5), '0,00225');
  assert.equal(formatZahl(1 / 3), '0,333');
  assert.equal(formatZahl(-0.0001), '0');
  assert.equal(formatZahl(NaN), '–');
});

test('formatGroesse: Wert mit Einheit', () => {
  assert.equal(formatGroesse(0.7, 'N'), '0,7 N');
});

test('leseZahl: Komma und Punkt, Unsinn wird NaN', () => {
  assert.equal(leseZahl('0,5'), 0.5);
  assert.equal(leseZahl(' 20 '), 20);
  assert.equal(leseZahl('1.5'), 1.5);
  assert.ok(Number.isNaN(leseZahl('zwanzig')));
  assert.ok(Number.isNaN(leseZahl('')));
});
