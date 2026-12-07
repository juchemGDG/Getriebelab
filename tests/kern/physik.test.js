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

test('Kraftmesser am Abtrieb hält fest: F = F_Hand · r_K · i / r_Hebel (im Stillstand ohne η)', () => {
  const { m, b } = mitKurbel(10);
  M.neuesTeil(m, 'kraftmesser', b, { ebene: 0, hebel: 10, bereich: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'gehalten');
  nah(e.kraefte.KM1, 10 * 0.03 * 2 / 0.1);   // 6 N – nichts dreht sich, also keine Reibungsverluste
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

// Motor auf dem kleinen Rad
function mitMotor(art = 'motor', spannung = 3, an = true) {
  const g = zweiRaeder();
  M.neuesTeil(g.m, 'motor', g.a, { ebene: 4, art, spannung, richtung: 1, an });
  return g;
}

test('Motor ohne Last läuft mit Leerlaufdrehzahl; doppelte Spannung, doppelte Drehzahl', () => {
  let { m, a, b } = mitMotor('motor', 3);
  let e = P.betrieb(m);
  nah(e.omega[a], 6000 * P.UPM);
  nah(e.omega[b], -3000 * P.UPM);
  ({ m, a } = mitMotor('motor', 6));
  nah(P.betrieb(m).omega[a], 12000 * P.UPM);
});

test('Motorkennlinie: halbes Anhaltemoment → halbe Leerlaufdrehzahl', () => {
  const { m, a, b } = mitMotor('gm12');
  const k = P.motorKennwerte(m.teile[2]);
  // Gewicht so wählen, dass der Bedarf am Motor genau M0/2 ist (Abtrieb i = 2, η = 0,85)
  const T = (k.M0 / 2) * 0.85 * 2;
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 10, masse: T / (P.ORTSFAKTOR * 0.01) * 1000 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.drehzahlAntrieb, k.n0 / 2, 1e-6);
});

test('Getriebemotor 11,6:1 liefert etwa 0,05 Nm Anhaltemoment (G2 Lösung 6)', () => {
  const { m, a } = mitMotor('gm12');
  M.neuesTeil(m, 'kraftmesser', a, { ebene: 0, hebel: 10, bereich: 1 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'gehalten');
  assert.ok(Math.abs(e.kraefte.KM1 * 0.1 - 0.05) < 0.01);
});

test('Zu schwacher Motor bleibt stehen', () => {
  const { m, b } = mitMotor('motor');
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 20, masse: 1000 });
  assert.equal(P.betrieb(m).zustand, 'zu-schwach');
});

test('Motor aus: Gewicht sinkt (Getriebe läuft rückwärts), Feststeller hält es', () => {
  let { m, a, b } = mitMotor('motor', 3, false);
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 10, masse: 50 });
  let e = P.betrieb(m);
  assert.equal(e.zustand, 'sinkt');
  nah(e.omega[b], P.SINKGESCHWINDIGKEIT / 10);   // im Uhrzeigersinn = Seil wird länger
  nah(e.omega[a], -2 * P.SINKGESCHWINDIGKEIT / 10);
  M.neuesTeil(m, 'feststeller', a, { ebene: 0 });
  assert.equal(P.betrieb(m).zustand, 'steht');
});

test('Zwei getrennte Aufbauten mit je einem Motor laufen beide (G2 Aufgabe 1 nebeneinander)', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0, true), b = M.neueAchse(m, 100, 0, true);
  M.neuesTeil(m, 'motor', a.id, { ebene: 4, art: 'motor', spannung: 3, richtung: 1, an: true });
  M.neuesTeil(m, 'motor', b.id, { ebene: 4, art: 'gm12', spannung: 3, richtung: 1, an: true });
  const e = P.betrieb(m);
  nah(e.omega[a.id], 6000 * P.UPM);
  nah(e.omega[b.id], 6000 / 11.6 * P.UPM);
  assert.equal(e.meldung, '');
});

