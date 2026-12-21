/* GetriebeLab – Bauteil Stirnrad (Modul 1 oder 2).
   Teil: { id, typ: 'stirnrad', achse, modul, z, ebene, lose? }
   lose: true = dreht frei auf der Achse, sonst fest mit ihr verbunden.
   Ebene 1 = vorne, 2 = Mitte, 3 = hinten. Nur Räder derselben Ebene greifen ineinander. */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell, Z = GL.zahlen;
  const ed = GL.editor;
  const F = () => GL.flaeche;

  const EBENEN = ed.EBENEN = [[1, '1 (vorne)'], [2, '2 (Mitte)'], [3, '3 (hinten)']];
  const FARBE = ed.FARBE_EBENE = {
    1: { fuellung: '#3b82f6', rand: '#1e40af', deckkraft: 0.9 },
    2: { fuellung: '#10b981', rand: '#047857', deckkraft: 0.55 },
    3: { fuellung: '#f59e0b', rand: '#b45309', deckkraft: 0.55 },
  };

  const mm = v => Z.formatGroesse(v, 'mm', 2);

  /* Umriss mit Erleichterungslöchern (wie bei den Rädern im Baukasten); Pfade zwischenspeichern */
  const pfadSpeicher = new Map();
  function umriss(m, z) {
    const schluessel = m + '/' + z;
    if (pfadSpeicher.has(schluessel)) return pfadSpeicher.get(schluessel);
    let d = G.zahnradPfad(m, z);
    const rf = G.fusskreis(m, z) / 2;
    const kreis = (x, y, r) => ` M ${x + r} ${y} A ${r} ${r} 0 1 0 ${x - r} ${y} A ${r} ${r} 0 1 0 ${x + r} ${y} Z`;
    d += kreis(0, 0, 2.2);   // Bohrung für die Achse
    if (rf > 12) {
      const n = rf > 30 ? 6 : 4, rm = (rf + 4) / 2, rl = 0.6 * Math.min((rf - 4) / 2, rm * Math.sin(Math.PI / n));
      for (let i = 0; i < n; i++) {
        const w = (i + 0.5) * 2 * Math.PI / n;
        d += kreis(rm * Math.cos(w), rm * Math.sin(w), rl);
      }
    }
    pfadSpeicher.set(schluessel, d);
    return d;
  }

  /* Teilkreis, Kopf-/Fußkreis, Radius und Beschriftung (drehen nicht mit); auch für Kegelräder */
  const beschrifte = ed.beschrifteRad = function (t, g) {
    const f = F(), an = ed.anzeige;
    const d = G.teilkreis(t.modul, t.z), r = d / 2;
    const linie = { fill: 'none', stroke: '#0f172a', 'pointer-events': 'none' };
    if (an.kopfFuss) {
      f.el('circle', Object.assign({ r: G.kopfkreis(t.modul, t.z) / 2, 'stroke-width': f.px(1.6) }, linie), g);
      f.el('circle', Object.assign({ r: G.fusskreis(t.modul, t.z) / 2, 'stroke-width': f.px(0.8) }, linie), g);
    }
    if (an.teilkreis) {
      // Strich-Punkt-Linie wie in der technischen Zeichnung
      f.el('circle', Object.assign({ r, 'stroke-width': f.px(1),
        'stroke-dasharray': [10, 3, 2, 3].map(f.px).join(' ') }, linie), g);
    }
    // Radius schräg nach oben; je Ebene in eine andere Richtung, damit nichts übereinander liegt
    const richtung = { 1: -Math.PI / 4, 2: -3 * Math.PI / 4, 3: Math.PI / 4 }[t.ebene] || -Math.PI / 4;
    if (an.masse) {
      const ex = r * Math.cos(richtung), ey = r * Math.sin(richtung);
      f.el('line', Object.assign({ x1: 0, y1: 0, x2: ex, y2: ey, 'stroke-width': f.px(1.2) }, linie), g);
      f.el('circle', { cx: ex, cy: ey, r: f.px(2.5), fill: '#0f172a', 'pointer-events': 'none' }, g);
      const tx = ex + Math.cos(richtung) * f.px(6), ty = ey + Math.sin(richtung) * f.px(8);
      ed.text(g, tx, ty, `r = ${Z.formatZahl(r, 2)} mm`, { anker: Math.cos(richtung) >= 0 ? 'start' : 'end' });
      ed.text(g, tx, ty + f.px(14), `d = ${Z.formatZahl(d, 2)} mm`, { anker: Math.cos(richtung) >= 0 ? 'start' : 'end', farbe: '#475569' });
    }
    const zeilen = [];
    if (an.namen) zeilen.push([t.id, true]);
    if (an.zaehne) zeilen.push([`z = ${t.z}`, false]);
    if (an.modul) zeilen.push([`m = ${t.modul}`, false]);
    // Ebene 1 unter der Achse, Ebene 2 darüber, Ebene 3 links daneben
    const ox = t.ebene === 3 ? -f.px(10) : 0, anker = t.ebene === 3 ? 'end' : 'middle';
    const oy = t.ebene === 2 ? -f.px(16) - (zeilen.length - 1) * f.px(14) : (t.ebene === 3 ? -((zeilen.length - 1) * f.px(7)) : f.px(16));
    zeilen.forEach(([text, fett], i) => ed.text(g, ox, oy + i * f.px(14), text, { fett, anker }));
  };

  const freieEbene = ed.freieEbene = M.freieEbene;

  /* Fest oder lose umschalten, ohne dass das Rad im Bild springt */
  function setzeLose(t, lose) {
    const vorher = ed.winkelVon(t);
    if (lose) t.lose = true; else delete t.lose;
    if (lose) ed.drehwinkel.set(t.id, vorher); else ed.drehwinkel.delete(t.id);
    ed.phasen.set(t.id, (ed.phasen.get(t.id) || 0) + vorher - ed.winkelVon(t));
  }

  ed.phasen = ed.phasen || new Map();   // Drehlage je Rad (wird in späteren Schritten gesetzt)

  ed.typen.stirnrad = {
    name: 'Stirnrad',
    radius: t => G.kopfkreis(t.modul, t.z) / 2,

    setze(m, p, daten) {
      const modul = daten.modul || 1, z = daten.z || 20;
      const achse = ed.achseBei(m, p);
      // Mitte von Hohlrad oder Steg: die Sonne bekommt eine eigene Achse an derselben Stelle
      if (achse && ed.istTraeger && ed.istTraeger(m, achse)) {
        const a = M.neueAchse(m, achse.x, achse.y, false);
        const t = M.neuesTeil(m, 'stirnrad', a.id, { modul, z, ebene: 1 });
        return { id: t.id, meldung: `Stirnrad ${t.id} sitzt in der Mitte auf eigener Achse ${a.id}.` };
      }
      if (achse) {
        const ebene = freieEbene(m, achse.id);
        if (!ebene) { ed.status(`Auf Achse ${achse.id} ist kein Platz mehr (höchstens 3 Ebenen).`); return null; }
        const t = M.neuesTeil(m, 'stirnrad', achse.id, { modul, z, ebene });
        return { id: t.id, meldung: `Stirnrad ${t.id} auf Achse ${achse.id} gesteckt (Ebene ${ebene}).` };
      }
      const a = M.neueAchse(m, p.x, p.y, false);
      const steg = ed.stegBei && ed.stegBei(m, p);
      const t = M.neuesTeil(m, 'stirnrad', a.id, { modul, z, ebene: 1 });
      if (steg) {
        a.steg = steg.id;
        // Ablagepunkt in die ungedrehte Lage des Stegs zurückdrehen (gezeichnet wird mit ed.ort)
        const sa = M.achseVon(m, steg), w = -(ed.drehwinkel.get(sa.id) || 0);
        const dx = p.x - sa.x, dy = p.y - sa.y;
        a.x = sa.x + dx * Math.cos(w) - dy * Math.sin(w);
        a.y = sa.y + dx * Math.sin(w) + dy * Math.cos(w);
        // wie beim Ziehen einrasten (Abstand zu Sonne/Hohlrad, einbaubare Stelle)
        const q = ed.fang && ed.fang(a, a.x, a.y);
        if (q) { a.x = q.x; a.y = q.y; }
        a.x = Math.round(a.x * 1000) / 1000; a.y = Math.round(a.y * 1000) / 1000;
        return { id: t.id, meldung: `Stirnrad ${t.id} sitzt auf Steg ${steg.id} und läuft mit ihm um (Planetenrad).` };
      }
      return t.id;
    },

    zeichne(t, g, info) {
      const f = F(), farbe = FARBE[t.ebene] || FARBE[1];
      const winkel = ((ed.phasen.get(t.id) || 0) + ed.winkelVon(t)) * 180 / Math.PI;
      const rad = f.el('g', { class: 'rad', transform: `rotate(${winkel})` }, g);
      f.el('path', {
        d: umriss(t.modul, t.z), 'fill-rule': 'evenodd',
        fill: farbe.fuellung, 'fill-opacity': farbe.deckkraft,
        stroke: info.markiert ? '#0f172a' : farbe.rand,
        'stroke-width': f.px(info.markiert ? 2.5 : 1),
        'stroke-linejoin': 'round',
      }, rad);
      // Beschriftung in die oberste Schicht, damit hintere Räder lesbar bleiben
      const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
      // hintere Räder: Umriss gestrichelt obenauf (verdeckte Kante wie in der technischen Zeichnung)
      if (t.ebene > 1) {
        f.el('path', { d: G.zahnradPfad(t.modul, t.z), transform: `rotate(${winkel})`, fill: 'none',
          stroke: farbe.rand, 'stroke-width': f.px(1), 'stroke-dasharray': [4, 3].map(f.px).join(' ') }, oben);
      }
      // loses Rad: heller Ring um die Welle (Spiel zwischen Rad und Achse)
      if (t.lose) f.el('circle', { class: 'lose-ring', r: 3, fill: 'none', stroke: '#fff', 'stroke-width': 1.2 }, oben);
      beschrifte(t, oben);
    },

    eigenschaften(t, box, felder) {
      const m = ed.modell, a = M.achseVon(m, t);
      felder.auswahl(box, 'Modul', G.MODULE.map(x => [x, String(x)]), t.modul,
        v => ed.aendere(() => { t.modul = v; }, `${t.id}: Modul ${v}.`));
      felder.auswahl(box, 'Zähnezahl', G.ZAHNZAHLEN.map(x => [x, String(x)]), t.z,
        v => ed.aendere(() => { t.z = v; }, `${t.id}: ${v} Zähne.`));
      felder.auswahl(box, 'Ebene', EBENEN, t.ebene, v => {
        const besetzt = M.teileAuf(m, t.achse).find(x => x !== t && x.ebene === v);
        if (besetzt) { ed.status(`Ebene ${v} auf Achse ${t.achse} ist schon von ${besetzt.id} belegt.`); ed.aktualisiere(); return; }
        ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`);
      });
      felder.auswahl(box, 'Sitz auf der Achse', [[false, 'fest'], [true, 'lose']], !!t.lose,
        v => ed.aendere(() => setzeLose(t, v), v ? `${t.id} sitzt jetzt lose auf Achse ${t.achse} und dreht sich unabhängig von ihr.`
          : `${t.id} ist jetzt fest mit Achse ${t.achse} verbunden und dreht sich mit ihr.`));
      const d = G.teilkreis(t.modul, t.z);
      felder.zeile(box, 'Teilkreis d', mm(d));
      felder.zeile(box, 'Radius r', mm(d / 2));
      felder.zeile(box, 'Kopfkreis da', mm(G.kopfkreis(t.modul, t.z)));
      felder.zeile(box, 'Fußkreis df', mm(G.fusskreis(t.modul, t.z)));
      felder.zeile(box, 'Achse', `${a.id} (${Z.formatZahl(a.x, 2)} | ${Z.formatZahl(a.y, 2)})`);
      const kontakte = ed.eingriffeVon ? ed.eingriffeVon(t.id) : [];
      felder.zeile(box, 'Eingriff', kontakte.length ? kontakte.join(', ') : '–');
      ed.zeileWirkungsgrad(box, 'stirnrad');
    },
  };
})();
