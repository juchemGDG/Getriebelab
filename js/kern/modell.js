/* GetriebeLab – Rechenkern: Datenmodell eines Getriebes und Verlauf (Rückgängig/Wiederholen).

   modell = {
     version: 1,
     achsen: [{ id: 'A1', x, y, eigenstaendig, lage?, laenge? }],   // Lage in mm; lage 'h'/'v' s. geometrie.js
     teile:  [{ id: 'Z1', typ: 'stirnrad', achse: 'A1', … }],
     masse:  [{ id: 'M1', typ: 'mass', von: 'A1', bis: 'A2' }],   // Abstandsmaße
     zugmittel: [{ id: 'RM1', typ: 'riemen', von: 'R1', bis: 'R2', gekreuzt, spannung }],   // Riemen, Ketten
     zaehler: { A: 1, Z: 1, … },                        // Namen werden nie wiederverwendet
   }
   Die id ist zugleich der Name, den die Schüler sehen (A1, Z2, …).
   „eigenstaendig“: Achse wurde selbst gesetzt und bleibt, wenn ihr letztes Teil gelöscht wird. */
'use strict';

(function (fabrik) {
  const modul = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = modul;
  else (globalThis.GL = globalThis.GL || {}).modell = modul;
})(function () {

  /* Kürzel der Namen, die die Schüler sehen (festgelegt, damit gespeicherte Dateien gleich bleiben) */
  const PRAEFIX = {
    achse: 'A', stirnrad: 'Z', mass: 'M', feststeller: 'F', kurbel: 'K', motor: 'MO',
    kraftmesser: 'KM', drehzahlmesser: 'DM', zaehler: 'UZ', seiltrommel: 'S',
    riemenscheibe: 'R', riemen: 'RM', kettenrad: 'KE', kette: 'KT', reibrad: 'RR', schnecke: 'SN', kegelrad: 'KR', zahnstange: 'ZS', hohlrad: 'H', steg: 'ST',
  };

  function neuesModell() {
    return { version: 1, achsen: [], teile: [], masse: [], zugmittel: [], zaehler: {} };
  }

  function neueId(m, typ) {
    const p = PRAEFIX[typ] || 'T';
    m.zaehler[p] = (m.zaehler[p] || 0) + 1;
    return p + m.zaehler[p];
  }

  /* lage: 'h'/'v' = Achse liegt in der Bildebene (waagrecht/senkrecht), dann mit laenge in mm */
  function neueAchse(m, x, y, eigenstaendig = false, lage = null, laenge = 80) {
    const a = { id: neueId(m, 'achse'), x, y, eigenstaendig };
    if (lage) Object.assign(a, { lage, laenge });
    m.achsen.push(a);
    return a;
  }

  function neuesTeil(m, typ, achseId, daten = {}) {
    const t = Object.assign({ id: neueId(m, typ), typ, achse: achseId }, daten);
    m.teile.push(t);
    return t;
  }

  function neuesMass(m, von, bis) {
    const mass = { id: neueId(m, 'mass'), typ: 'mass', von, bis };
    m.masse.push(mass);
    return mass;
  }

  /* Riemen oder Kette zwischen zwei Scheiben bzw. Rädern */
  function neuesZugmittel(m, typ, von, bis, daten = {}) {
    if (!m.zugmittel) m.zugmittel = [];
    const z = Object.assign({ id: neueId(m, typ), typ, von, bis }, daten);
    m.zugmittel.push(z);
    return z;
  }

  function finde(m, id) {
    return m.achsen.find(a => a.id === id) || m.teile.find(t => t.id === id) || m.masse.find(x => x.id === id)
      || (m.zugmittel || []).find(x => x.id === id) || null;
  }

  const istAchse = (m, id) => m.achsen.some(a => a.id === id);
  const teileAuf = (m, achseId) => m.teile.filter(t => t.achse === achseId);
  const achseVon = (m, teil) => m.achsen.find(a => a.id === teil.achse) || null;

  /* Teile, Achsen oder Maße löschen. Eine Achse nimmt ihre Teile mit; eine nur als Träger
     angelegte Achse verschwindet mit ihrem letzten Teil; Maße an gelöschten Achsen auch. */
  function entferne(m, ids) {
    const weg = new Set(ids);
    for (const t of m.teile) if (weg.has(t.achse)) weg.add(t.id);
    const betroffen = new Set(m.teile.filter(t => weg.has(t.id)).map(t => t.achse));
    m.teile = m.teile.filter(t => !weg.has(t.id));
    for (const a of m.achsen) {
      if (betroffen.has(a.id) && !a.eigenstaendig && teileAuf(m, a.id).length === 0) weg.add(a.id);
    }
    m.achsen = m.achsen.filter(a => !weg.has(a.id));
    m.masse = m.masse.filter(x => !weg.has(x.id) && !weg.has(x.von) && !weg.has(x.bis));
    if (m.zugmittel) m.zugmittel = m.zugmittel.filter(x => !weg.has(x.id) && !weg.has(x.von) && !weg.has(x.bis));
    // Planetenachsen eines gelöschten Stegs bleiben stehen, hängen aber nicht mehr daran
    for (const a of m.achsen) if (a.steg && !m.teile.some(t => t.id === a.steg)) delete a.steg;
  }

  /* Rückgängig/Wiederholen über Schnappschüsse (das Modell ist klein) */
  class Verlauf {
    constructor(max = 100) { this.max = max; this.zurueck = []; this.vor = []; }
    merke(m) {
      this.zurueck.push(JSON.stringify(m));
      if (this.zurueck.length > this.max) this.zurueck.shift();
      this.vor = [];
    }
    get kannZurueck() { return this.zurueck.length > 0; }
    get kannVor() { return this.vor.length > 0; }
    rueckgaengig(aktuell) {
      if (!this.kannZurueck) return null;
      this.vor.push(JSON.stringify(aktuell));
      return JSON.parse(this.zurueck.pop());
    }
    wiederholen(aktuell) {
      if (!this.kannVor) return null;
      this.zurueck.push(JSON.stringify(aktuell));
      return JSON.parse(this.vor.pop());
    }
  }

  return { neuesModell, neueAchse, neuesTeil, neuesMass, neuesZugmittel, finde, istAchse, teileAuf, achseVon, entferne, Verlauf };
});
