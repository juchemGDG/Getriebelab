/* GetriebeLab – Bauteil Zahnstange (Drehung ↔ Längsbewegung).
   Teil: { id, typ: 'zahnstange', achse (Führung, schub: true), pos, modul, laenge (mm), ebene,
           seite (±1: dorthin zeigen die Zähne), ende: 'frei' | 'hand' | 'kraftmesser' | 'gewicht',
           richtung (±1), v (mm/s), kraft (N), bereich (N), masse (g) }
   Der „Drehwinkel“ der Führung ist der Weg der Zahnstange in mm (js/kern/kinematik.js). */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell, Z = GL.zahlen, P = GL.physik;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const mm = v => Z.formatGroesse(v, 'mm', 2);
  const HELL = { 1: '#93c5fd', 2: '#6ee7b7', 3: '#fcd34d' };
  const RAND = { 1: '#1e40af', 2: '#065f46', 3: '#92400e' };

  const weg = t => ed.drehwinkel.get(t.achse) || 0;
  function pfeil(t, wert) {
    const a = M.achseVon(ed.modell, t), v = a && a.lage === 'v';
    if (Math.abs(wert) < 1e-6) return '';
    return wert > 0 ? (v ? '↓' : '→') : (v ? '↑' : '←');
  }
  function kraft(t) {
    const b = GL.sim && GL.sim.laeuft ? GL.sim.letzter : null;
    return b && b.kraefte ? b.kraefte[t.id] || 0 : 0;
  }

  /* gezahnte Kante: Zahnfuß bei b = −s·1,25 m, Zahnkopf bei b = s·m, Teilung π·m */
  function umriss(t) {
    const m = t.modul, s = t.seite || -1, h = t.laenge / 2, p = Math.PI * m;
    const kopf = s * m, fuss = -s * 1.25 * m, ruecken = -s * 5.25 * m;
    const pkt = [[-h, ruecken], [-h, fuss]];
    for (let x0 = -h; x0 + p <= h + 1e-9; x0 += p) {
      pkt.push([x0 + 0.15 * p, fuss], [x0 + 0.35 * p, kopf], [x0 + 0.65 * p, kopf], [x0 + 0.85 * p, fuss], [x0 + p, fuss]);
    }
    pkt.push([h, fuss], [h, ruecken]);
    return 'M ' + pkt.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L ') + ' Z';
  }

  ed.typen.zahnstange = {
    name: 'Zahnstange',
    getriebeteil: true,
    aufLinie: true,
    radius: t => t.laenge / 2,
    messwert(t) {
      if (t.ende === 'kraftmesser') {
        const f = kraft(t);
        return f > t.bereich ? `> ${t.bereich} N` : `${Z.formatZahl(f, 2)} N`;
      }
      const w = weg(t);
      return `${Z.formatZahl(Math.abs(w), 1)} mm ${pfeil(t, w)}`.trim();
    },

    setze(m, p, daten) {
      const f = M.neueAchse(m, p.x, p.y, false, 'h', 160);
      f.schub = true;
      const t = M.neuesTeil(m, 'zahnstange', f.id, { modul: daten.modul || 1, laenge: 100, ebene: 1, pos: 0, seite: -1,
        ende: 'frei', richtung: 1, v: 10, kraft: 10, bereich: 10, masse: 100 });
      return { id: t.id, meldung: `Zahnstange ${t.id} in ihrer Führung ${f.id} eingesetzt. Ein Stirnrad an der Zahnseite treibt sie an.` };
    },

    zeichne() {},   // läuft nur in ihrer Führung

    zeichneLinie(t, g, info) {
      const f = F(), s = t.seite || -1, h = t.laenge / 2, m = t.modul;
      const lok = f.el('g', { transform: `translate(${weg(t)} 0)` }, info.lokal);
      const rand = info.markiert ? '#0f172a' : (RAND[t.ebene] || RAND[1]);
      f.el('path', { d: umriss(t), fill: HELL[t.ebene] || HELL[1], stroke: rand, 'stroke-width': f.px(info.markiert ? 2.5 : 1),
        'stroke-linejoin': 'round' }, lok);
      // Maßstab auf dem Rücken (alle 10 mm), damit man den Weg auch ablesen kann
      let d = '';
      for (let x = -Math.floor(h / 10) * 10; x <= h; x += 10) d += ` M ${x} ${-s * 5.25 * m} l 0 ${s * (x % 50 === 0 ? 2.5 : 1.5) * m}`;
      f.el('path', { d, stroke: rand, 'stroke-width': f.px(1), 'pointer-events': 'none' }, lok);
      // Teilgerade als Strich-Punkt-Linie
      if (ed.anzeige.teilkreis) {
        f.el('line', { x1: -h, y1: 0, x2: h, y2: 0, stroke: '#0f172a', 'stroke-width': f.px(1),
          'stroke-dasharray': [10, 3, 2, 3].map(f.px).join(' '), 'pointer-events': 'none' }, lok);
      }
      zeichneEnde(t, g, info, lok, h);
      if (ed.anzeige.namen) {
        const q = info.p(weg(t), -s * (5.25 * m + f.px(12)));
        ed.text(g, q.x, q.y, t.id, { fett: true });
      }
    },

    eigenschaften(t, box, felder) {
      const m = ed.modell, a = M.achseVon(m, t), senkrecht = a.lage === 'v';
      felder.auswahl(box, 'Modul', G.MODULE.map(x => [x, String(x)]), t.modul,
        v => ed.aendere(() => { t.modul = v; }, `${t.id}: Modul ${v}.`));
      felder.auswahl(box, 'Länge', [60, 100, 150, 200].map(x => [x, `${x} mm`]), t.laenge,
        v => ed.aendere(() => { t.laenge = v; a.laenge = Math.max(a.laenge, v + 20); }));
      felder.auswahl(box, 'Ebene', ed.EBENEN, t.ebene, v => ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`));
      felder.auswahl(box, 'Zähne zeigen', senkrecht ? [[-1, 'links'], [1, 'rechts']] : [[-1, 'oben'], [1, 'unten']], t.seite || -1,
        v => ed.aendere(() => { t.seite = v; }));
      felder.zeile(box, 'Teilung', mm(Math.PI * t.modul));
      const enden = [['frei', 'frei'], ['hand', 'Hand schiebt'], ['kraftmesser', 'Kraftmesser']];
      if (senkrecht) enden.push(['gewicht', 'Gewicht']);
      felder.auswahl(box, 'Am Ende', enden, t.ende, v => ed.aendere(() => { t.ende = v; }, `${t.id}: am Ende ${enden.find(e => e[0] === v)[1]}.`));
      if (t.ende === 'gewicht' && !senkrecht) felder.zeile(box, 'Hinweis', 'Gewicht nur an senkrechter Stange');
      if (t.ende === 'hand') {
        felder.auswahl(box, 'Richtung', senkrecht ? [[1, 'nach unten'], [-1, 'nach oben']] : [[1, 'nach rechts'], [-1, 'nach links']], t.richtung,
          v => ed.aendere(() => { t.richtung = v; }));
        felder.auswahl(box, 'Tempo', [5, 10, 20, 50].map(x => [x, `${x} mm/s`]), t.v, v => ed.aendere(() => { t.v = v; }));
        felder.zahl(box, 'Kraft', t.kraft, 'N', v => {
          if (v < 0 || v > 200) { ed.status('Die Kraft muss zwischen 0 und 200 N liegen.'); ed.aktualisiere(); return; }
          ed.aendere(() => { t.kraft = v; });
        });
      } else if (t.ende === 'kraftmesser') {
        felder.auswahl(box, 'Messbereich', [1, 2, 5, 10, 20, 50].map(n => [n, `bis ${n} N`]), t.bereich, v => ed.aendere(() => { t.bereich = v; }));
        felder.zeile(box, 'Wirkung', 'hält die Zahnstange fest');
      } else if (t.ende === 'gewicht') {
        felder.zahl(box, 'Masse', t.masse, 'g', v => {
          if (v <= 0 || v > 5000) { ed.status('Die Masse muss zwischen 1 und 5000 g liegen.'); ed.aktualisiere(); return; }
          ed.aendere(() => { t.masse = v; });
        });
      }
      felder.zeile(box, 'Führung', a.id);
      const kontakte = ed.eingriffeVon ? ed.eingriffeVon(t.id) : [];
      felder.zeile(box, 'Eingriff', kontakte.length ? kontakte.join(', ') : '–');
      ed.zeileWirkungsgrad(box, 'zahnstange');
    },
  };

  /* Was am Ende (+u) der Zahnstange hängt */
  function zeichneEnde(t, g, info, lok, h) {
    const f = F(), x = h, rand = info.markiert ? '#2563eb' : '#334155';
    if (t.ende === 'hand') {
      f.el('rect', { x, y: -3, width: 8, height: 6, rx: 2, fill: '#1d4ed8', stroke: rand, 'stroke-width': f.px(1) }, lok);
      const r = t.richtung || 1, sp = x + 10 + (r > 0 ? 8 : 0);
      f.el('path', { d: `M ${x + 10 + (r > 0 ? 0 : 8)} 0 H ${sp} M ${sp} 0 l ${-r * 3} -2.5 M ${sp} 0 l ${-r * 3} 2.5`, stroke: '#1d4ed8',
        'stroke-width': f.px(2), fill: 'none', 'stroke-linecap': 'round', 'pointer-events': 'none' }, lok);
    } else if (t.ende === 'kraftmesser') {
      // Federkraftmesser in Verlängerung der Stange, am Gestell eingehängt
      f.el('line', { x1: x, y1: 0, x2: x + 4, y2: 0, stroke: '#334155', 'stroke-width': f.px(1.5) }, lok);
      f.el('rect', { x: x + 4, y: -3.5, width: 30, height: 7, rx: 3, fill: '#f8fafc', stroke: '#334155', 'stroke-width': f.px(1) }, lok);
      const anteil = Math.min(1, kraft(t) / t.bereich);
      f.el('rect', { x: x + 7, y: -3.5, width: 4 + anteil * 20, height: 7, fill: '#dc2626', opacity: 0.85 }, lok);
      f.el('line', { x1: x + 34, y1: 0, x2: x + 40, y2: 0, stroke: '#334155', 'stroke-width': f.px(1.5) }, lok);
      f.el('path', { d: `M ${x + 40} -5 V 5`, stroke: '#334155', 'stroke-width': f.px(2.5) }, lok);
      const q = info.p(weg(t) + x + 22, (info.lage === 'v' ? 1 : -1) * 0);
      const b = f.px(84), hh = f.px(42), dx = q.x + (info.lage === 'v' ? f.px(14) : -b / 2), dy = q.y + (info.lage === 'v' ? -hh / 2 : f.px(14));
      f.el('rect', { x: dx, y: dy, width: b, height: hh, rx: f.px(5), fill: '#0f172a', stroke: rand, 'stroke-width': f.px(1) }, g);
      for (const [text, zeile, farbe] of [[ed.typen.zahnstange.messwert(t), 0, '#4ade80'], [t.id, 1, '#94a3b8']]) {
        const tx = f.el('text', { x: dx + b - f.px(8), y: dy + f.px(16 + 18 * zeile), 'text-anchor': 'end', fill: farbe,
          'font-size': f.px(13), 'font-family': 'ui-monospace, Menlo, Consolas, monospace' }, g);
        tx.textContent = text;
      }
    } else if (t.ende === 'gewicht') {
      const hoehe = Math.min(30, 6 + t.masse / 25);
      f.el('line', { x1: x, y1: 0, x2: x + 6, y2: 0, stroke: '#92400e', 'stroke-width': f.px(1.8) }, lok);
      f.el('rect', { x: x + 6, y: -7, width: hoehe, height: 14, rx: 1.5, fill: '#44403c', stroke: rand, 'stroke-width': f.px(1) }, lok);
      const q = info.p(weg(t) + x + 6 + hoehe / 2, 0);
      ed.text(g, q.x, q.y, `${Z.formatZahl(t.masse, 0)} g`, { farbe: '#fff', groesse: 11, fett: true }).setAttribute('stroke', '#44403c');
    }
  }

  /* Simulation anhalten, wenn eine Zahnstange am Ende ist */
  ed.zahnstangeAmEnde = function () {
    const dw = Object.fromEntries(ed.drehwinkel);
    return ed.modell.teile.find(t => t.typ === 'zahnstange' && P.zahnstangeAmEnde(ed.modell, t, dw)) || null;
  };
})();
