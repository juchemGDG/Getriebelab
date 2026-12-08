// Rechenkern: Geometrie der Stirnräder (Werte wie im LernBaustein Getriebe 1)
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../../js/kern/geometrie.js');

const nah = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('Zähnezahlen sind Vielfache von 5, Moduln 1 und 2', () => {
  assert.ok(G.ZAHNZAHLEN.every(z => z % 5 === 0));
  assert.deepEqual(G.MODULE, [1, 2]);
});

test('Teil-, Kopf- und Fußkreis', () => {
  assert.equal(G.teilkreis(0.5, 30), 15);   // G1 Aufgabe 6a
  assert.equal(G.teilkreis(2, 20), 40);
  assert.equal(G.kopfkreis(1, 20), 22);
  assert.equal(G.fusskreis(1, 20), 17.5);
});

test('Achsabstand: halbe Summe der Teilkreisdurchmesser', () => {
  assert.equal(G.achsabstand(20, 40), 30);  // G1 Aufgabe 4
  assert.equal(G.achsabstand(22, 43), 32.5);
});

test('Eingriff: greift, zu eng, zu weit, kein Kontakt', () => {
  const r1 = { x: 0, y: 0, m: 1, z: 20 };
  assert.equal(G.eingriff(r1, { x: 30, y: 0, m: 1, z: 40 }).art, 'greift');
  assert.equal(G.eingriff(r1, { x: 0, y: 30.1, m: 1, z: 40 }).art, 'greift');
  assert.equal(G.eingriff(r1, { x: 28, y: 0, m: 1, z: 40 }).art, 'zu-eng');
  assert.equal(G.eingriff(r1, { x: 31, y: 0, m: 1, z: 40 }).art, 'zu-weit');
  assert.equal(G.eingriff(r1, { x: 40, y: 0, m: 1, z: 40 }).art, 'keiner');
  const e = G.eingriff(r1, { x: 30, y: 0, m: 1, z: 40 });
  nah(e.soll, 30);
  nah(e.punkt.x, 10);   // Teilkreise berühren sich bei x = r1 = 10
});

test('Eingriff: verschiedene Moduln passen nicht zusammen (G1 Aufgabe 6b)', () => {
  // beide Teilkreise 30 mm, aber Modul 2 (15 Zähne) gegen Modul 1 (30 Zähne)
  const e = G.eingriff({ x: 0, y: 0, m: 2, z: 15 }, { x: 30, y: 0, m: 1, z: 30 });
  assert.equal(e.art, 'modul');
});

test('Rad stößt an eine fremde Welle, wenn sein Kopfkreis (plus Wellenradius) sie erreicht', () => {
  const rad = { x: 0, y: 0, m: 1, z: 40 };   // Kopfkreisradius 21 mm
  assert.equal(G.stoesstAnAchse(rad, { x: 22, y: 0 }), true);
  assert.equal(G.stoesstAnAchse(rad, { x: 23.5, y: 0 }), false);
});

test('Zahnradpfad hat z Zähne (6 Punkte je Zahn)', () => {
  const p = G.zahnradPfad(1, 20);
  assert.equal(p.split(' L ').length, 20 * 6);
  assert.ok(p.startsWith('M ') && p.endsWith(' Z'));
});

test('Phase: Zahn von Rad 1 trifft auf eine Lücke von Rad 2', () => {
  const c1 = { x: 0, y: 0 }, c2 = { x: 30, y: 0 };
  for (const phi1 of [0, 0.1, 1, -2]) {
    const phi2 = G.phaseImEingriff(phi1, 20, c1, c2, 40);
    const tau1 = 2 * Math.PI / 20, tau2 = 2 * Math.PI / 40;
    // Lage am Berührpunkt in Zahnteilungen (0 = Zahnmitte, 0,5 = Lückenmitte)
    const lage = (winkel, phi, tau) => (((winkel - phi) / tau) % 1 + 1) % 1;
    const u1 = lage(0, phi1, tau1), u2 = lage(Math.PI, phi2, tau2);
    nah((u1 + u2) % 1, 0.5, 1e-9);
  }
});

test('Phase: nächste passende Lage, damit das Rad beim Drehen nicht um ganze Zähne zurückspringt', () => {
  const tau = 2 * Math.PI / 40;
  nah(G.naechstePhase(0.1, 0.1 + 7 * tau + 0.2 * tau, 40), 0.1 + 7 * tau, 1e-9);
  nah(G.naechstePhase(0.1, 0.1 - 3 * tau - 0.4 * tau, 40), 0.1 - 3 * tau, 1e-9);
  // Getriebe dreht weiter: das Rad folgt der Drehung über viele Zähne
  const c1 = { x: 0, y: 0 }, c2 = { x: 30, y: 0 };
  let ist2 = G.phaseImEingriff(0, 20, c1, c2, 40);
  for (let phi1 = 0; phi1 <= 6; phi1 += 0.05) {
    ist2 = G.naechstePhase(G.phaseImEingriff(phi1, 20, c1, c2, 40), ist2 - 0.025, 40);
  }
  nah(ist2 - G.phaseImEingriff(0, 20, c1, c2, 40), -3, 0.05);   // halbe Drehung zurück
});

