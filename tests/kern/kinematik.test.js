// Rechenkern: Kinematik (Drehfaktoren, blockiert, unbestimmt)
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../js/kern/modell.js');
const K = require('../../js/kern/kinematik.js');

const nah = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

// Rad auf eigener Achse
function rad(m, x, y, z, modul = 1, ebene = 1) {
  const a = M.neueAchse(m, x, y);
  M.neuesTeil(m, 'stirnrad', a.id, { modul, z, ebene });
  return a.id;
}

test('Zwei Stirnräder: gegensinnig, Faktor −z1/z2', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 20), b = rad(m, 30, 0, 40);
  const e = K.loese(m, a);
  assert.equal(e.zustand, 'ok');
  nah(e.c[a], 1);
  nah(e.c[b], -0.5);
});

test('Zwischenrad ändert nur die Drehrichtung', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 20), z = rad(m, 25, 0, 30), b = rad(m, 50, 0, 20);
  const e = K.loese(m, a);
  nah(e.c[z], -20 / 30);
  nah(e.c[b], 1);
});

test('Zweistufig über eine gemeinsame Achse (Ebenen 1 und 2): 20/40 · 10/40 = 1/8', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 20);
  const mitte = rad(m, 30, 0, 40);                       // Ebene 1
  M.neuesTeil(m, 'stirnrad', mitte, { modul: 1, z: 10, ebene: 2 });
  const b = rad(m, 30, 25, 40, 1, 2);                     // greift in das 10er-Rad
  const e = K.loese(m, a);
  assert.equal(e.zustand, 'ok');
  nah(e.c[b], 1 / 8);
});

test('Modul 2 rechnet genauso über die Teilkreise', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 10, 2), b = rad(m, 40, 0, 30, 2);
  nah(K.loese(m, a).c[b], -1 / 3);
});

test('Nicht verbundene Achse steht still', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 20), b = rad(m, 100, 0, 20);
  const e = K.loese(m, a);
  assert.equal(e.zustand, 'ok');
  nah(e.c[b], 0);
});

test('Feststeller im Kraftfluss blockiert', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 20), b = rad(m, 30, 0, 40);
  M.neuesTeil(m, 'feststeller', b, { ebene: 0 });
  const e = K.loese(m, a);
  assert.equal(e.zustand, 'blockiert');
  assert.equal(e.grund.grund, 'feststeller');
});

test('Drei Räder im Dreieck blockieren sich (Ring)', () => {
  const m = M.neuesModell();
  const a = rad(m, 0, 0, 20), b = rad(m, 20, 0, 20);
  const h = Math.sqrt(400 - 100);
  rad(m, 10, h, 20);
  const e = K.loese(m, a);
  assert.equal(e.zustand, 'blockiert');
  assert.equal(e.grund.grund, 'ring');
  nah(e.c[b], 0);
});

test('Klemmende Räder blockieren, kaum greifende rutschen durch', () => {
  let m = M.neuesModell();
  let a = rad(m, 0, 0, 20); rad(m, 28, 0, 40);
  assert.equal(K.loese(m, a).zustand, 'blockiert');
  m = M.neuesModell();
  a = rad(m, 0, 0, 20); const b = rad(m, 31, 0, 40);
  const e = K.loese(m, a);
  assert.equal(e.zustand, 'ok');
  nah(e.c[b], 0);
});

test('Ohne Antrieb: kein-antrieb', () => {
  const m = M.neuesModell();
  rad(m, 0, 0, 20);
  assert.equal(K.loese(m, null).zustand, 'kein-antrieb');
});

test('LGS: unterbestimmtes System meldet freie Variablen', () => {
  // x0 + x1 + x2 = 0, x0 = 1  → eine Variable frei
  const r = K.loeseLGS([[1, 1, 1], [1, 0, 0]], [0, 1], 3);
  assert.equal(r.widerspruch, false);
  assert.equal(r.frei.length, 1);
});
