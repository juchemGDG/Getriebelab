/* GetriebeLab – Kettenrad (mit Kette, Werkzeug aus js/teile/riemen.js) und Reibrad.
   Kettenrad: { id, typ: 'kettenrad', achse, z, ebene } – Teilung 5 mm, Laufradius z · 5 / (2π)
   Reibrad:   { id, typ: 'reibrad', achse, d (mm), ebene } – Gummireifen, greift bei Berührung,
              rutscht bei zu großer Umfangskraft (js/kern/kinematik.js) */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell, Z = GL.zahlen, K = GL.kinematik;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const mm = v => Z.formatGroesse(v, 'mm', 2);
  const TEILUNG = 5;
  const KETTEN_ZAEHNE = [10, 15, 20, 25, 30, 40];
  const REIB_DURCHMESSER = [10, 15, 20, 25, 30, 40, 50, 60];

  function ebeneWaehlen(t, box, felder) {
    const m = ed.modell;
    felder.auswahl(box, 'Ebene', ed.EBENEN, t.ebene, v => {
      const besetzt = M.teileAuf(m, t.achse).find(x => x !== t && x.ebene === v);
      if (besetzt) { ed.status(`Ebene ${v} auf Achse ${t.achse} ist schon von ${besetzt.id} belegt.`); ed.aktualisiere(); return; }
      ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`);
    });
  }

  /* ─── Kettenrad ─── */
  const pfade = new Map();
  function kettenradPfad(z) {
    if (!pfade.has(z)) pfade.set(z, G.zahnradPfad(TEILUNG / Math.PI, z));   // Zähne passend zur Teilung
    return pfade.get(z);
  }

  ed.typen.kettenrad = {
    name: 'Kettenrad',
    getriebeteil: true,
    radius: t => K.scheibenRadius(t) + 2,
    setze: (m, p, daten) => ed.setzeScheibe(m, p, 'kettenrad', 'Kettenrad', { z: daten.z || 20 }),

    zeichne(t, g, info) {
      const f = F(), farbe = ed.FARBE_EBENE[t.ebene] || ed.FARBE_EBENE[1], r = K.scheibenRadius(t);
      const w = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI;
      const rad = f.el('g', { transform: `rotate(${w})` }, g);
      f.el('path', { d: kettenradPfad(t.z), fill: '#cbd5e1', stroke: info.markiert ? '#0f172a' : farbe.rand,
        'stroke-width': f.px(info.markiert ? 2.5 : 1), 'stroke-linejoin': 'round' }, rad);
      f.el('circle', { r: Math.max(3, r - 4), fill: farbe.fuellung, 'fill-opacity': 0.4, stroke: farbe.rand, 'stroke-width': f.px(1) }, rad);
      f.el('circle', { r: 2.2, fill: '#fff', stroke: farbe.rand, 'stroke-width': f.px(1) }, rad);
      const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
      // beim Kettenrad zählt die Zähnezahl (der Radius ist krumm) – sie steht immer dabei
      ed.beschrifteScheibe(t, oben, r, [[`z = ${t.z}`, false]], false);
    },

    eigenschaften(t, box, felder) {
      felder.auswahl(box, 'Zähnezahl', KETTEN_ZAEHNE.map(x => [x, String(x)]), t.z,
        v => ed.aendere(() => { t.z = v; }, `${t.id}: ${v} Zähne.`));
      ebeneWaehlen(t, box, felder);
      felder.zeile(box, 'Teilung', mm(TEILUNG));
      felder.zeile(box, 'Achse', t.achse);
      const z = (ed.modell.zugmittel || []).filter(x => x.von === t.id || x.bis === t.id).map(x => x.id);
      felder.zeile(box, 'Kette', z.length ? z.join(', ') : '–');
    },
  };
  ed.werkzeuge.kette = ed.zugWerkzeug('kette', 'kettenrad', 'Kette', 'Kettenrad', 'Kettenräder');

  /* ─── Reibrad ─── */
  ed.typen.reibrad = {
    name: 'Reibrad',
    getriebeteil: true,
    radius: t => t.d / 2,
    setze: (m, p, daten) => ed.setzeScheibe(m, p, 'reibrad', 'Reibrad', { d: daten.d || 20 }),

    zeichne(t, g, info) {
      const f = F(), farbe = ed.FARBE_EBENE[t.ebene] || ed.FARBE_EBENE[1], r = t.d / 2;
      f.el('circle', { r, fill: '#1f2937', stroke: info.markiert ? '#2563eb' : '#0f172a', 'stroke-width': f.px(info.markiert ? 2.5 : 1) }, g);   // Gummireifen
      f.el('circle', { r: Math.max(2.5, r - 2), fill: farbe.fuellung, 'fill-opacity': 0.85, stroke: farbe.rand, 'stroke-width': f.px(1) }, g);
      const w = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI;
      const sp = f.el('g', { transform: `rotate(${w})`, 'pointer-events': 'none' }, g);
      f.el('line', { x1: 0, y1: 0, x2: Math.max(2.5, r - 2), y2: 0, stroke: '#fff', 'stroke-width': Math.min(1.5, r / 6), 'stroke-linecap': 'round' }, sp);
      f.el('circle', { r: 2.2, fill: '#fff', stroke: farbe.rand, 'stroke-width': f.px(1) }, g);
      const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
      ed.beschrifteScheibe(t, oben, r);
    },

    eigenschaften(t, box, felder) {
      felder.auswahl(box, 'Durchmesser', REIB_DURCHMESSER.map(x => [x, `${x} mm`]), t.d,
        v => ed.aendere(() => { t.d = v; }, `${t.id}: Durchmesser ${v} mm.`));
      ebeneWaehlen(t, box, felder);
      felder.zeile(box, 'Radius r', mm(t.d / 2));
      felder.zeile(box, 'Achse', t.achse);
      const kontakte = ed.eingriffeVon ? ed.eingriffeVon(t.id) : [];
      felder.zeile(box, 'Berührt', kontakte.length ? kontakte.join(', ') : '–');
      ed.zeileWirkungsgrad(box, 'reibrad');
    },
  };
})();