test('Einrasten auf einen Kreis und auf den Schnittpunkt zweier Kreise', () => {
  const k1 = { x: 0, y: 0, r: 30 }, k2 = { x: 50, y: 0, r: 30 };
  const p = G.fangeAufKreise({ x: 31, y: 1 }, [k1], 3);
  nah(Math.hypot(p.x, p.y), 30);
  assert.equal(G.fangeAufKreise({ x: 40, y: 0 }, [k1], 3), null);
  // nahe beider Kreise: Schnittpunkt (25 | ±16,58)
  const s = G.fangeAufKreise({ x: 25, y: 18 }, [k1, k2], 3);
  nah(s.x, 25);
  nah(s.y, Math.sqrt(900 - 625));
});

test('Linienachsen: Endpunkte, Punkt auf der Achse, Lage eines Punktes', () => {
  const h = { x: 10, y: 20, lage: 'h', laenge: 60 }, v = { x: 0, y: 0, lage: 'v', laenge: 40 };
  assert.ok(G.istLinie(h) && G.istLinie(v) && !G.istLinie({ x: 0, y: 0 }));
  assert.deepEqual(G.linie(h).a, { x: -20, y: 20 });
  assert.deepEqual(G.linie(v).b, { x: 0, y: 20 });
  assert.deepEqual(G.linie(h).punkt(5, 3), { x: 15, y: 23 });
  const p = G.aufLinie(h, { x: 25, y: 18 });
  nah(p.pos, 15); nah(p.abstand, 2); nah(p.quer, -2);
  nah(G.aufLinie(h, { x: 60, y: 20 }).pos, 30);    // begrenzt aufs Achsende
  nah(G.aufLinie(h, { x: 60, y: 20 }).abstand, 20);
  nah(G.aufLinie(v, { x: 3, y: -10 }).pos, -10);
});

test('Schnecke: Teilkreis 10 mm je Modul; Eingriff mit dem Schneckenrad', () => {
  assert.equal(G.schnecke.teilkreis(1), 10);   // blaue NwT-Schnecke (LernBaustein Getriebe 1)
  const achse = { x: 0, y: 0, lage: 'h', laenge: 80 };
  const s = { achse, pos: 0, m: 1 };
  const e = G.schneckenEingriff(s, { x: 0, y: 15, m: 1, z: 20 });   // (10 + 20) / 2 = 15
  assert.equal(e.art, 'greift');
  assert.equal(e.seite, 1);
  nah(e.punkt.y, 5);
  assert.equal(G.schneckenEingriff(s, { x: 3, y: -15, m: 1, z: 20 }).seite, -1);
  assert.equal(G.schneckenEingriff(s, { x: 0, y: 13, m: 1, z: 20 }).art, 'zu-eng');
  assert.equal(G.schneckenEingriff(s, { x: 0, y: 16, m: 1, z: 20 }).art, 'zu-weit');
  assert.equal(G.schneckenEingriff(s, { x: 0, y: 25, m: 2, z: 20 }).art, 'modul');
  assert.equal(G.schneckenEingriff(s, { x: 15, y: 15, m: 1, z: 20 }).art, 'keiner');   // neben der Schnecke
  assert.equal(G.schneckenEingriff({ achse, pos: 15, m: 1 }, { x: 15, y: 15, m: 1, z: 20 }).art, 'greift');
});

test('Kegelräder: Linienachse durch die Radmitte, Rad auf der Linie im Abstand r', () => {
  const achse = { x: 0, y: 0, lage: 'h', laenge: 100 };
  const a = { x: 0, y: 0, m: 1, z: 20 };   // r = 10
  const b = (pos, seite, z = 20, m = 1) => ({ achse, pos, m, z, seite });
  assert.equal(G.kegelEingriff(a, b(10, -1)).art, 'greift');      // rechts, Zähne zeigen nach links
  assert.equal(G.kegelEingriff(a, b(10, -1)).lage, 1);
  assert.equal(G.kegelEingriff(a, b(-10, 1)).lage, -1);
  assert.equal(G.kegelEingriff(a, b(10, 1)).art, 'keiner');       // Zähne zeigen weg
  assert.equal(G.kegelEingriff(a, b(8, -1)).art, 'zu-eng');
  assert.equal(G.kegelEingriff(a, b(11, -1)).art, 'zu-weit');
  assert.equal(G.kegelEingriff(a, b(10, -1, 20, 2)).art, 'modul');
  assert.equal(G.kegelEingriff({ x: 0, y: 1, m: 1, z: 20 }, b(10, -1)).art, 'zu-weit');   // Achse verfehlt die Mitte knapp
  assert.equal(G.kegelEingriff({ x: 0, y: 5, m: 1, z: 20 }, b(10, -1)).art, 'keiner');
});

test('Zahnstange: Ritzel im Abstand r auf der Zahnseite', () => {
  const achse = { x: 0, y: 0, lage: 'h', laenge: 160 };
  const z = { achse, pos: 0, m: 1, laenge: 100, seite: -1 };   // Zähne zeigen nach oben
  assert.equal(G.zahnstangenEingriff(z, { x: 0, y: -10, m: 1, z: 20 }).art, 'greift');
  assert.equal(G.zahnstangenEingriff(z, { x: 0, y: 10, m: 1, z: 20 }).art, 'keiner');   // Rückseite
  assert.equal(G.zahnstangenEingriff(z, { x: 0, y: -9, m: 1, z: 20 }).art, 'zu-eng');
  assert.equal(G.zahnstangenEingriff(z, { x: 60, y: -10, m: 1, z: 20 }).art, 'keiner');  // neben der Stange
  assert.equal(G.zahnstangenEingriff(z, { x: 0, y: -20, m: 2, z: 20 }).art, 'modul');
});
