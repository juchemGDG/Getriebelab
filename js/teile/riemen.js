/* GetriebeLab – Zugmittel: Riemenscheibe (Bauteil) und Riemen (Werkzeug „zwei Scheiben anklicken“).
   Riemenscheibe: { id, typ: 'riemenscheibe', achse, d (mm), ebene }
   Riemen: { id, typ: 'riemen', von, bis, gekreuzt, spannung: 'locker' | 'mittel' | 'straff' } in modell.zugmittel.
   Ketten (js/teile/kette.js) benutzen dieselbe Zeichnung und dasselbe Werkzeug. */
'use strict';

(function () {
  const M = GL.modell, Z = GL.zahlen, K = GL.kinematik;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const $ = id => document.getElementById(id);
  const mm = v => Z.formatGroesse(v, 'mm', 2);

  const DURCHMESSER = [10, 15, 20, 25, 30, 40, 50, 60];
  const SPANNUNG = [['locker', 'locker'], ['mittel', 'mittel'], ['straff', 'straff']];

  /* Name, Radius und Durchmesser einer Scheibe (Teilkreis-Anzeige wie beim Stirnrad) */
  ed.beschrifteScheibe = function (t, g, r, extra = [], mitRadius = true) {
    const f = F(), an = ed.anzeige;
    if (an.masse && mitRadius) {
      const w = { 1: -Math.PI / 4, 2: -3 * Math.PI / 4, 3: Math.PI / 4 }[t.ebene] || -Math.PI / 4;
      const ex = r * Math.cos(w), ey = r * Math.sin(w);
      f.el('line', { x1: 0, y1: 0, x2: ex, y2: ey, stroke: '#0f172a', 'stroke-width': f.px(1.2) }, g);
      const tx = ex + Math.cos(w) * f.px(6), ty = ey + Math.sin(w) * f.px(8), anker = Math.cos(w) >= 0 ? 'start' : 'end';
      ed.text(g, tx, ty, `r = ${Z.formatZahl(r, 2)} mm`, { anker });
      ed.text(g, tx, ty + f.px(14), `d = ${Z.formatZahl(2 * r, 2)} mm`, { anker, farbe: '#475569' });
    }
    const zeilen = [];
    if (an.namen) zeilen.push([t.id, true]);
    zeilen.push(...extra);
    zeilen.forEach(([text, fett], i) => ed.text(g, 0, f.px(16) + i * f.px(14), text, { fett }));
  };

  /* Setzen wie beim Stirnrad: auf eine Achse stecken (nächste freie Ebene) oder mit eigener Achse */
  ed.setzeScheibe = function (m, p, typ, name, daten) {
    const achse = ed.achseBei(m, p);
    if (achse) {
      const ebene = ed.freieEbene(m, achse.id);
      if (!ebene) { ed.status(`Auf Achse ${achse.id} ist kein Platz mehr (höchstens 3 Ebenen).`); return null; }
      const t = M.neuesTeil(m, typ, achse.id, Object.assign({ ebene }, daten));
      return { id: t.id, meldung: `${name} ${t.id} auf Achse ${achse.id} gesteckt (Ebene ${ebene}).` };
    }
    const a = M.neueAchse(m, p.x, p.y, false);
    return M.neuesTeil(m, typ, a.id, Object.assign({ ebene: 1 }, daten)).id;
  };

  ed.typen.riemenscheibe = {
    name: 'Riemenscheibe',
    getriebeteil: true,
    radius: t => t.d / 2 + 1.5,
    setze: (m, p, daten) => ed.setzeScheibe(m, p, 'riemenscheibe', 'Riemenscheibe', { d: daten.d || 20 }),

    zeichne(t, g, info) {
      const f = F(), r = t.d / 2, farbe = ed.FARBE_EBENE[t.ebene] || ed.FARBE_EBENE[1];
      const rand = info.markiert ? '#0f172a' : farbe.rand, sw = f.px(info.markiert ? 2.5 : 1);
      f.el('circle', { r: r + 1.5, fill: farbe.fuellung, 'fill-opacity': 0.35, stroke: rand, 'stroke-width': sw }, g);   // Bordscheibe
      f.el('circle', { r, fill: '#e2e8f0', stroke: rand, 'stroke-width': f.px(1) }, g);                                     // Lauffläche
      const w = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI;
      const sp = f.el('g', { transform: `rotate(${w})`, 'pointer-events': 'none' }, g);
      for (let i = 0; i < 3; i++) {
        const a = i * 2 * Math.PI / 3;
        f.el('line', { x1: 2.5 * Math.cos(a), y1: 2.5 * Math.sin(a), x2: (r - 1) * Math.cos(a), y2: (r - 1) * Math.sin(a),
          stroke: farbe.rand, 'stroke-width': Math.min(2, r / 5), 'stroke-linecap': 'round' }, sp);
      }
      f.el('circle', { r: 2.5, fill: '#cbd5e1', stroke: farbe.rand, 'stroke-width': f.px(1) }, g);
      const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
      ed.beschrifteScheibe(t, oben, r);
    },

    eigenschaften(t, box, felder) {
      const m = ed.modell, a = M.achseVon(m, t);
      felder.auswahl(box, 'Durchmesser', DURCHMESSER.map(x => [x, `${x} mm`]), t.d,
        v => ed.aendere(() => { t.d = v; }, `${t.id}: Durchmesser ${v} mm.`));
      felder.auswahl(box, 'Ebene', ed.EBENEN, t.ebene, v => {
        const besetzt = M.teileAuf(m, t.achse).find(x => x !== t && x.ebene === v);
        if (besetzt) { ed.status(`Ebene ${v} auf Achse ${t.achse} ist schon von ${besetzt.id} belegt.`); ed.aktualisiere(); return; }
        ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`);
      });
      felder.zeile(box, 'Radius r', mm(t.d / 2));
      felder.zeile(box, 'Achse', a.id);
      const z = (m.zugmittel || []).filter(x => x.von === t.id || x.bis === t.id).map(x => x.id);
      felder.zeile(box, 'Riemen', z.length ? z.join(', ') : '–');
    },
  };

  /* ─── Riemen und Ketten zeichnen ─────────────────────────── */

  const PROBLEM = {
    ebene: (z, p) => `${z.id}: ${p.a.id} und ${p.b.id} liegen in verschiedenen Ebenen – ${z.typ === 'kette' ? 'die Kette' : 'der Riemen'} läuft nicht.`,
    'zu-eng': (z, p) => `${z.id}: ${p.a.id} und ${p.b.id} stehen zu nah beieinander.`,
    achse: (z, p) => `${z.id}: ${p.a.id} und ${p.b.id} sitzen auf derselben Achse.`,
  };

  /* Umlauf um zwei Kreise: äußere Tangenten (offen) oder innere (gekreuzt) mit Bögen */
  function umlauf(A, r1, B, r2, gekreuzt) {
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    const e = w => ({ x: Math.cos(w), y: Math.sin(w) });
    const P = (C, r, w, s = 1) => ({ x: C.x + s * r * e(w).x, y: C.y + s * r * e(w).y });
    const f = v => v.toFixed(3);
    if (!gekreuzt) {
      const al = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
      const p1p = P(A, r1, th + al), p2p = P(B, r2, th + al), p2m = P(B, r2, th - al), p1m = P(A, r1, th - al);
      return `M ${f(p1p.x)} ${f(p1p.y)} L ${f(p2p.x)} ${f(p2p.y)} A ${r2} ${r2} 0 ${2 * al > Math.PI ? 1 : 0} 0 ${f(p2m.x)} ${f(p2m.y)}`
        + ` L ${f(p1m.x)} ${f(p1m.y)} A ${r1} ${r1} 0 ${2 * Math.PI - 2 * al > Math.PI ? 1 : 0} 0 ${f(p1p.x)} ${f(p1p.y)} Z`;
    }
    const al = Math.acos(Math.max(-1, Math.min(1, (r1 + r2) / d)));
    const p1p = P(A, r1, th + al), p2p = P(B, r2, th + al, -1), p2m = P(B, r2, th - al, -1), p1m = P(A, r1, th - al);
    return `M ${f(p1p.x)} ${f(p1p.y)} L ${f(p2p.x)} ${f(p2p.y)} A ${r2} ${r2} 0 1 1 ${f(p2m.x)} ${f(p2m.y)}`
      + ` L ${f(p1m.x)} ${f(p1m.y)} A ${r1} ${r1} 0 1 0 ${f(p1p.x)} ${f(p1p.y)} Z`;
  }

  let letzterStand = '';
  function zeichneZugmittel() {
    const f = F(), m = ed.modell, meldungen = [];
    for (const p of K.zugmittelPruefen(m)) {
      if (p.art === 'fehlt') continue;
      const z = p.z, markiert = ed.auswahl.has(z.id);
      const g = f.el('g', { 'data-id': z.id, class: 'zugmittel zugmittel-' + p.art }, f.szene);
      if (p.art !== 'ok') {
        f.el('line', { x1: p.A.x, y1: p.A.y, x2: p.B.x, y2: p.B.y, stroke: 'transparent', 'stroke-width': f.px(14) }, g);
        f.el('line', { x1: p.A.x, y1: p.A.y, x2: p.B.x, y2: p.B.y, stroke: '#dc2626', 'stroke-width': f.px(markiert ? 2.5 : 1.5),
          'stroke-dasharray': [6, 4].map(f.px).join(' ') }, g);
        const mx = (p.A.x + p.B.x) / 2, my = (p.A.y + p.B.y) / 2;
        f.el('circle', { cx: mx, cy: my, r: f.px(8), fill: '#dc2626', stroke: '#fff', 'stroke-width': f.px(1.5) }, g);
        f.el('text', { x: mx, y: my, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#fff', 'font-size': f.px(11),
          'font-weight': 'bold', 'font-family': 'Helvetica, Arial, sans-serif' }, g).textContent = '!';
        const text = PROBLEM[p.art](z, p);
        f.el('title', {}, g).textContent = text;
        meldungen.push(text);
        continue;
      }
      const d = umlauf(p.A, p.r1, p.B, p.r2, z.gekreuzt);
      const lauf = -(ed.drehwinkel.get(p.A.id) || 0) * p.r1;   // der Riemen läuft mit der Umfangsgeschwindigkeit
      f.el('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': f.px(14) }, g);
      if (z.typ === 'kette') {
        f.el('path', { d, fill: 'none', stroke: markiert ? '#2563eb' : '#334155', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, g);
        f.el('path', { d, fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.2, 'stroke-dasharray': '2.5 2.5', 'stroke-dashoffset': lauf, 'pointer-events': 'none' }, g);
      } else {
        f.el('path', { d, fill: 'none', stroke: markiert ? '#2563eb' : '#7c2d12', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, g);
        f.el('path', { d, fill: 'none', stroke: '#fdba74', 'stroke-width': 0.5, 'stroke-dasharray': '4 6', 'stroke-dashoffset': lauf, 'pointer-events': 'none' }, g);
      }
    }
    // neue Probleme in die Statuszeile
    const stand = meldungen.join('|');
    if (stand !== letzterStand && meldungen.length) ed.status(meldungen[0], 8000);
    letzterStand = stand;
  }
  ed.nachTeilen.push(zeichneZugmittel);

  const eigenschaftenZug = (z, box, felder) => {
    felder.zeile(box, 'von', z.von);
    felder.zeile(box, 'bis', z.bis);
    felder.auswahl(box, 'Art', [[false, 'offen (gleichsinnig)'], [true, 'gekreuzt (gegensinnig)']], !!z.gekreuzt,
      v => ed.aendere(() => { z.gekreuzt = v; }, `${z.id}: ${v ? 'gekreuzt' : 'offen'}.`));
    if (z.typ === 'riemen') {
      felder.auswahl(box, 'Spannung', SPANNUNG, z.spannung || 'mittel', v => ed.aendere(() => { z.spannung = v; }, `${z.id}: Spannung ${v}.`));
    }
    const p = K.zugmittelPruefen(ed.modell).find(x => x.z.id === z.id);
    felder.zeile(box, 'Zustand', !p || p.art === 'ok' ? 'läuft' : 'läuft nicht');
    ed.zeileWirkungsgrad(box, z.typ);
  };
  ed.typen.riemen = { name: 'Riemen', eigenschaften: eigenschaftenZug };
  ed.typen.kette = { name: 'Kette', eigenschaften: eigenschaftenZug };

  /* ─── Werkzeug: zwei Scheiben (oder Kettenräder) nacheinander anklicken ─── */
  ed.werkzeuge = ed.werkzeuge || {};
  function zugWerkzeug(typ, scheibe, name, einzahl, mehrzahl) {
    const knopf = () => document.querySelector(`#palette [data-werkzeug="${typ}"]`);
    const w = {
      erste: null,
      start() {
        if (ed.werkzeug === w) return w.ende();
        if (ed.werkzeug) ed.werkzeug.ende();
        if (ed.modell.teile.filter(t => t.typ === scheibe).length < 2) {
          ed.status(`Für ${name === 'Riemen' ? 'einen Riemen' : 'eine Kette'} braucht es zwei ${mehrzahl}.`);
          return;
        }
        ed.werkzeug = w;
        ed.auswahl.clear();
        ed.aktualisiere();
        knopf() && knopf().classList.add('aktiv');
        $('sidebar').classList.remove('open');
        ed.status(`${name}: erstes Teil (${einzahl}) anklicken (Esc bricht ab).`, 0);
      },
      klick(id) {
        const m = ed.modell;
        let t = M.finde(m, id);
        if (t && M.istAchse(m, id)) t = M.teileAuf(m, id).find(x => x.typ === scheibe);
        if (!t || t.typ !== scheibe) { ed.status(`Bitte ein Teil vom Typ ${einzahl} anklicken.`, 0); return; }
        if (!w.erste) {
          w.erste = t.id;
          ed.auswahl = new Set([t.id]);
          ed.aktualisiere();
          ed.status(`${name}: ${t.id} gewählt – jetzt die zweite anklicken.`, 0);
          return;
        }
        if (t.id === w.erste) return;
        const von = w.erste;
        if ((m.zugmittel || []).some(x => (x.von === von && x.bis === t.id) || (x.von === t.id && x.bis === von))) {
          w.ende(); ed.status(`${von} und ${t.id} sind schon verbunden.`); return;
        }
        let neu = null;
        ed.aendere(mm => { neu = M.neuesZugmittel(mm, typ, von, t.id, typ === 'riemen' ? { gekreuzt: false, spannung: 'mittel' } : { gekreuzt: false }); });
        w.ende();
        ed.auswahl = new Set([neu.id]);
        ed.aktualisiere();
        const p = K.zugmittelPruefen(ed.modell).find(x => x.z.id === neu.id);
        ed.status(p.art === 'ok' ? `${name} ${neu.id} verbindet ${von} und ${t.id}.` : PROBLEM[p.art](neu, p), p.art === 'ok' ? 4000 : 8000);
      },
      ende() {
        w.erste = null;
        ed.werkzeug = null;
        knopf() && knopf().classList.remove('aktiv');
      },
    };
    return w;
  }
  ed.werkzeuge.riemen = zugWerkzeug('riemen', 'riemenscheibe', 'Riemen', 'Riemenscheibe', 'Riemenscheiben');
  ed.zugWerkzeug = zugWerkzeug;
})();
