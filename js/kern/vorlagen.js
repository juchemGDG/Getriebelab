/* GetriebeLab – Rechenkern: Vorlagen zu den LernBausteinen Getriebe 1 und 2.
   Eine Vorlage stellt nur die Bauteile hin (Räder, Antrieb, Last) – Messgeräte setzen die Schüler
   selbst, Lösungen stehen nirgends. Achsabstände werden aus der Geometrie berechnet, damit alle
   Räder sauber ineinandergreifen. Jede Vorlage: { id, titel, bezug, text, baue() → Modell }. */
'use strict';

(function (fabrik) {
  const imKnoten = typeof module === 'object' && module.exports;
  const M = imKnoten ? require('./modell.js') : globalThis.GL.modell;
  const G = imKnoten ? require('./geometrie.js') : globalThis.GL.geometrie;
  const modul = fabrik(M, G);
  if (imKnoten) module.exports = modul;
  else (globalThis.GL = globalThis.GL || {}).vorlagen = modul;
})(function (M, G) {

  /* Achsabstand zweier Stirnräder (Modul m, Zähne z1, z2) */
  const abstand = (m, z1, z2) => G.achsabstand(G.teilkreis(m, z1), G.teilkreis(m, z2));
  const rad = (m, achse, z, ebene = 1, modul = 1) => M.neuesTeil(m, 'stirnrad', achse.id, { modul, z, ebene });
  const kurbel = (m, achse, daten = {}) => M.neuesTeil(m, 'kurbel', achse.id, Object.assign({ ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 }, daten));
  const motor = (m, achse, art, daten = {}) => M.neuesTeil(m, 'motor', achse.id, Object.assign({ ebene: 4, art, spannung: 3, richtung: 1, an: false }, daten));

  const VORLAGEN = [
    {
      id: 'zuordnen', titel: 'Vier Getriebe im Vergleich', bezug: 'Getriebe 1, Aufgabe 1 und 2',
      text: 'Zahnräder, Riemen, Kette und Reibräder – jeweils mit Handkurbel. Vergleiche Drehsinn, Achsabstand und was bei Last passiert.',
      baue() {
        const m = M.neuesModell();
        // Zahnräder
        const a1 = M.neueAchse(m, -60, -30, true), a2 = M.neueAchse(m, -60 + abstand(1, 20, 40), -30, true);
        rad(m, a1, 20); rad(m, a2, 40); kurbel(m, a1);
        // Riemen
        const b1 = M.neueAchse(m, 40, -30, true), b2 = M.neueAchse(m, 110, -30, true);
        const r1 = M.neuesTeil(m, 'riemenscheibe', b1.id, { d: 20, ebene: 1 }), r2 = M.neuesTeil(m, 'riemenscheibe', b2.id, { d: 40, ebene: 1 });
        M.neuesZugmittel(m, 'riemen', r1.id, r2.id, { gekreuzt: false, spannung: 'mittel' });
        kurbel(m, b1);
        // Kette
        const c1 = M.neueAchse(m, -60, 50, true), c2 = M.neueAchse(m, 10, 50, true);
        const k1 = M.neuesTeil(m, 'kettenrad', c1.id, { z: 15, ebene: 1 }), k2 = M.neuesTeil(m, 'kettenrad', c2.id, { z: 30, ebene: 1 });
        M.neuesZugmittel(m, 'kette', k1.id, k2.id, { gekreuzt: false });
        kurbel(m, c1);
        // Reibräder (berühren sich)
        const d1 = M.neueAchse(m, 60, 50, true), d2 = M.neueAchse(m, 60 + 30, 50, true);
        M.neuesTeil(m, 'reibrad', d1.id, { d: 20, ebene: 1 }); M.neuesTeil(m, 'reibrad', d2.id, { d: 40, ebene: 1 });
        kurbel(m, d1);
        return m;
      },
    },
    {
      id: 'schnecke', titel: 'Schneckengetriebe: Antrieb und Abtrieb tauschen', bezug: 'Getriebe 1, Aufgabe 2',
      text: 'Eine Schnecke treibt ein Schneckenrad. Setze die Kurbel danach auf das Rad um – was passiert?',
      baue() {
        const m = M.neuesModell();
        const l = M.neueAchse(m, 0, 0, true, 'h', 70);
        M.neuesTeil(m, 'schnecke', l.id, { pos: 0, modul: 1, gaenge: 1, ebene: 1 });
        const a = M.neueAchse(m, 0, -G.achsabstand(G.schnecke.teilkreis(1), G.teilkreis(1, 30)), true);
        rad(m, a, 30);
        kurbel(m, l, { pos: 28 });
        return m;
      },
    },
    {
      id: 'achslagen', titel: 'Achslagen und Längsbewegung', bezug: 'Getriebe 1, Aufgabe 3',
      text: 'Ein Kegelradgetriebe (Achsen stehen senkrecht zueinander) und ein Zahnstangengetriebe (Drehung wird zur Längsbewegung).',
      baue() {
        const m = M.neuesModell();
        const a = M.neueAchse(m, -50, 0, true);
        M.neuesTeil(m, 'kegelrad', a.id, { modul: 1, z: 30, ebene: 1 });
        kurbel(m, a);
        const l = M.neueAchse(m, -50 + 40, 0, true, 'h', 60);   // Kegelrad bei pos −25 → genau r = 15 neben der Mitte
        M.neuesTeil(m, 'kegelrad', l.id, { modul: 1, z: 20, ebene: 1, pos: -25, seite: -1 });
        // Zahnstange mit Ritzel darüber
        const f = Object.assign(M.neueAchse(m, 60, 20, true, 'h', 120), { schub: true });
        M.neuesTeil(m, 'zahnstange', f.id, { pos: 0, modul: 1, laenge: 100, ebene: 1, seite: -1, ende: 'frei', richtung: 1, v: 10, kraft: 10, bereich: 10, masse: 100 });
        const r = M.neueAchse(m, 60, 20 - G.teilkreis(1, 20) / 2, true);
        rad(m, r, 20);
        kurbel(m, r);
        return m;
      },
    },
    {
      id: 'zaehlen', titel: 'Zwei Zahnradpaare', bezug: 'Getriebe 2, Aufgabe 2',
      text: 'Links treibt das große Rad das kleine an, rechts zwei fast gleich große Räder. Die Kurbel sitzt jeweils am Antrieb. Zähne zählen – oder messen.',
      baue() {
        const m = M.neuesModell();
        // das kleine Rad sitzt schräg oben links am großen (Achsabstand 25 mm = 3-4-5-Dreieck)
        const d = abstand(1, 40, 10), a1 = M.neueAchse(m, -50, 10, true), a2 = M.neueAchse(m, -50 - 0.6 * d, 10 - 0.8 * d, true);
        rad(m, a1, 40); rad(m, a2, 10); kurbel(m, a1);
        const b1 = M.neueAchse(m, 30, 10, true), b2 = M.neueAchse(m, 30 + abstand(1, 15, 20), 10, true);
        rad(m, b1, 15); rad(m, b2, 20); kurbel(m, b1);
        return m;
      },
    },
    {
      id: 'mehrstufig', titel: 'Mehrstufiges Stirnradgetriebe', bezug: 'Getriebe 2, Aufgabe 3',
      text: 'Drei Stufen hintereinander, Antrieb mit der Handkurbel an A1, Abtrieb an A4. Auf A2 und A3 sitzen je zwei Räder in verschiedenen Ebenen.',
      baue() {
        const m = M.neuesModell();
        const a1 = M.neueAchse(m, -40, -20, true);
        const a2 = M.neueAchse(m, -40 + abstand(1, 10, 20), -20, true);
        const a3 = M.neueAchse(m, a2.x, -20 + abstand(1, 10, 40), true);
        const a4 = M.neueAchse(m, a3.x + abstand(1, 20, 40), a3.y, true);
        rad(m, a1, 10, 1); kurbel(m, a1);
        rad(m, a2, 20, 1); rad(m, a2, 10, 2);
        rad(m, a3, 40, 2); rad(m, a3, 20, 1);
        rad(m, a4, 40, 1);
        return m;
      },
    },
    {
      id: 'motor', titel: 'Motor mit und ohne Getriebe', bezug: 'Getriebe 2, Aufgabe 1',
      text: 'Ein Kleinmotor und ein Getriebemotor, beide ausgeschaltet. Halte die Wellen mit dem Kraftmesser an der Hebelstange fest und miss die Drehzahl.',
      baue() {
        const m = M.neuesModell();
        const a = M.neueAchse(m, -40, 0, true), b = M.neueAchse(m, 40, 0, true);
        motor(m, a, 'motor'); motor(m, b, 'gm12');
        return m;
      },
    },
    {
      id: 'hebel', titel: 'Drehmoment mit der Hebelstange', bezug: 'Getriebe 2, Aufgabe 4 bis 6',
      text: 'Ein Getriebemotor mit Kraftmesser an der Hebelstange. Verändere den Abstand des Kraftmessers zur Achse und vergleiche die Kräfte.',
      baue() {
        const m = M.neuesModell();
        const a = M.neueAchse(m, 0, 0, true);
        motor(m, a, 'gm12');
        M.neuesTeil(m, 'kraftmesser', a.id, { ebene: 0, hebel: 20, bereich: 10 });
        return m;
      },
    },
    {
      id: 'schnur', titel: 'Schnurmethode', bezug: 'Getriebe 2, Aufgabe 7 und 8',
      text: 'Ein Faden ist auf die Welle eines Getriebemotors gewickelt, unten hängt ein Kraftmesser. Den Radius der Welle findest du unter „Werte“.',
      baue() {
        const m = M.neuesModell();
        const l = M.neueAchse(m, 0, 0, true, 'h', 80);
        motor(m, l, 'gm12', { pos: -30 });
        M.neuesTeil(m, 'seiltrommel', l.id, { ebene: 0, pos: 15, radius: 1.5, masse: 100, ende: 'kraftmesser', bereich: 1 });
        return m;
      },
    },
    {
      id: 'teebeutel', titel: 'Teebeutelmaschine', bezug: 'Getriebe 2, Aufgabe 9 bis 11',
      text: 'Ein Motor soll einen Teebeutel heben und senken. Hier ist ein Anfang mit Schnecke und Schneckenrad – plane das Getriebe weiter.',
      baue() {
        const m = M.neuesModell();
        const l = M.neueAchse(m, 0, 0, true, 'h', 80);
        M.neuesTeil(m, 'schnecke', l.id, { pos: 0, modul: 1, gaenge: 1, ebene: 1 });
        motor(m, l, 'motor', { pos: 32 });
        // Rad unter der Schnecke, damit das Seil frei nach unten hängt
        const a = M.neueAchse(m, 0, G.achsabstand(G.schnecke.teilkreis(1), G.teilkreis(1, 30)), true);
        rad(m, a, 30);
        M.neuesTeil(m, 'seiltrommel', a.id, { ebene: 0, radius: 6, masse: 10, ende: 'gewicht', bereich: 1 });
        return m;
      },
    },
    {
      id: 'planet', titel: 'Planetengetriebe', bezug: 'Getriebe 1, Getriebearten',
      text: 'Sonne, drei Planetenräder auf dem Steg und Hohlrad. Halte ein Glied fest, treibe ein zweites an und miss am dritten.',
      baue() {
        const m = M.neuesModell();
        const h = M.neueAchse(m, 0, 0, true), s = M.neueAchse(m, 0, 0), st = M.neueAchse(m, 0, 0);
        M.neuesTeil(m, 'hohlrad', h.id, { modul: 1, z: 60, ebene: 1 });
        rad(m, s, 30);   // Sonne 30 + Hohlrad 60 = 90 Zähne: drei Planetenräder im Abstand von 120° sind einbaubar
        const steg = M.neuesTeil(m, 'steg', st.id, { ebene: 0.5, arm: 25 });
        const a = abstand(1, 30, 15);
        for (let k = 0; k < 3; k++) {
          const w = k * 2 * Math.PI / 3;
          const p = M.neueAchse(m, Math.round(a * Math.cos(w) * 1000) / 1000, Math.round(a * Math.sin(w) * 1000) / 1000);
          p.steg = steg.id;
          rad(m, p, 15);
        }
        return m;
      },
    },
  ];

  return { VORLAGEN };
});