test('Zwei Antriebe im selben Getriebe: der zweite zählt nicht', () => {
  const { m, a, b } = mitKurbel();
  M.neuesTeil(m, 'motor', b, { ebene: 4, art: 'motor', spannung: 3, richtung: 1, an: true });
  const e = P.betrieb(m);
  assert.match(e.meldung, /MO1 treibt dasselbe Getriebe/);
  nah(e.omega[a], 30 * P.UPM);
});

test('Getrennter Aufbau ohne Antrieb: Gewicht sinkt, während das andere Getriebe läuft', () => {
  const { m, a } = mitKurbel();
  const c = M.neueAchse(m, 200, 0, true);
  M.neuesTeil(m, 'seiltrommel', c.id, { ebene: 0, radius: 10, masse: 100 });
  const e = P.betrieb(m);
  nah(e.omega[a], 30 * P.UPM);
  nah(e.omega[c.id], P.SINKGESCHWINDIGKEIT / 10);
  assert.match(e.meldung, /S1 sinkt/);
});

test('Gewicht am Boden zählt auch beim Antrieb nicht als Last', () => {
  const g = mitKurbel(0.1);
  M.neuesTeil(g.m, 'seiltrommel', g.b, { ebene: 0, radius: 10, masse: 5000 });
  assert.equal(P.betrieb(g.m).zustand, 'zu-schwach');
  const unten = (P.SEIL_BODEN - P.SEIL_START) / 10 + 0.1;
  assert.equal(P.betrieb(g.m, { drehwinkel: { [g.b]: unten } }).zustand, 'laeuft');
});

test('Linienachse: Kurbeldrehsinn gilt von außen auf das nähere Achsende gesehen', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0, true, 'h', 80);
  const k = M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, pos: -40, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  assert.equal(P.drehsinn(m, k), 1);
  nah(P.betrieb(m).omega[a.id], 30 * P.UPM);
  k.pos = 40;   // am anderen Ende: gleiche Handbewegung, entgegengesetzte Drehung um die Achse
  assert.equal(P.drehsinn(m, k), -1);
  nah(P.betrieb(m).omega[a.id], -30 * P.UPM);
});

test('Linienachse liegt vor den Rädern und stößt nicht an', () => {
  const { m, a } = zweiRaeder();
  M.neueAchse(m, 0, 5, true, 'h', 80);   // quer über Rad Z1
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  assert.equal(P.betrieb(m).zustand, 'laeuft');
});

/* Schneckengetriebe: waagrechte Achse A1 mit Schnecke, Schneckenrad Z1 (z) darunter auf A2 */
function schneckengetriebe(z = 20, lage = 'h') {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0, true, lage, 80);
  const sn = M.neuesTeil(m, 'schnecke', a.id, { pos: 0, modul: 1, gaenge: 1, ebene: 1 });
  const d = (10 + z) / 2;
  const b = M.neueAchse(m, lage === 'h' ? 0 : d, lage === 'h' ? d : 0);
  M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z, ebene: 1 });
  return { m, a: a.id, b: b.id, sn };
}

test('Schnecke: eine Umdrehung der Schnecke dreht das Rad um einen Zahn weiter', () => {
  for (const lage of ['h', 'v']) {
    const { m, a, b } = schneckengetriebe(40, lage);
    M.neuesTeil(m, 'kurbel', a, { ebene: 0, pos: -40, n: 120, richtung: 1, hebel: 3, kraft: 10 });
    const e = P.betrieb(m);
    assert.equal(e.zustand, 'laeuft');
    nah(Math.abs(e.omega[b]), 3 * P.UPM);   // 120 / 40
  }
  // Rad oben statt unten: dreht andersherum
  const unten = schneckengetriebe(20), oben = schneckengetriebe(20);
  M.finde(oben.m, oben.b).y = -15;
  for (const x of [unten, oben]) M.neuesTeil(x.m, 'kurbel', x.a, { ebene: 0, pos: -40, n: 60, richtung: 1, hebel: 3, kraft: 10 });
  nah(P.betrieb(unten.m).omega[unten.b], -P.betrieb(oben.m).omega[oben.b]);
  // Rechtsgewinde: dreht die Schnecke positiv um +x, wandern die Zähne nach links –
  // beim Rad unter der Schnecke läuft der obere Rand nach links, also gegen den Uhrzeigersinn
  assert.ok(P.betrieb(unten.m).omega[unten.b] < 0);
});

