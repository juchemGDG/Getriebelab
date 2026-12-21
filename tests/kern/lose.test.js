// Rechenkern: lose Räder (drehen frei auf der Achse) und Zusammenstecken zweier Achsen
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../js/kern/modell.js');
const K = require('../../js/kern/kinematik.js');
const P = require('../../js/kern/physik.js');

const nah = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

/* Zweistufig: A1 (z 20, Kurbel) → A2 (z 40 in Ebene 1, z 10 in Ebene 2) → A3 (z 40) */
function zweistufig() {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0), c = M.neueAchse(m, 30, 25);
  const rad = (achse, z, ebene) => M.neuesTeil(m, 'stirnrad', achse.id, { modul: 1, z, ebene });
  const r = [rad(a, 20, 1), rad(b, 40, 1), rad(b, 10, 2), rad(c, 40, 2)];
  M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 80, richtung: 1, hebel: 3, kraft: 10 });
  return { m, a, b, c, r };
}

test('Fest verbundene Räder drehen gemeinsam und treiben die nächste Stufe', () => {
  const { m, b, c } = zweistufig();
  const e = P.betrieb(m);
  nah(e.omega[b.id], -40 * P.UPM);
  nah(e.omega[c.id], 10 * P.UPM);
});

test('Loses angetriebenes Rad: dreht allein, Achse und zweite Stufe stehen', () => {
  const { m, b, c, r } = zweistufig();
  r[1].lose = true;
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.omega[r[1].id], -40 * P.UPM);
  nah(e.omega[b.id], 0);
  nah(e.omega[c.id], 0);
});

test('Loses Abtriebsrad: die Achse dreht, das Rad nicht', () => {
  const { m, b, c, r } = zweistufig();
  r[2].lose = true;
  const e = P.betrieb(m);
  nah(e.omega[b.id], -40 * P.UPM);
  nah(e.omega[r[2].id], 0);
  nah(e.omega[c.id], 0);
});

test('Loses Zwischenrad überträgt auch dann, wenn seine Achse festgehalten wird', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 20, 0), c = M.neueAchse(m, 40, 0);
  const raeder = [a, b, c].map(x => M.neuesTeil(m, 'stirnrad', x.id, { modul: 1, z: 20, ebene: 1 }));
  M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  M.neuesTeil(m, 'feststeller', b.id, { ebene: 0 });
  assert.equal(P.betrieb(m).zustand, 'blockiert');
  raeder[1].lose = true;
  b.lager = 'gleit';
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.omega[c.id], 30 * P.UPM);
  nah(P.wirkungsgrade(K.loese(m, a.id), a.id)[c.id], 0.85 * 0.85 * 0.9);   // Reibung auf der Achse
});

test('Loses Schneckenrad und loses Ritzel nehmen ihre Achse nicht mit', () => {
  const vorlage = id => require('../../js/kern/vorlagen.js').VORLAGEN.find(v => v.id === id).baue();
  const s = vorlage('schnecke'), rad = s.teile.find(t => t.typ === 'stirnrad');
  rad.lose = true;
  let e = P.betrieb(s);
  assert.ok(Math.abs(e.omega[rad.id]) > 0);
  nah(e.omega[rad.achse], 0);
  const z = vorlage('achslagen'), ritzel = z.teile.find(t => t.typ === 'stirnrad');
  ritzel.lose = true;   // Kurbel dreht nur noch die Achse
  e = P.betrieb(z);
  nah(e.omega[z.teile.find(t => t.typ === 'zahnstange').achse], 0);
});

test('Datei: „lose“ bleibt beim Speichern und Laden erhalten', () => {
  const { m, r } = zweistufig();
  r[1].lose = true;
  assert.equal(M.ausDatei(M.alsDatei(m)).modell.teile[1].lose, true);
});

test('Zusammenstecken: Räder kommen auf die andere Achse, besetzte Ebene → nächste freie', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0, true), b = M.neueAchse(m, 0, 0, true), c = M.neueAchse(m, 50, 0);
  const z1 = M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
  const z2 = M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 30, ebene: 1 });
  M.neuesMass(m, b.id, c.id);
  M.neuesMass(m, a.id, b.id);
  b.lager = 'holz';
  assert.equal(M.steckeAuf(m, b.id, a.id), true);
  assert.deepEqual(m.achsen.map(x => x.id), ['A1', 'A3']);
  assert.deepEqual([z1, z2].map(t => [t.achse, t.ebene]), [['A1', 1], ['A1', 2]]);
  assert.deepEqual(m.masse.map(x => [x.von, x.bis]), [['A1', 'A3']]);
  assert.equal(a.lager, 'holz');
});

test('Zusammenstecken wird abgelehnt: zu viele Räder oder doppeltes Zubehör', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 0, 0);
  for (const e of [1, 2, 3]) M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: e });
  const r = M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 20, ebene: 1 });
  const vorher = JSON.stringify(m);
  assert.equal(M.steckeAuf(m, b.id, a.id), false);
  assert.equal(JSON.stringify(m), vorher);
  M.entferne(m, [m.teile[2].id]);
  M.neuesTeil(m, 'kurbel', a.id, { ebene: 0 });
  M.neuesTeil(m, 'kurbel', b.id, { ebene: 0 });
  assert.equal(M.steckeAuf(m, b.id, a.id), false);
  assert.equal(r.achse, b.id);
});
