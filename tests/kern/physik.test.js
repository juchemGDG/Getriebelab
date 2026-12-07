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
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.omega[a], 30 * P.UPM);
  nah(e.omega[b], -15 * P.UPM);
});

test('Kurbel auf dem großen Rad: Abtrieb dreht doppelt so schnell (Antrieb und Abtrieb getauscht)', () => {
  const { m, a, b } = zweiRaeder();
  M.neuesTeil(m, 'kurbel', b, { ebene: 0, n: 30, richtung: -1, hebel: 3, kraft: 10 });
  nah(P.betrieb(m).omega[a], 60 * P.UPM);
});

test('Feststeller: blockiert mit Meldung', () => {
  const { m, a, b } = zweiRaeder();
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  M.neuesTeil(m, 'feststeller', b, { ebene: 0 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'blockiert');
  assert.match(e.meldung, /Feststeller F1/);
  nah(e.omega[a], 0);
});

const K = require('../../js/kern/kinematik.js');

test('Wirkungsgrad: 0,85 je Stirnradeingriff, zweistufig 0,85²', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), mitte = M.neueAchse(m, 30, 0), b = M.neueAchse(m, 30, 25);
  M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
  M.neuesTeil(m, 'stirnrad', mitte.id, { modul: 1, z: 40, ebene: 1 });
  M.neuesTeil(m, 'stirnrad', mitte.id, { modul: 1, z: 10, ebene: 2 });
  M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 2 });
  const eta = P.wirkungsgrade(K.loese(m, a.id), a.id);
  nah(eta[a.id], 1);
  nah(eta[mitte.id], 0.85);
  nah(eta[b.id], 0.85 * 0.85);
});

test('Momentbedarf: Last am langsamen Rad wird durch i und η geteilt', () => {
  const { m, a, b } = zweiRaeder();        // i = 2 (Abtrieb dreht halb so schnell)
  const kin = K.loese(m, a), eta = P.wirkungsgrade(kin, a);
  // Last 0,1 Nm am Abtrieb, die gegen die Drehung wirkt
  const s = 1, T = -0.1 * Math.sign(kin.c[b] * s);   // wirkt gegen die Bewegung
  nah(P.momentBedarf(kin, eta, [{ achse: b, T }], s), 0.1 / 2 / 0.85);
  // andersherum hilft die Last: Bedarf negativ, Verlust verringert die Hilfe
  nah(P.momentBedarf(kin, eta, [{ achse: b, T: -T }], s), -0.1 / 2 * 0.85);
});

test('Haltemoment: M_ab = M_an · i · η (G2 Aufgabe 11 ohne Lager)', () => {
  const { m, a, b } = zweiRaeder();
  const kin = K.loese(m, a), eta = P.wirkungsgrade(kin, a);
  nah(P.haltemoment(kin, eta, b, 0.2), 0.2 * 2 * 0.85);
});

// Getriebe 20 → 40 Zähne mit Kurbel auf dem kleinen Rad
function mitKurbel(kraft = 10) {
  const g = zweiRaeder();
  M.neuesTeil(g.m, 'kurbel', g.a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft });
  return g;
}

test('Kraftmesser am Abtrieb hält fest: F = F_Hand · r_K · i · η / r_Hebel', () => {
  const { m, b } = mitKurbel(10);
  M.neuesTeil(m, 'kraftmesser', b, { ebene: 0, hebel: 10, bereich: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'gehalten');
  nah(e.kraefte.KM1, 10 * 0.03 * 2 * 0.85 / 0.1);   // 5,1 N
  nah(e.omega[b], 0);
});

test('Kraftmesser auf der Antriebsachse misst das Antriebsmoment (G2 Aufgabe 6)', () => {
  const { m, a } = mitKurbel(10);
  M.neuesTeil(m, 'kraftmesser', a, { ebene: 0, hebel: 5, bereich: 10 });
  nah(P.betrieb(m).kraefte.KM1, 10 * 0.03 / 0.05);   // 6 N
});

test('Gewicht heben: läuft, wenn die Kurbelkraft reicht, sonst zu schwach', () => {
  let g = mitKurbel(10);
  M.neuesTeil(g.m, 'seiltrommel', g.b, { ebene: 0, radius: 10, masse: 500 });
  let e = P.betrieb(g.m);
  assert.equal(e.zustand, 'laeuft');
  const T = 0.5 * P.ORTSFAKTOR * 0.01;
  nah(e.momentBedarf, T * 0.5 / 0.85);            // Abtrieb dreht gegen den Uhrzeigersinn → hebt
  g = mitKurbel(0.5);                               // 0,5 N · 3 cm = 0,015 Nm < 0,0289 Nm
  M.neuesTeil(g.m, 'seiltrommel', g.b, { ebene: 0, radius: 10, masse: 500 });
  e = P.betrieb(g.m);
  assert.equal(e.zustand, 'zu-schwach');
  nah(e.omega[g.a], 0);
});

test('Gewicht am Boden ist keine Last mehr', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'seiltrommel', a.id, { ebene: 0, radius: 10, masse: 100 });
  assert.equal(P.lasten(m, {}).length, 1);
  const unten = (P.SEIL_BODEN - P.SEIL_START) / 10 + 0.1;   // so weit abgewickelt, dass das Gewicht aufliegt
  assert.equal(P.lasten(m, { [a.id]: unten }).length, 0);
});

test('Ohne Antrieb: Kraftmesser hält ein Gewicht (Schnurmethode, G2 Aufgabe 8)', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'seiltrommel', a.id, { ebene: 0, radius: 4, masse: 16 });
  M.neuesTeil(m, 'kraftmesser', a.id, { ebene: 0, hebel: 1, bereich: 1 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'gehalten');
  nah(e.kraefte.KM1, 0.016 * P.ORTSFAKTOR * 0.004 / 0.01);
});