test('Schnecke zweigängig: doppelt so schnell; Wirkungsgrad 0,6', () => {
  const { m, a, b, sn } = schneckengetriebe(20);
  sn.gaenge = 2;
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, pos: -40, n: 60, richtung: 1, hebel: 3, kraft: 10 });
  const e = P.betrieb(m);
  nah(Math.abs(e.omega[b]), 6 * P.UPM);
  nah(e.eta[b], 0.6);
});

test('Selbsthemmung: Das Schneckenrad kann die Schnecke nicht antreiben', () => {
  const { m, b } = schneckengetriebe(20);
  M.neuesTeil(m, 'kurbel', b, { ebene: 0, n: 10, richtung: 1, hebel: 3, kraft: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'blockiert');
  assert.match(e.meldung, /Selbsthemmung/);
});

test('Selbsthemmung: Gewicht am Schneckenrad sinkt nicht, auch bei ausgeschaltetem Motor', () => {
  const { m, a, b } = schneckengetriebe(20);
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 10, masse: 500 });
  let e = P.betrieb(m);
  assert.equal(e.zustand, 'steht');
  assert.match(e.meldung, /Schnecke SN1 hält das Gewicht/);
  assert.equal(e.omega[b], 0);
  M.neuesTeil(m, 'motor', a, { ebene: 4, pos: -40, art: 'motor', spannung: 3, richtung: 1, an: false });
  e = P.betrieb(m);
  assert.equal(e.zustand, 'steht');
});

test('Schnecke hebt eine Last: Bedarf mit Wirkungsgrad 0,6; Absenken braucht kein Gegenmoment', () => {
  const { m, a, b } = schneckengetriebe(20);
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 10, masse: 1000 });
  const k = M.neuesTeil(m, 'kurbel', a, { ebene: 0, pos: -40, n: 60, richtung: 1, hebel: 3, kraft: 10 });
  const T = 1 * P.ORTSFAKTOR * 0.01;
  let e = P.betrieb(m);
  const hebt = e.omega[b] < 0;   // Rad gegen den Uhrzeigersinn → Seil wird aufgewickelt
  assert.ok(hebt);
  nah(e.momentBedarf, T / 20 / 0.6, 1e-12);
  k.richtung = -1;               // senken: das Gewicht schiebt nicht über die Schnecke zurück
  e = P.betrieb(m);
  nah(e.momentBedarf, 0);
});

/* Kegelradgetriebe: Antriebsrad K auf Achse A1 aus dem Bild, Linienachsen rechts (und links) */
function kegelgetriebe({ z1 = 20, z2 = 20, links = false } = {}) {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'kegelrad', a.id, { modul: 1, z: z1, ebene: 1 });
  const r = z1 / 2;
  const b = M.neueAchse(m, r + 30, 0, true, 'h', 60);   // linkes Ende bei r
  M.neuesTeil(m, 'kegelrad', b.id, { modul: 1, z: z2, ebene: 1, pos: -30, seite: -1 });
  let c = null;
  if (links) {
    c = M.neueAchse(m, -r - 30, 0, true, 'h', 60);
    M.neuesTeil(m, 'kegelrad', c.id, { modul: 1, z: z2, ebene: 1, pos: 30, seite: 1 });
  }
  return { m, a: a.id, b: b.id, c: c && c.id };
}

test('Kegelrad: Drehzahl im Verhältnis der Zähnezahlen, Wirkungsgrad 0,85', () => {
  const { m, a, b } = kegelgetriebe({ z1: 40, z2: 20 });
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(Math.abs(e.omega[b]), 60 * P.UPM);
  nah(e.eta[b], 0.85);
});

