// Rechenkern: Betrieb (Antrieb, Drehzahlen, Meldungen)
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../js/kern/modell.js');
const P = require('../../js/kern/physik.js');

const nah = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

function zweiRaeder() {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
  M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
  M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
  return { m, a: a.id, b: b.id };
}

test('Ohne Kurbel: kein Antrieb', () => {
  const { m } = zweiRaeder();
  assert.equal(P.betrieb(m).zustand, 'kein-antrieb');
});

test('Kurbel mit 30 U/min im Uhrzeigersinn: Abtrieb 15 U/min gegen den Uhrzeigersinn', () => {
  const { m, a, b } = zweiRaeder();
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.omega[a], 30 * P.UPM);
  nah(e.omega[b], -15 * P.UPM);
});

test('Kurbel auf dem großen Rad: Abtrieb dreht doppelt so schnell (Antrieb und Abtrieb getauscht)', () => {
  const { m, a, b } = zweiRaeder();
  M.neuesTeil(m, 'kurbel', b, { ebene: 0, n: 30, richtung: -1, hebel: 3 });
  nah(P.betrieb(m).omega[a], 60 * P.UPM);
});

test('Feststeller: blockiert mit Meldung', () => {
  const { m, a, b } = zweiRaeder();
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3 });
  M.neuesTeil(m, 'feststeller', b, { ebene: 0 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'blockiert');
  assert.match(e.meldung, /Feststeller F1/);
  nah(e.omega[a], 0);
});
