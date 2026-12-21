/* GetriebeLab – Planetengetriebe: Hohlrad und Steg (Planetenträger).
   Hohlrad: { id, typ: 'hohlrad', achse, modul, z, ebene } – Innenverzahnung, Teilkreis d = m · z
   Steg:    { id, typ: 'steg', achse, ebene: 0.5, arm } – trägt die Planetenachsen (achse.steg = Steg-Id)
   Sonne, Hohlrad und Steg sitzen auf eigenen Achsen an derselben Stelle (gleichachsig).
   Planetenachsen laufen beim Drehen des Stegs mit um; im Modell bleibt ihre Ausgangslage stehen,
   gezeichnet wird mit ed.ort(achse). */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell, Z = GL.zahlen, K = GL.kinematik;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const mm = v => Z.formatGroesse(v, 'mm', 2);
  const gleicherOrt = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;

  /* Achse trägt ein Hohlrad oder einen Steg (dann bekommt ein Stirnrad dort eine eigene Achse) */
  ed.istTraeger = (m, achse) => M.teileAuf(m, achse.id).some(t => t.typ === 'hohlrad' || t.typ === 'steg');

  /* Ort einer Achse, wie er gerade zu sehen ist (Planetenachsen drehen mit dem Steg um) */
  ed.ort = function (a, m = ed.modell) {
    const s = a && a.steg ? K.stegAchse(m, a) : null;
    if (!s) return { x: a.x, y: a.y };
    const w = ed.drehwinkel.get(s.id) || 0, c = Math.cos(w), sn = Math.sin(w);
    const dx = a.x - s.x, dy = a.y - s.y;
    return { x: s.x + dx * c - dy * sn, y: s.y + dx * sn + dy * c };
  };
  /* Punkt eines Eingriffs mitdrehen, wenn ein Planetenrad beteiligt ist */
  ed.ortEingriff = function (e, m = ed.modell) {
    for (const id of [e.a, e.b]) {
      const t = M.finde(m, id), a = t && M.achseVon(m, t);
      if (a && a.steg) {
        const s = K.stegAchse(m, a), w = ed.drehwinkel.get(s.id) || 0, c = Math.cos(w), sn = Math.sin(w);
        const dx = e.punkt.x - s.x, dy = e.punkt.y - s.y;
        return { x: s.x + dx * c - dy * sn, y: s.y + dx * sn + dy * c };
      }
    }
    return e.punkt;
  };

  const planetenAchsen = (m, steg) => m.achsen.filter(a => a.steg === steg.id);

  /* Reichweite eines Stegs: bis an das Hohlrad in seiner Mitte, sonst Armlänge + 15 mm */
  function reichweite(m, steg) {
    const sa = M.achseVon(m, steg);
    const ring = m.teile.find(t => t.typ === 'hohlrad' && gleicherOrt(M.achseVon(m, t), sa));
    return ring ? G.teilkreis(ring.modul, ring.z) / 2 : (steg.arm || 25) + 15;
  }
  /* Steg, in dessen Bereich der Punkt liegt (dort gesetzte Stirnräder werden Planetenräder) */
  ed.stegBei = function (m, p) {
    let beste = null, bd = Infinity;
    for (const st of m.teile) {
      if (st.typ !== 'steg') continue;
      const sa = M.achseVon(m, st), d = Math.hypot(p.x - sa.x, p.y - sa.y);
      if (d > 4 && d <= reichweite(m, st) && d < bd) { beste = st; bd = d; }
    }
    return beste;
  };

  /* Zubehör auf Hohlrad oder Steg: Punkt auf dem Kranz bzw. auf einem Arm */
  ed.planetUnter = function (m, p) {
    let beste = null, br = Infinity;
    for (const t of m.teile) {
      const a = M.achseVon(m, t);
      if (t.typ === 'hohlrad') {
        const d = Math.hypot(p.x - a.x, p.y - a.y), aussen = G.hohlradAussen(t.modul, t.z);
        if (d >= G.teilkreis(t.modul, t.z) / 2 - t.modul && d <= aussen && aussen < br) { beste = a; br = aussen; }
      } else if (t.typ === 'steg') {
        for (const q of armEnden(m, t)) {
          const lx = q.x - a.x, ly = q.y - a.y, L2 = lx * lx + ly * ly || 1;
          const s = Math.max(0, Math.min(1, ((p.x - a.x) * lx + (p.y - a.y) * ly) / L2));
          const d = Math.hypot(p.x - a.x - s * lx, p.y - a.y - s * ly);
          if (d <= 3 && Math.hypot(p.x - a.x, p.y - a.y) > 3 && br === Infinity) beste = a;
        }
      }
    }
    return beste;
  };

  /* Armenden (wie zu sehen): Planetenachsen, sonst zwei Arme der Länge arm */
  function armEnden(m, steg) {
    const sa = M.achseVon(m, steg), pl = planetenAchsen(m, steg);
    if (pl.length) return pl.map(a => ed.ort(a, m));
    const w = ed.drehwinkel.get(sa.id) || 0, L = steg.arm || 25;
    return [0, Math.PI].map(v => ({ x: sa.x + L * Math.cos(w + v), y: sa.y + L * Math.sin(w + v) }));
  }

  /* Feststeller am Hohlrad außen am Kranz, am Steg am ersten Arm (sonst säße er auf der Sonne) */
  ed.zubehoerVersatz = function (t, m = ed.modell) {
    const a = M.achseVon(m, t);
    if (!a) return null;
    const traeger = M.teileAuf(m, a.id);
    const ring = traeger.find(x => x.typ === 'hohlrad');
    if (ring) return { x: 0, y: -(G.hohlradAussen(ring.modul, ring.z) + 4) };
    const steg = traeger.find(x => x.typ === 'steg');
    if (steg) {
      const q = armEnden(m, steg)[0], o = ed.ort(a, m), dx = q.x - o.x, dy = q.y - o.y, L = Math.hypot(dx, dy) || 1;
      const k = Math.min(L - 6, L * 0.55);
      return { x: dx / L * k, y: dy / L * k };
    }
    return null;
  };

  /* Neue gleichachsige Achse an einer vorhandenen Achse – oder freie Achse am Punkt */
  function gleichachsig(m, p) {
    const da = ed.achseBei(m, p);
    return da ? M.neueAchse(m, da.x, da.y, false) : M.neueAchse(m, p.x, p.y, false);
  }

  /* Drehlage: Hohlrad so drehen, dass seine Lücke auf einen Zahn des Planetenrads trifft */
  function richteHohlraederAus() {
    const m = ed.modell, dw = id => ed.drehwinkel.get(id) || 0;
    const fertig = new Set();
    for (const e of ed.eingriffe(m)) {
      if (e.paar !== 'hohlrad' || e.art !== 'greift' || fertig.has(e.a)) continue;
      const h = M.finde(m, e.a), r = M.finde(m, e.b);
      const ha = M.achseVon(m, h), ra = M.achseVon(m, r);
      const phiR = (ed.phasen.get(r.id) || 0) + ed.winkelVon(r);
      const soll = G.phaseInnen(phiR, r.z, ed.ort(ha), ed.ort(ra), h.z);
      const ist = (ed.phasen.get(h.id) || 0) + dw(ha.id);
      ed.phasen.set(h.id, G.naechstePhase(soll, ist, h.z) - dw(ha.id));
      fertig.add(h.id);
    }
  }

  /* ─── Hohlrad ─── */
  const pfade = new Map();
  const pfad = (m, z) => {
    const k = m + '/' + z;
    if (!pfade.has(k)) pfade.set(k, G.hohlradPfad(m, z));
    return pfade.get(k);
  };

  ed.typen.hohlrad = {
    name: 'Hohlrad',
    getriebeteil: true,
    radius: t => G.hohlradAussen(t.modul, t.z),
    setze(m, p, daten) {
      const a = gleichachsig(m, p);
      const t = M.neuesTeil(m, 'hohlrad', a.id, { modul: daten.modul || 1, z: daten.z || 60, ebene: 1 });
      return { id: t.id, meldung: `Hohlrad ${t.id} auf Achse ${a.id} eingesetzt.` };
    },
    zeichne(t, g, info) {
      const f = F(), an = ed.anzeige, farbe = ed.FARBE_EBENE[t.ebene] || ed.FARBE_EBENE[1];
      const w = ((ed.phasen.get(t.id) || 0) + (ed.drehwinkel.get(t.achse) || 0)) * 180 / Math.PI;
      const rad = f.el('g', { transform: `rotate(${w})` }, g);
      f.el('path', { d: pfad(t.modul, t.z), 'fill-rule': 'evenodd', fill: farbe.fuellung, 'fill-opacity': farbe.deckkraft,
        stroke: info.markiert ? '#0f172a' : farbe.rand, 'stroke-width': f.px(info.markiert ? 2.5 : 1), 'stroke-linejoin': 'round' }, rad);
      // Marke am Kranz, damit man das Drehen sieht
      const aussen = G.hohlradAussen(t.modul, t.z), R = G.teilkreis(t.modul, t.z) / 2;
      f.el('circle', { cx: (R + aussen) / 2 + t.modul / 2, cy: 0, r: Math.min(1.5, t.modul), fill: '#fff', 'pointer-events': 'none' }, rad);

      const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
      const linie = { fill: 'none', stroke: '#0f172a', 'pointer-events': 'none' };
      if (an.teilkreis) f.el('circle', Object.assign({ r: R, 'stroke-width': f.px(1), 'stroke-dasharray': [10, 3, 2, 3].map(f.px).join(' ') }, linie), oben);
      if (an.masse) {
        const ri = 3 * Math.PI / 4, ex = R * Math.cos(ri), ey = R * Math.sin(ri);
        f.el('line', Object.assign({ x1: 0, y1: 0, x2: ex, y2: ey, 'stroke-width': f.px(1.2) }, linie), oben);
        f.el('circle', { cx: ex, cy: ey, r: f.px(2.5), fill: '#0f172a' }, oben);
        ed.text(oben, ex * 0.55 - f.px(4), ey * 0.55 - f.px(10), `r = ${Z.formatZahl(R, 2)} mm`, { anker: 'end' });
      }
      const zeilen = [];
      if (an.namen) zeilen.push([t.id, true]);
      if (an.zaehne) zeilen.push([`z = ${t.z}`, false]);
      if (an.modul) zeilen.push([`m = ${t.modul}`, false]);
      zeilen.forEach(([text, fett], i) => ed.text(oben, 0, aussen + f.px(12) + i * f.px(14), text, { fett }));
    },
    eigenschaften(t, box, felder) {
      const m = ed.modell;
      felder.auswahl(box, 'Modul', G.MODULE.map(x => [x, String(x)]), t.modul,
        v => ed.aendere(() => { t.modul = v; }, `${t.id}: Modul ${v}.`));
      felder.auswahl(box, 'Zähnezahl', G.HOHLRAD_ZAEHNE.map(x => [x, String(x)]), t.z,
        v => ed.aendere(() => { t.z = v; }, `${t.id}: ${v} Zähne.`));
      felder.auswahl(box, 'Ebene', ed.EBENEN, t.ebene, v => ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`));
      const d = G.teilkreis(t.modul, t.z);
      felder.zeile(box, 'Teilkreis d', mm(d));
      felder.zeile(box, 'Radius r', mm(d / 2));
      felder.zeile(box, 'Achse', t.achse);
      const kontakte = ed.eingriffeVon ? ed.eingriffeVon(t.id) : [];
      felder.zeile(box, 'Eingriff', kontakte.length ? kontakte.join(', ') : '–');
      ed.zeileWirkungsgrad(box, 'hohlrad');
      void m;
    },
  };

  /* ─── Steg (Planetenträger) ─── */
  ed.typen.steg = {
    name: 'Steg',
    getriebeteil: true,
    radius: t => (t.arm || 25) + 4,
    setze(m, p) {
      const a = gleichachsig(m, p);
      const t = M.neuesTeil(m, 'steg', a.id, { ebene: 0.5, arm: 25 });
      return { id: t.id, meldung: `Steg ${t.id} auf Achse ${a.id}. Stirnräder, die du auf den Steg ziehst, laufen als Planetenräder mit.` };
    },
    zeichne(t, g, info) {
      const f = F(), m = ed.modell;
      const farbe = info.markiert ? '#2563eb' : '#334155';
      for (const q of armEnden(m, t)) {
        const x2 = q.x - info.achse.x, y2 = q.y - info.achse.y;
        f.el('line', { x1: 0, y1: 0, x2, y2, stroke: farbe, 'stroke-width': 5.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.9 }, g);
        f.el('line', { x1: 0, y1: 0, x2, y2, stroke: '#cbd5e1', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-opacity': 0.9 }, g);
      }
      f.el('circle', { r: 4.5, fill: '#cbd5e1', stroke: farbe, 'stroke-width': f.px(info.markiert ? 2.5 : 1.2) }, g);
      if (ed.anzeige.namen) {
        const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
        ed.text(oben, f.px(10), f.px(10), t.id, { fett: true, anker: 'start', farbe: '#334155' });
      }
    },
    eigenschaften(t, box, felder) {
      const pl = planetenAchsen(ed.modell, t);
      felder.zeile(box, 'Achse', t.achse);
      felder.zeile(box, 'Planetenachsen', pl.length ? pl.map(a => a.id).join(', ') : '–');
      felder.zeile(box, 'Hinweis', 'Stirnräder auf dem Steg laufen mit um');
    },
  };

  ed.richteHohlraederAus = richteHohlraederAus;   // aufgerufen am Ende von richteAus (js/eingriffe.js)
})();