test('Kegelrad mit zwei Abtrieben: beide gleich schnell, gegenläufig', () => {
  const { m, a, b, c } = kegelgetriebe({ links: true });
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.omega[b], -e.omega[c]);
  nah(Math.abs(e.omega[b]), 30 * P.UPM);
  // Antrieb und Abtrieb tauschen geht beim Kegelrad (keine Selbsthemmung)
  const m2 = kegelgetriebe().m;
  M.neuesTeil(m2, 'kurbel', 'A2', { ebene: 0, pos: 30, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  assert.equal(P.betrieb(m2).zustand, 'laeuft');
});

test('Zwei Kegelräder auf derselben Linienachse zu beiden Seiten: blockiert', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'kegelrad', a.id, { modul: 1, z: 20, ebene: 1 });
  const b = M.neueAchse(m, 0, 0, true, 'h', 80);
  M.neuesTeil(m, 'kegelrad', b.id, { modul: 1, z: 20, ebene: 1, pos: 10, seite: -1 });
  M.neuesTeil(m, 'kegelrad', b.id, { modul: 1, z: 20, ebene: 1, pos: -10, seite: 1 });
  M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  assert.equal(P.betrieb(m).zustand, 'blockiert');
});

/* Zahnstange waagrecht (Zähne oben), Ritzel z = 20 (r = 10) darüber */
function zahnstangengetriebe(lage = 'h', ende = 'frei') {
  const m = M.neuesModell();
  const f = M.neueAchse(m, 0, 0, false, lage, 160);
  f.schub = true;
  const zs = M.neuesTeil(m, 'zahnstange', f.id, { modul: 1, laenge: 100, ebene: 1, pos: 0, seite: -1, ende, richtung: 1, v: 10, kraft: 10, masse: 100, bereich: 10 });
  const a = M.neueAchse(m, lage === 'h' ? 0 : -10, lage === 'h' ? -10 : 0);
  M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
  return { m, f: f.id, a: a.id, zs };
}

test('Zahnstange: eine Umdrehung des Ritzels schiebt die Stange um den Teilkreisumfang', () => {
  const { m, f, a } = zahnstangengetriebe();
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 60, richtung: 1, hebel: 3, kraft: 10 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  // 60 U/min = 1 U/s, Umfang π·20 mm; Ritzel oben im Uhrzeigersinn → unten (an der Stange) nach links
  nah(e.omega[f], -Math.PI * 20, 1e-9);
});

test('Zahnstange von Hand geschoben dreht das Ritzel (Antrieb und Abtrieb tauschen)', () => {
  const { m, a } = zahnstangengetriebe('h', 'hand');
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(Math.abs(e.omega[a]), 10 / 10);   // 10 mm/s an r = 10 mm → 1 rad/s
});

test('Kraftmesser an der Zahnstange misst die Schubkraft: F = M / r (im Stillstand ohne η)', () => {
  const { m, a } = zahnstangengetriebe('h', 'kraftmesser');
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 5, kraft: 2 });   // 0,1 Nm
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'gehalten');
  nah(e.kraefte.ZS1, 0.1 / 0.01, 1e-9);
});

test('Senkrechte Zahnstange mit Gewicht: sinkt ohne Antrieb, wird mit Kurbel gehoben', () => {
  const { m, f, a } = zahnstangengetriebe('v', 'gewicht');
  let e = P.betrieb(m);
  assert.equal(e.zustand, 'sinkt');
  nah(e.omega[f], P.SINKGESCHWINDIGKEIT);
  const k = M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  e = P.betrieb(m);
  const hoch = e.omega[f] < 0;
  k.richtung = hoch ? 1 : -1;
  e = P.betrieb(m);
  assert.ok(e.omega[f] < 0);
  nah(e.momentBedarf, 0.1 * P.ORTSFAKTOR * 0.01 / 0.85, 1e-12);   // F · r / η
});

test('Zahnstange am Ende: Ritzel läuft von der Stange oder Stange aus der Führung', () => {
  const { m, f, zs } = zahnstangengetriebe();
  assert.equal(P.zahnstangeAmEnde(m, zs, { [f]: 0 }), false);
  assert.equal(P.zahnstangeAmEnde(m, zs, { [f]: 49 }), false);
  assert.equal(P.zahnstangeAmEnde(m, zs, { [f]: -51 }), true);
});

