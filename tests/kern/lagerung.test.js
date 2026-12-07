// Rechenkern: Fest- und Loslager
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../../js/kern/lagerung.js');

test('Ohne Stellringe oder nur auf einer Seite: Welle rutscht heraus', () => {
  assert.equal(L.pruefe({}).art, 'frei');
  assert.equal(L.pruefe({ aussen1: true }).art, 'frei-vor');        // hält nur nach hinten
  assert.equal(L.pruefe({ innen1: true, aussen2: true }).art, 'frei-zurueck');
  assert.match(L.text(L.pruefe({ aussen1: true }), 'h'), /nach links/);
});

test('Ringe beidseitig an einer Wand: Festlager dort, die andere ist Loslager', () => {
  assert.deepEqual(L.pruefe({ aussen1: true, innen1: true }), { art: 'fest-los', wand: 1 });
  assert.deepEqual(L.pruefe({ aussen2: true, innen2: true }), { art: 'fest-los', wand: 2 });
  assert.match(L.text(L.pruefe({ aussen2: true, innen2: true })), /Lager hinten hält sie fest/);
});

test('Je ein Ring an jeder Wand: eingespannt; drei oder vier Ringe: überbestimmt', () => {
  assert.equal(L.pruefe({ aussen1: true, aussen2: true }).art, 'angestellt');
  assert.equal(L.pruefe({ innen1: true, innen2: true }).art, 'angestellt');
  assert.equal(L.pruefe({ aussen1: true, innen1: true, innen2: true }).art, 'ueberbestimmt');
  assert.equal(L.pruefe({ aussen1: true, innen1: true, innen2: true, aussen2: true }).art, 'ueberbestimmt');
});
