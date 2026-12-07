/* GetriebeLab – Bauteil Schnecke (auf einer Achse in der Bildebene).
   Teil: { id, typ: 'schnecke', achse, pos, modul, gaenge (1 = eingängig), ebene }
   Das Schneckenrad ist ein gewöhnliches Stirnrad auf einer Achse, die aus dem Bild zeigt.
   Teilkreis wie bei den NwT-Schnecken: 10 mm je Modul (LernBaustein Getriebe 1, S. 3). */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell, Z = GL.zahlen;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const S = G.schnecke;

  const FARBE = {
    1: { fuellung: '#93c5fd', gewinde: '#1d4ed8', rand: '#1e40af' },
    2: { fuellung: '#6ee7b7', gewinde: '#047857', rand: '#065f46' },
    3: { fuellung: '#fcd34d', gewinde: '#b45309', rand: '#92400e' },
  };
  const EBENEN = [[1, '1 (vorne)'], [2, '2 (Mitte)'], [3, '3 (hinten)']];
  const mm = v => Z.formatGroesse(v, 'mm', 2);

  /* Strecke (x0, y0)–(x0+dx, y1) auf den Bereich −h ≤ x ≤ h kürzen */
  function kuerze(x0, y0, dx, y1, h) {
    let t0 = 0, t1 = 1;
    if (dx !== 0) {
      const ta = (-h - x0) / dx, tb = (h - x0) / dx;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    } else if (x0 < -h || x0 > h) return null;
    if (t0 >= t1) return null;
    return { x1: x0 + dx * t0, y1: y0 + (y1 - y0) * t0, x2: x0 + dx * t1, y2: y0 + (y1 - y0) * t1 };
  }

  ed.typen.schnecke = {
    name: 'Schnecke',
    getriebeteil: true,    // Ziehen bewegt die ganze Achse (wie beim Stirnrad)
    aufLinie: true,
    radius: t => S.laenge(t.modul) / 2,

    setze(m, p, daten) {
      const modul = daten.modul || 1;
      let achse = ed.linieBei(m, p), pos = 0;
      if (achse) pos = Math.round(G.aufLinie(achse, p).pos * 2) / 2;
      else achse = M.neueAchse(m, p.x, p.y, false, 'h', 60);
      const t = M.neuesTeil(m, 'schnecke', achse.id, { pos, modul, gaenge: 1, ebene: 1 });
      return { id: t.id, meldung: `Schnecke ${t.id} auf Achse ${achse.id} gesetzt. Ein Stirnrad daneben wird zum Schneckenrad.` };
    },

    zeichne() {},   // sitzt nur auf Linienachsen

    zeichneLinie(t, g, info) {
      const f = F(), m = t.modul, farbe = FARBE[t.ebene] || FARBE[1];
      const h = S.laenge(m) / 2, ra = S.kopfkreis(m) / 2, rf = S.teilkreis(m) / 2 - 1.25 * m;
      const lok = info.lokal, rand = info.markiert ? '#0f172a' : farbe.rand;
      f.el('rect', { x: -h, y: -ra, width: 2 * h, height: 2 * ra, rx: 0.8 * m, fill: farbe.fuellung,
        'fill-opacity': t.ebene > 1 ? 0.7 : 1, stroke: rand, 'stroke-width': f.px(info.markiert ? 2.5 : 1) }, lok);
      f.el('rect', { x: -h, y: -rf, width: 2 * h, height: 2 * rf, fill: farbe.gewinde, opacity: 0.25, 'pointer-events': 'none' }, lok);
      // Gewindegänge (Rechtsgewinde): wandern beim Drehen entlang der Achse
      const p = Math.PI * m, schraeg = info.lage === 'v' ? -1 : 1;
      const versatz = -(ed.drehwinkel.get(t.achse) || 0) * (t.gaenge || 1) * m / 2;
      const start = ((versatz % p) + p) % p - h - p;
      for (let x0 = start; x0 < h + p; x0 += p) {
        const s = kuerze(x0, -schraeg * ra, p / 2, schraeg * ra, h);
        if (s) f.el('line', Object.assign(s, { stroke: farbe.gewinde, 'stroke-width': 1.1 * m, 'stroke-linecap': 'round', 'pointer-events': 'none' }), lok);
      }
      // Beschriftung obenauf: Teilkreis als Strich-Punkt-Linie, Name, Durchmesser
      const oben = f.el('g', { transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none', class: 'beschriftungen', 'data-zu': t.id }, f.oben);
      const an = ed.anzeige, d = S.teilkreis(m);
      if (an.teilkreis) {
        for (const s of [-1, 1]) {
          const a = info.p(-h - 2, s * d / 2), b = info.p(h + 2, s * d / 2);
          f.el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#0f172a', 'stroke-width': f.px(1),
            'stroke-dasharray': [10, 3, 2, 3].map(f.px).join(' ') }, oben);
        }
      }
      const zeilen = [];
      if (an.namen) zeilen.push([t.id, true]);
      if (an.masse) zeilen.push([`d = ${Z.formatZahl(d, 2)} mm`, false]);
      if (an.modul) zeilen.push([`m = ${m}`, false]);
      const q = info.p(0, -(ra + f.px(10)));
      const vertikal = info.lage === 'v';
      zeilen.forEach(([text, fett], i) => ed.text(oben, q.x - (vertikal ? f.px(4) : 0), q.y - (vertikal ? 0 : (zeilen.length - 1 - i) * f.px(14)) + (vertikal ? i * f.px(14) : 0), text,
        { fett, anker: vertikal ? 'end' : 'middle' }));
    },

    eigenschaften(t, box, felder) {
      const m = ed.modell, a = M.achseVon(m, t);
      felder.auswahl(box, 'Modul', G.MODULE.map(x => [x, String(x)]), t.modul,
        v => ed.aendere(() => { t.modul = v; }, `${t.id}: Modul ${v}.`));
      felder.auswahl(box, 'Gänge', [[1, '1 (eingängig)'], [2, '2 (zweigängig)']], t.gaenge || 1,
        v => ed.aendere(() => { t.gaenge = v; }, `${t.id}: ${v === 1 ? 'eingängig' : 'zweigängig'}.`));
      felder.auswahl(box, 'Ebene', EBENEN, t.ebene, v => ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`));
      felder.zeile(box, 'Teilkreis d', mm(S.teilkreis(t.modul)));
      felder.zeile(box, 'Kopfkreis da', mm(S.kopfkreis(t.modul)));
      felder.zeile(box, 'Länge', mm(S.laenge(t.modul)));
      felder.zahl(box, 'Stelle', t.pos || 0, 'mm', v => {
        const h = a.laenge / 2;
        if (v < -h || v > h) { ed.status(`Die Stelle muss zwischen ${Z.formatZahl(-h, 1)} und ${Z.formatZahl(h, 1)} mm liegen (Mitte der Achse = 0).`); ed.aktualisiere(); return; }
        ed.aendere(() => { t.pos = v; });
      });
      felder.zeile(box, 'Achse', a.id);
      const kontakte = ed.eingriffeVon ? ed.eingriffeVon(t.id) : [];
      felder.zeile(box, 'Eingriff', kontakte.length ? kontakte.join(', ') : '–');
      ed.zeileWirkungsgrad(box, 'schnecke');
    },
  };
})();