/* Riemengetriebe: Scheiben d1 auf A1 (Antrieb) und d2 auf A2, 60 mm auseinander */
function riemengetriebe({ d1 = 20, d2 = 40, gekreuzt = false, spannung = 'mittel' } = {}) {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 60, 0);
  const r1 = M.neuesTeil(m, 'riemenscheibe', a.id, { d: d1, ebene: 1 });
  const r2 = M.neuesTeil(m, 'riemenscheibe', b.id, { d: d2, ebene: 1 });
  const rm = M.neuesZugmittel(m, 'riemen', r1.id, r2.id, { gekreuzt, spannung });
  return { m, a: a.id, b: b.id, rm };
}

test('Riemen: offen gleichsinnig, gekreuzt gegensinnig; Drehzahl im Verhältnis der Durchmesser (G2 Aufgabe 3)', () => {
  for (const gekreuzt of [false, true]) {
    const { m, a, b } = riemengetriebe({ gekreuzt });
    M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
    const e = P.betrieb(m);
    assert.equal(e.zustand, 'laeuft');
    nah(e.omega[b], (gekreuzt ? -15 : 15) * P.UPM);
    nah(e.eta[b], 0.8);
  }
});

test('Riemen: Scheiben in verschiedenen Ebenen oder zu nah – keine Verbindung', () => {
  const { m, b } = riemengetriebe();
  m.teile[1].ebene = 2;
  M.neuesTeil(m, 'kurbel', 'A1', { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  assert.equal(P.betrieb(m).omega[b], 0);
  const K = require('../../js/kern/kinematik.js');
  assert.equal(K.zugmittelPruefen(m)[0].art, 'ebene');
  m.teile[1].ebene = 1; M.finde(m, b).x = 25;
  assert.equal(K.zugmittelPruefen(m)[0].art, 'zu-eng');
});

test('Schlupf: Last zu schwer für den Riemen – Antrieb dreht weiter, Abtrieb bleibt, Gewicht sinkt nicht ganz', () => {
  // 100 g an r = 10 mm: 0,0098 Nm an A2 (r = 20 mm) → Riemenkraft 0,49 N / 0,8 … reicht bei „locker“ (2 N)
  let { m, a, b } = riemengetriebe({ spannung: 'locker' });
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 10, masse: 100 });
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: -1, hebel: 3, kraft: 10 });
  let e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  assert.ok(e.omega[b] < 0);   // hebt
  assert.deepEqual(e.schlupf, []);
  // 1 kg: 0,098 Nm an A2 → 4,9 N > 2 N → rutscht; das Gewicht ist schwerer als die Reibung hält → sinkt
  m.teile[2].masse = 1000;
  e = P.betrieb(m);
  assert.deepEqual(e.schlupf, ['RM1']);
  assert.match(e.meldung, /Riemen RM1 rutscht durch/);
  nah(e.omega[a], -30 * P.UPM);
  assert.ok(e.omega[b] > 0);   // sinkt
  // straffer Riemen (15 N) hält das Kilo
  ({ m, a, b } = riemengetriebe({ spannung: 'straff' }));
  M.neuesTeil(m, 'seiltrommel', b, { ebene: 0, radius: 10, masse: 1000 });
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: -1, hebel: 3, kraft: 50 });
  e = P.betrieb(m);
  assert.deepEqual(e.schlupf, []);
  assert.ok(e.omega[b] < 0);
});

test('Schlupf: Kraftmesser hinter dem Riemen misst höchstens die Reibung', () => {
  const { m, a, b } = riemengetriebe({ d1: 20, d2: 20, spannung: 'mittel' });
  M.neuesTeil(m, 'kurbel', a, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });   // 0,3 Nm → 30 N im Riemen
  M.neuesTeil(m, 'kraftmesser', b, { ebene: 0, hebel: 10, bereich: 10 });
  const e = P.betrieb(m);
  assert.match(e.meldung, /rutscht durch/);
  nah(e.kraefte.KM1, 5 * 0.01 / 0.1);   // 5 N · 1 cm / 10 cm
  nah(e.omega[a], 30 * P.UPM);
  // schwache Kurbel: kein Schlupf, Kraftmesser misst M / Hebel (Stillstand: ohne η)
  m.teile.find(t => t.typ === 'kurbel').kraft = 1;   // 0,03 Nm → 3 N im Riemen
  const e2 = P.betrieb(m);
  assert.equal(e2.zustand, 'gehalten');
  nah(e2.kraefte.KM1, 0.03 / 0.1);
});

