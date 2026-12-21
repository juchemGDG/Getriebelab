/* GetriebeLab – Rechenkern: Datenmodell eines Getriebes und Verlauf (Rückgängig/Wiederholen).

   modell = {
     version: 1,
     achsen: [{ id: 'A1', x, y, eigenstaendig, lage?, laenge? }],   // Lage in mm; lage 'h'/'v' s. geometrie.js
     teile:  [{ id: 'Z1', typ: 'stirnrad', achse: 'A1', lose?, … }],   // lose: Stirnrad dreht frei auf der Achse
     masse:  [{ id: 'M1', typ: 'mass', von: 'A1', bis: 'A2' }],   // Abstandsmaße
     zugmittel: [{ id: 'RM1', typ: 'riemen', von: 'R1', bis: 'R2', gekreuzt, spannung }],   // Riemen, Ketten
     zaehler: { A: 1, Z: 1, … },                        // Namen werden nie wiederverwendet
     reibung: 'real' | 'ideal',                         // beim Laufen mit Wirkungsgraden oder ohne Verluste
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
    return { version: 1, achsen: [], teile: [], masse: [], zugmittel: [], zaehler: {}, reibung: 'real' };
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

  /* Räder, die in Ebene 1–3 auf einer Achse sitzen */
  const freieEbene = (m, achseId) => [1, 2, 3].find(e => !teileAuf(m, achseId).some(t => t.ebene === e)) || null;

  /* Drehkörper eines Teils: normalerweise seine Achse (fest verbunden, dreht mit ihr). Ein loses
     Stirnrad (t.lose) dreht frei auf der Achse und hat deshalb eine eigene Drehzahl unter seiner id. */
  const istLose = t => t.typ === 'stirnrad' && t.lose === true;
  const drehkoerper = t => (istLose(t) ? t.id : t.achse);

  /* Alle Teile von Achse „von“ auf Achse „nach“ stecken; „von“ verschwindet. Besetzte Ebenen: nächste freie.
     Liefert false (und ändert nichts), wenn der Platz nicht reicht oder ein Zubehör doppelt wäre. */
  function steckeAuf(m, vonId, nachId) {
    const von = finde(m, vonId), nach = finde(m, nachId);
    const teile = teileAuf(m, vonId), dort = teileAuf(m, nachId);
    const istRad = t => [1, 2, 3].includes(t.ebene);
    if (teile.filter(istRad).length + dort.filter(istRad).length > 3) return false;
    if (teile.some(t => !istRad(t) && dort.some(x => x.typ === t.typ))) return false;
    // erst die Räder, deren Ebene frei ist, dann die übrigen
    const besetzt = t => istRad(t) && dort.some(x => x.ebene === t.ebene);
    for (const t of teile.filter(x => !besetzt(x))) t.achse = nachId;
    for (const t of teile.filter(besetzt)) { t.ebene = freieEbene(m, nachId); t.achse = nachId; }
    for (const k of ['lager', 'lagerung']) if (von[k] && !nach[k]) nach[k] = von[k];
    for (const x of m.masse) for (const k of ['von', 'bis']) if (x[k] === vonId) x[k] = nachId;
    m.masse = m.masse.filter(x => x.von !== x.bis);
    entferne(m, [vonId]);
    return true;
  }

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

  /* ─── Datei (.getriebe): JSON mit Kennung, Name und Modell ─── */
  const FORMAT = 'GetriebeLab', DATEI_VERSION = 1;

  function alsDatei(m, name = '') {
    return JSON.stringify({ format: FORMAT, version: DATEI_VERSION, name, modell: m }, null, 1);
  }

  /* Datei lesen und prüfen; liefert { name, modell } oder wirft einen Fehler mit verständlicher Meldung */
  function ausDatei(text) {
    let d;
    try { d = JSON.parse(text); } catch (e) { throw new Error('Die Datei ist keine GetriebeLab-Datei (kein lesbarer Inhalt).'); }
    if (!d || d.format !== FORMAT || !d.modell) throw new Error('Die Datei ist keine GetriebeLab-Datei.');
    if (typeof d.version !== 'number' || d.version > DATEI_VERSION) {
      throw new Error('Die Datei stammt aus einer neueren Version von GetriebeLab und kann hier nicht geöffnet werden.');
    }
    const q = d.modell, m = neuesModell();
    const zahl = v => typeof v === 'number' && Number.isFinite(v);
    const fehler = text => { throw new Error('Die Datei ist beschädigt: ' + text); };
    if (!Array.isArray(q.achsen) || !Array.isArray(q.teile)) fehler('Achsen oder Teile fehlen.');
    const ids = new Set();
    const neueId = id => {
      if (typeof id !== 'string' || !/^[A-Z]{1,2}\d+$/.test(id) || ids.has(id)) fehler(`ungültiger Name „${id}“.`);
      ids.add(id);
    };
    for (const a of q.achsen) {
      neueId(a.id);
      if (!zahl(a.x) || !zahl(a.y)) fehler(`Achse ${a.id} hat keine Lage.`);
      m.achsen.push(a);
    }
    for (const t of q.teile) {
      neueId(t.id);
      if (typeof t.typ !== 'string' || !m.achsen.some(a => a.id === t.achse)) fehler(`${t.id} sitzt auf keiner Achse.`);
      m.teile.push(t);
    }
    for (const x of q.masse || []) {
      neueId(x.id);
      if (!ids.has(x.von) || !ids.has(x.bis)) fehler(`Maß ${x.id} gehört zu keiner Achse.`);
      m.masse.push(x);
    }
    for (const x of q.zugmittel || []) {
      neueId(x.id);
      if (!m.teile.some(t => t.id === x.von) || !m.teile.some(t => t.id === x.bis)) fehler(`${x.id} verbindet keine zwei Teile.`);
      m.zugmittel.push(x);
    }
    // Zähler: nie kleiner als die höchste vorhandene Nummer (sonst würden Namen doppelt vergeben)
    Object.assign(m.zaehler, q.zaehler && typeof q.zaehler === 'object' ? q.zaehler : {});
    for (const id of ids) {
      const [, p, n] = id.match(/^([A-Z]+)(\d+)$/);
      m.zaehler[p] = Math.max(m.zaehler[p] || 0, Number(n));
    }
    for (const a of m.achsen) if (a.steg && !m.teile.some(t => t.id === a.steg)) delete a.steg;
    m.reibung = q.reibung === 'ideal' ? 'ideal' : 'real';
    return { name: typeof d.name === 'string' ? d.name : '', modell: m };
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

  return { neuesModell, neueAchse, neuesTeil, neuesMass, neuesZugmittel, finde, istAchse, teileAuf, achseVon, freieEbene, istLose, drehkoerper, steckeAuf, entferne, alsDatei, ausDatei, Verlauf };
});
