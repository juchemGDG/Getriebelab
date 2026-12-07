/* GetriebeLab – Lasten und Kraftmessung auf Achsen.
   Seiltrommel: { typ: 'seiltrommel', achse, ebene: 0, radius (mm), masse (g), ende: 'gewicht' | 'kraftmesser', bereich (N) }
   – Seil hängt rechts. Radius 1,5 oder 2 mm: Schnur direkt auf der Welle (Schnurmethode, LernBaustein
   Getriebe 2 S. 3); mit Kraftmesser am Ende hält die Schnur die Achse fest.
   Kraftmesser: { typ: 'kraftmesser', achse, ebene: 0, hebel (cm), bereich (N) } – hält die Achse über
   eine Hebelstange fest und zeigt die Kraft am Stangenende. */
'use strict';

(function () {
  const P = GL.physik, Z = GL.zahlen;
  const ed = GL.editor;
  const F = () => GL.flaeche;

  const dw = () => Object.fromEntries(ed.drehwinkel);
  const gewichtHoehe = masse => Math.min(30, 6 + masse / 25);   // mm, nur für die Zeichnung

  ed.typen.seiltrommel = {
    name: 'Seiltrommel',
    radius: t => Math.max(t.radius, P.SEIL_BODEN),
    setze: (m, p, daten = {}) => ed.setzeZubehoer(m, p, 'seiltrommel', daten.ende === 'kraftmesser' ? 'Schnur' : 'Seiltrommel',
      Object.assign({ radius: 10, masse: 100, ende: 'gewicht', bereich: 1 }, daten)),
    messwert(t) {
      if (t.ende !== 'kraftmesser') return null;
      const f = kraft(t);
      return f > t.bereich ? `> ${t.bereich} N` : `${Z.formatZahl(f, 2)} N`;
    },
    aufLinie: 'h',   // waagrechte Achse: das Seil läuft vorne von der Trommel nach unten

    zeichne(t, g, info) {
      const f = F(), r = t.radius;
      const rand = info.markiert ? '#2563eb' : '#57534e';
      const sw = f.px(info.markiert ? 2.5 : 1);
      // Trommel mit Speichen (drehen mit)
      const w = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI;
      if (r <= 2) {
        // Schnur direkt auf der Welle: nur ein paar Windungen
        f.el('circle', { r: r + 0.6, fill: 'none', stroke: info.markiert ? '#2563eb' : '#92400e', 'stroke-width': 1.2 }, g);
        f.el('circle', { r: Math.max(3, f.px(10)), fill: 'transparent' }, g);   // Trefferfläche
        seilUndGewicht(t, g, r, rand, sw, info);
        return;
      }
      f.el('circle', { r, fill: '#d6d3d1', stroke: rand, 'stroke-width': sw }, g);
      const sp = f.el('g', { transform: `rotate(${w})` }, g);
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3;
        f.el('line', { x1: -r * Math.cos(a), y1: -r * Math.sin(a), x2: r * Math.cos(a), y2: r * Math.sin(a),
          stroke: '#78716c', 'stroke-width': f.px(1) }, sp);
      }
      seilUndGewicht(t, g, r, rand, sw, info);
    },

    /* Seitenansicht auf waagrechter Achse: Trommel als Walze, das Seil hängt vorne mittig herab */
    zeichneLinie(t, g, info) {
      const f = F(), r = t.radius;
      const rand = info.markiert ? '#2563eb' : '#57534e';
      const sw = f.px(info.markiert ? 2.5 : 1);
      f.el('rect', { x: -8, y: -r, width: 16, height: 2 * r, rx: 1.5, fill: '#d6d3d1', stroke: rand, 'stroke-width': sw }, g);
      // aufgewickeltes Seil: Windungen wandern beim Drehen
      const w = ed.drehwinkel.get(t.achse) || 0;
      for (let i = 0; i < 4; i++) {
        const x = -7 + ((i * 4 + w * 2) % 14 + 14) % 14;
        f.el('line', { x1: x, y1: -r, x2: x + 1.5, y2: r, stroke: '#92400e', 'stroke-width': f.px(1), opacity: 0.6 }, g);
      }
      seilUndGewicht(t, g, 0, rand, sw, info);
    },
  };

  /* Seil und Gewicht; r = Stelle (quer), an der das Seil die Trommel verlässt */
  function seilUndGewicht(t, g, r, rand, sw, info) {
    const f = F();
    if (t.ende === 'kraftmesser') return schnurMitKraftmesser(t, g, r, rand, info);
    const L = Math.min(P.seillaenge(t, dw()), P.SEIL_BODEN), h = gewichtHoehe(t.masse);
    const boden = P.SEIL_BODEN + h;
    const schlaff = P.amBoden(t, dw());
    f.el('path', { d: schlaff ? `M ${r} 0 Q ${r + 6} ${L * 0.7} ${r} ${L}` : `M ${r} 0 V ${L}`,
      fill: 'none', stroke: '#92400e', 'stroke-width': f.px(1.8) }, g);
    f.el('rect', { x: r - 7, y: L, width: 14, height: h, rx: 1.5, fill: '#44403c', stroke: rand, 'stroke-width': sw }, g);
    ed.text(g, r, L + h / 2, `${Z.formatZahl(t.masse, 0)} g`, { farbe: '#fff', groesse: 11, fett: true })
      .setAttribute('stroke', '#44403c');
    // Boden
    f.el('path', { d: `M ${r - 16} ${boden} H ${r + 16}` + [...Array(8)].map((_, i) => ` M ${r - 16 + i * 4} ${boden} l -3 4`).join(''),
      stroke: '#78716c', 'stroke-width': f.px(1.2), fill: 'none', 'pointer-events': 'none' }, g);
  }

  /* Schnurmethode: Federkraftmesser unten am Boden eingehängt, Schnur straff nach oben */
  function schnurMitKraftmesser(t, g, x, rand, info) {
    const f = F(), oben = 40, rohr = 34;
    f.el('path', { d: `M ${x} 0 V ${oben}`, fill: 'none', stroke: '#dc2626', 'stroke-width': f.px(1.5) }, g);
    f.el('rect', { x: x - 3.5, y: oben, width: 7, height: rohr, rx: 3, fill: '#f8fafc', stroke: '#334155', 'stroke-width': f.px(1) }, g);
    const anteil = Math.min(1, kraft(t) / t.bereich);
    f.el('rect', { x: x - 3.5, y: oben + rohr - 7 - anteil * (rohr - 10), width: 7, height: 4 + anteil * (rohr - 10), fill: '#dc2626', opacity: 0.85 }, g);
    for (let i = 0; i <= 10; i++) {
      const y = oben + 5 + i * (rohr - 10) / 10;
      f.el('line', { x1: x + 3.5, y1: y, x2: x + (i % 5 ? 2 : 1), y2: y, stroke: '#334155', 'stroke-width': f.px(0.8) }, g);
    }
    const boden = oben + rohr + 8;
    f.el('line', { x1: x, y1: oben + rohr, x2: x, y2: boden, stroke: '#334155', 'stroke-width': f.px(1.5) }, g);
    f.el('path', { d: `M ${x - 10} ${boden} H ${x + 10}` + [...Array(5)].map((_, i) => ` M ${x - 10 + i * 4} ${boden} l -3 4`).join(''),
      stroke: '#78716c', 'stroke-width': f.px(1.2), fill: 'none', 'pointer-events': 'none' }, g);
    const b = f.px(84), h = f.px(42), dx = x + 6, dy = oben + 4;
    f.el('rect', { x: dx, y: dy, width: b, height: h, rx: f.px(5), fill: '#0f172a', stroke: info && info.markiert ? '#2563eb' : rand, 'stroke-width': f.px(1) }, g);
    for (const [text, zeile, farbe] of [[ed.typen.seiltrommel.messwert(t), 0, '#4ade80'], [t.id, 1, '#94a3b8']]) {
      const tx = f.el('text', { x: dx + b - f.px(8), y: dy + f.px(16 + 18 * zeile), 'text-anchor': 'end', fill: farbe,
        'font-size': f.px(13), 'font-family': 'ui-monospace, Menlo, Consolas, monospace' }, g);
      tx.textContent = text;
    }
  }

  ed.typen.seiltrommel.eigenschaften = function (t, box, felder) {
    felder.zeile(box, 'Achse', t.achse);
    const radien = [[1.5, '1,5 mm (Welle 3 mm)'], [2, '2 mm (Welle 4 mm)'], ...[4, 5, 10, 15, 20].map(r => [r, `${r} mm`])];
    felder.auswahl(box, 'Radius', radien, t.radius,
      v => ed.aendere(() => { t.radius = v; }, `${t.id}: Radius ${String(v).replace('.', ',')} mm.`));
    felder.auswahl(box, 'Am Seil', [['gewicht', 'Gewicht'], ['kraftmesser', 'Kraftmesser']], t.ende || 'gewicht',
      v => ed.aendere(() => { t.ende = v; }, v === 'kraftmesser' ? `${t.id}: Kraftmesser am Seil – hält die Achse fest.` : `${t.id}: Gewicht am Seil.`));
    if (t.ende === 'kraftmesser') {
      felder.auswahl(box, 'Messbereich', [0.5, 1, 2, 5, 10, 20, 50].map(n => [n, `bis ${String(n).replace('.', ',')} N`]), t.bereich ?? 1,
        v => ed.aendere(() => { t.bereich = v; }));
      felder.zeile(box, 'Wirkung', 'hält die Achse fest');
    } else {
      felder.zahl(box, 'Masse', t.masse, 'g', v => {
        if (v <= 0 || v > 5000) { ed.status('Die Masse muss zwischen 1 und 5000 g liegen.'); ed.aktualisiere(); return; }
        ed.aendere(() => { t.masse = v; });
      });
    }
  };

  /* Kraftmesser: Anzeige nur bei laufender Simulation */
  function kraft(t) {
    const b = GL.sim && GL.sim.laeuft ? GL.sim.letzter : null;
    return b && b.kraefte ? b.kraefte[t.id] || 0 : 0;
  }

  ed.typen.kraftmesser = {
    name: 'Kraftmesser',
    radius: t => t.hebel * 10 + 10,
    setze: (m, p) => ed.setzeZubehoer(m, p, 'kraftmesser', 'Kraftmesser', { hebel: 10, bereich: 10 }),
    messwert(t) {
      const F_ = kraft(t);
      return F_ > t.bereich ? `> ${t.bereich} N` : `${Z.formatZahl(F_, 2)} N`;
    },

    zeichne(t, g, info) {
      const f = F(), L = t.hebel * 10;
      const rand = info.markiert ? '#0f172a' : '#9a3412';
      // Hebelstange nach rechts
      f.el('rect', { x: -3, y: -2, width: L + 5, height: 4, rx: 1.5, fill: '#f97316', stroke: rand, 'stroke-width': f.px(info.markiert ? 2.5 : 1) }, g);
      // Federkraftmesser hängt am Stangenende nach unten
      const x = L, oben = 6, rohr = 34;
      f.el('line', { x1: x, y1: 0, x2: x, y2: oben, stroke: '#334155', 'stroke-width': f.px(1.5) }, g);
      f.el('rect', { x: x - 3.5, y: oben, width: 7, height: rohr, rx: 3, fill: '#f8fafc', stroke: '#334155', 'stroke-width': f.px(1) }, g);
      const anteil = Math.min(1, kraft(t) / t.bereich);
      f.el('rect', { x: x - 3.5, y: oben + 3, width: 7, height: 4 + anteil * (rohr - 10), fill: '#dc2626', opacity: 0.85 }, g);
      for (let i = 0; i <= 10; i++) {
        f.el('line', { x1: x + 3.5, y1: oben + 5 + i * (rohr - 10) / 10, x2: x + (i % 5 ? 2 : 1), y2: oben + 5 + i * (rohr - 10) / 10,
          stroke: '#334155', 'stroke-width': f.px(0.8) }, g);
      }
      f.el('line', { x1: x, y1: oben + rohr, x2: x, y2: oben + rohr + 8, stroke: '#334155', 'stroke-width': f.px(1.5) }, g);
      // Anzeige neben der Skala
      const b = f.px(84), h = f.px(42), dx = x + 6, dy = oben + 4;
      f.el('rect', { x: dx, y: dy, width: b, height: h, rx: f.px(5), fill: '#0f172a', stroke: rand, 'stroke-width': f.px(1) }, g);
      for (const [text, zeile, farbe] of [[ed.typen.kraftmesser.messwert(t), 0, '#4ade80'], [t.id, 1, '#94a3b8']]) {
        const tx = f.el('text', { x: dx + b - f.px(8), y: dy + f.px(16 + 18 * zeile), 'text-anchor': 'end', fill: farbe,
          'font-size': f.px(13), 'font-family': 'ui-monospace, Menlo, Consolas, monospace' }, g);
        tx.textContent = text;
      }
    },

    eigenschaften(t, box, felder) {
      felder.zeile(box, 'Achse', t.achse);
      felder.zahl(box, 'Hebelstange', t.hebel, 'cm', v => {
        if (v < 0.5 || v > 100) { ed.status('Die Hebelstange muss zwischen 0,5 und 100 cm lang sein.'); ed.aktualisiere(); return; }
        ed.aendere(() => { t.hebel = v; }, `${t.id}: Kraftmesser ${Z.formatZahl(v, 2)} cm von der Achse entfernt.`);
      });
      felder.auswahl(box, 'Messbereich', [1, 2, 5, 10, 20, 50].map(n => [n, `bis ${n} N`]), t.bereich,
        v => ed.aendere(() => { t.bereich = v; }));
      felder.zeile(box, 'Wirkung', 'hält die Achse fest');
    },
  };
})();