test('Riemen löschen: mit einer Scheibe verschwindet auch der Riemen', () => {
  const { m } = riemengetriebe();
  M.entferne(m, ['R1']);
  assert.deepEqual(m.zugmittel, []);
});

test('Schnurmethode: Faden auf der Motorwelle, Kraftmesser misst F = M / r (G2 Aufgaben 7, 8)', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'motor', a.id, { ebene: 4, art: 'motor', spannung: 3, richtung: 1, an: true });
  M.neuesTeil(m, 'seiltrommel', a.id, { ebene: 0, radius: 1.5, ende: 'kraftmesser', bereich: 10, masse: 100 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'gehalten');
  nah(e.kraefte.S1, P.MOTOREN.motor.M0 / 0.0015, 1e-9);
  // mit Gewicht statt Kraftmesser: so viel Sand, dass der Motor gerade stehen bleibt
  const s1 = m.teile.find(t => t.id === 'S1');
  s1.ende = 'gewicht';
  s1.masse = P.MOTOREN.motor.M0 / 0.0015 / P.ORTSFAKTOR * 1000 + 1;
  M.finde(m, 'MO1').richtung = -1;   // hebt
  assert.equal(P.betrieb(m).zustand, 'zu-schwach');
});

test('Kette: gleichsinnig, Drehzahl im Verhältnis der Zähnezahlen, rutscht nicht', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 80, 0);
  const k1 = M.neuesTeil(m, 'kettenrad', a.id, { z: 15, ebene: 1 });
  const k2 = M.neuesTeil(m, 'kettenrad', b.id, { z: 30, ebene: 1 });
  M.neuesZugmittel(m, 'kette', k1.id, k2.id, { gekreuzt: false });
  M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 50 });
  M.neuesTeil(m, 'seiltrommel', b.id, { ebene: 0, radius: 10, masse: 3000 });
  const e = P.betrieb(m);
  nah(Math.abs(e.omega[b.id]), 15 * P.UPM);
  assert.equal(e.eta[b.id], 0.9);
  assert.deepEqual(e.schlupf, []);
});

test('Reibräder: gegensinnig wie Stirnräder; zu weit kein Kontakt, zu eng klemmt; rutschen bei großer Last', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
  M.neuesTeil(m, 'reibrad', a.id, { d: 20, ebene: 1 });
  M.neuesTeil(m, 'reibrad', b.id, { d: 40, ebene: 1 });
  M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  let e = P.betrieb(m);
  nah(e.omega[b.id], -15 * P.UPM);
  b.x = 31; assert.equal(P.betrieb(m).omega[b.id], 0);
  b.x = 29; assert.equal(P.betrieb(m).zustand, 'blockiert');
  b.x = 30;
  M.neuesTeil(m, 'seiltrommel', b.id, { ebene: 0, radius: 20, masse: 1000 });   // 0,196 Nm an r = 20 mm → 9,8 N > 5 N
  e = P.betrieb(m);
  assert.match(e.meldung, /Reibräder RR1 und RR2 rutschen durch/);
});

/* Planetengetriebe: Sonne z = 20 (A1), Steg (A2), Planet z = 20 (A3 auf dem Steg), Hohlrad z = 60 (A4) */
function planetengetriebe() {
  const m = M.neuesModell();
  const a1 = M.neueAchse(m, 0, 0), a2 = M.neueAchse(m, 0, 0), a4 = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'stirnrad', a1.id, { modul: 1, z: 20, ebene: 1 });
  const st = M.neuesTeil(m, 'steg', a2.id, { ebene: 3.5 });
  const a3 = M.neueAchse(m, 20, 0);
  a3.steg = st.id;
  M.neuesTeil(m, 'stirnrad', a3.id, { modul: 1, z: 20, ebene: 1 });
  M.neuesTeil(m, 'hohlrad', a4.id, { modul: 1, z: 60, ebene: 1 });
  return { m, sonne: a1.id, steg: a2.id, planet: a3.id, hohlrad: a4.id };
}
const kurbel30 = (m, achse) => M.neuesTeil(m, 'kurbel', achse, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 50 });

test('Planetengetriebe: ohne Festhalten nicht eindeutig', () => {
  const { m, sonne } = planetengetriebe();
  kurbel30(m, sonne);
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'unbestimmt');
});

test('Planetengetriebe: Hohlrad fest, Sonne treibt → Steg 1 : (1 + zH/zS) gleichsinnig', () => {
  const { m, sonne, steg, hohlrad, planet } = planetengetriebe();
  kurbel30(m, sonne);
  M.neuesTeil(m, 'feststeller', hohlrad, { ebene: 0 });
  const e = P.betrieb(m);
  assert.equal(e.zustand, 'laeuft');
  nah(e.omega[steg], 7.5 * P.UPM);
  nah(e.omega[hohlrad], 0);
  // Planet dreht relativ zum Steg rückwärts: ωP − ωS = −(ωSonne − ωS)·zS/zP
  nah(e.omega[planet] - e.omega[steg], -(30 - 7.5) * P.UPM);
});

test('Planetengetriebe: Steg fest → Hohlrad gegensinnig zS/zH; Sonne fest, Steg treibt → Hohlrad schneller', () => {
  let { m, sonne, steg, hohlrad } = planetengetriebe();
  kurbel30(m, sonne);
  M.neuesTeil(m, 'feststeller', steg, { ebene: 0 });
  nah(P.betrieb(m).omega[hohlrad], -10 * P.UPM);
  ({ m, sonne, steg, hohlrad } = planetengetriebe());
  kurbel30(m, steg);
  M.neuesTeil(m, 'feststeller', sonne, { ebene: 0 });
  nah(P.betrieb(m).omega[hohlrad], 40 * P.UPM);
});

test('Planet mit falscher Größe greift nicht ins Hohlrad', () => {
  const { m } = planetengetriebe();
  const K = require('../../js/kern/kinematik.js');
  m.teile.find(t => t.typ === 'hohlrad').z = 70;
  assert.ok(!K.eingriffe(m).some(e => e.paar === 'hohlrad' && e.art === 'greift'));
});

test('Ohne Verluste (reibung: ideal): Gewicht heben braucht nur T · i, Selbsthemmung bleibt', () => {
  const g = mitKurbel(10);
  g.m.reibung = 'ideal';
  M.neuesTeil(g.m, 'seiltrommel', g.b, { ebene: 0, radius: 10, masse: 500 });
  const T = 0.5 * P.ORTSFAKTOR * 0.01;
  nah(P.betrieb(g.m).momentBedarf, T * 0.5);
  assert.equal(K.wirkungsgrad(g.m, 'schnecke'), 1);
  assert.equal(K.wirkungsgrad(M.neuesModell(), 'hohlrad'), 0.85);
});

test('Lager: Gleitlager (0,9) und Holz (0,8) je Achse im Kraftfluss; ideal ohne Verluste', () => {
  const g = mitKurbel(10);
  M.neuesTeil(g.m, 'seiltrommel', g.b, { ebene: 0, radius: 10, masse: 500 });
  const T = 0.5 * P.ORTSFAKTOR * 0.01;
  M.finde(g.m, g.a).lager = 'gleit';
  M.finde(g.m, g.b).lager = 'holz';
  nah(P.betrieb(g.m).momentBedarf, T * 0.5 / (0.9 * 0.85 * 0.8));
  g.m.reibung = 'ideal';
  nah(P.betrieb(g.m).momentBedarf, T * 0.5);
  // im Stillstand (Kraftmesser hält fest) zählen auch die Lager nicht
  g.m.reibung = 'real';
  g.m.teile = g.m.teile.filter(t => t.typ !== 'seiltrommel');
  M.neuesTeil(g.m, 'kraftmesser', g.b, { ebene: 0, hebel: 10, bereich: 10 });
  nah(P.betrieb(g.m).kraefte.KM1, 10 * 0.03 * 2 / 0.1);
});
