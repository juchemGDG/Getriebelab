/* GetriebeLab – Bauteil Kegelrad (Achsen stehen senkrecht aufeinander).
   Teil: { id, typ: 'kegelrad', achse, modul, z, ebene, pos?, seite? }
   Auf einer Achse aus dem Bild sieht man das Rad von vorne, auf einer Linienachse von der Seite;
   dort gibt seite (±1) an, wohin die Zähne zeigen. Es greifen immer ein Rad der einen und eines
   der anderen Art ineinander (Linienachse durch die Radmitte). */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell, Z = GL.zahlen;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const mm = v => Z.formatGroesse(v, 'mm', 2);
  // Seitenansicht heller, damit sie sich vom Rad dahinter abhebt
  const HELL = { 1: '#bfdbfe', 2: '#a7f3d0', 3: '#fde68a' };

  /* Umriss von vorne: Zahnkranz und kegelige Zahnflanken zur Mitte hin */
  const pfadSpeicher = new Map();
  function vorne(m, z) {
    const k = m + '/' + z;
    if (pfadSpeicher.has(k)) return pfadSpeicher.get(k);
    const r = G.teilkreis(m, z) / 2, ri = 0.55 * r;
    let linien = '';
    for (let i = 0; i < z; i++) {
      const w = i * 2 * Math.PI / z;
      linien += ` M ${(ri * Math.cos(w)).toFixed(2)} ${(ri * Math.sin(w)).toFixed(2)} L ${(r * Math.cos(w)).toFixed(2)} ${(r * Math.sin(w)).toFixed(2)}`;
    }
    const erg = { umriss: G.zahnradPfad(m, z), linien, ri };
    pfadSpeicher.set(k, erg);
    return erg;
  }

  /* Zähne eines Kegelrads auf einer Linienachse zeigen zum nächsten Kegelrad auf einer Achse aus dem Bild,
     (grob in der Nähe der Linie), sonst zur Achsmitte */
  function seiteFuer(m, achse, pos) {
    const l = G.linie(achse);
    let beste = null, bd = Infinity;
    for (const t of m.teile) {
      if (t.typ !== 'kegelrad') continue;
      const a = M.achseVon(m, t);
      if (!a || G.istLinie(a)) continue;
      const dx = a.x - achse.x, dy = a.y - achse.y;
      const entlang = dx * l.u.x + dy * l.u.y, quer = dx * l.n.x + dy * l.n.y;
      const abstand = Math.abs(entlang - pos);
      if (Math.abs(quer) > 40 || abstand === 0 || abstand >= bd) continue;   // grob in der Nähe der Linie genügt
      bd = abstand; beste = Math.sign(entlang - pos);
    }
    return beste || (pos > 0 ? -1 : 1);
  }

  ed.typen.kegelrad = {
    name: 'Kegelrad',
    getriebeteil: true,
    aufLinie: true,
    radius: t => G.kopfkreis(t.modul, t.z) / 2,

    setze(m, p, daten) {
      const modul = daten.modul || 1, z = daten.z || 20;
      const achse = ed.achseBei(m, p);
      if (achse) {
        const ebene = ed.freieEbene(m, achse.id);
        if (!ebene) { ed.status(`Auf Achse ${achse.id} ist kein Platz mehr (höchstens 3 Ebenen).`); return null; }
        const t = M.neuesTeil(m, 'kegelrad', achse.id, { modul, z, ebene });
        return { id: t.id, meldung: `Kegelrad ${t.id} auf Achse ${achse.id} gesteckt (Ebene ${ebene}).` };
      }
      const linie = ed.linieBei(m, p);
      if (linie) {
        const pos = Math.round(G.aufLinie(linie, p).pos * 2) / 2;
        const t = M.neuesTeil(m, 'kegelrad', linie.id, { modul, z, ebene: 1, pos, seite: seiteFuer(m, linie, pos) });
        return { id: t.id, meldung: `Kegelrad ${t.id} auf Achse ${linie.id} gesteckt.` };
      }
      const a = M.neueAchse(m, p.x, p.y, false);
      const t = M.neuesTeil(m, 'kegelrad', a.id, { modul, z, ebene: 1 });
      return { id: t.id, meldung: `Kegelrad ${t.id} eingesetzt. Ein zweites Kegelrad gehört auf eine Achse in der Bildebene, die durch seine Mitte läuft.` };
    },

    /* von vorne */
    zeichne(t, g, info) {
      const f = F(), farbe = ed.FARBE_EBENE[t.ebene] || ed.FARBE_EBENE[1], u = vorne(t.modul, t.z);
      const winkel = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI;
      const rad = f.el('g', { class: 'rad', transform: `rotate(${winkel})` }, g);
      f.el('path', { d: u.umriss, fill: farbe.fuellung, 'fill-opacity': farbe.deckkraft, stroke: info.markiert ? '#0f172a' : farbe.rand,
        'stroke-width': f.px(info.markiert ? 2.5 : 1), 'stroke-linejoin': 'round' }, rad);
      f.el('path', { d: u.linien, stroke: farbe.rand, 'stroke-width': f.px(0.8), fill: 'none', 'pointer-events': 'none' }, rad);
      f.el('circle', { r: u.ri, fill: '#f8fafc', 'fill-opacity': 0.6, stroke: farbe.rand, 'stroke-width': f.px(1) }, rad);
      f.el('circle', { r: 2.2, fill: '#fff', stroke: farbe.rand, 'stroke-width': f.px(1) }, rad);
      const oben = f.el('g', { class: 'beschriftungen', 'data-zu': t.id, transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none' }, f.oben);
      ed.beschrifteRad(t, oben);
    },

    /* von der Seite: Kegelstumpf, die Zähne zeigen in Richtung seite */
    zeichneLinie(t, g, info) {
      const f = F(), farbe = ed.FARBE_EBENE[t.ebene] || ed.FARBE_EBENE[1], lok = info.lokal;
      const s = t.seite || 1, ra = G.kopfkreis(t.modul, t.z) / 2, r = G.teilkreis(t.modul, t.z) / 2;
      const b = Math.min(5 * t.modul, 0.45 * ra), nabe = Math.min(6, 0.5 * ra);
      const rand = info.markiert ? '#0f172a' : farbe.rand, sw = f.px(info.markiert ? 2.5 : 1);
      f.el('rect', { x: s > 0 ? -5 : 0, y: -nabe, width: 5, height: 2 * nabe, fill: '#cbd5e1', stroke: rand, 'stroke-width': f.px(1) }, lok);
      f.el('path', { d: `M 0 ${-ra} L ${s * b} ${-(ra - b)} L ${s * b} ${ra - b} L 0 ${ra} Z`, fill: HELL[t.ebene] || HELL[1],
        stroke: rand, 'stroke-width': sw, 'stroke-linejoin': 'round' }, lok);
      // sichtbare Zähne laufen beim Drehen über die Kegelfläche
      const w = ed.drehwinkel.get(t.achse) || 0;
      let d = '';
      for (let i = 0; i < t.z; i++) {
        const th = w + i * 2 * Math.PI / t.z;
        if (Math.cos(th) <= 0) continue;
        const q = Math.sin(th);
        d += ` M 0 ${(r * q).toFixed(2)} L ${s * b} ${((r - b) * q).toFixed(2)}`;
      }
      f.el('path', { d, stroke: farbe.rand, 'stroke-width': f.px(0.8), fill: 'none', 'pointer-events': 'none' }, lok);
      // Teilkreis als Strich-Punkt-Linie quer zur Achse, Name daneben
      const oben = f.el('g', { transform: `translate(${info.achse.x} ${info.achse.y})`, 'pointer-events': 'none', class: 'beschriftungen', 'data-zu': t.id }, f.oben);
      const an = ed.anzeige;
      if (an.teilkreis) {
        const p1 = info.p(0, -r - 2), p2 = info.p(0, r + 2);
        f.el('line', { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: '#0f172a', 'stroke-width': f.px(1),
          'stroke-dasharray': [10, 3, 2, 3].map(f.px).join(' ') }, oben);
      }
      const zeilen = [];
      if (an.namen) zeilen.push([t.id, true]);
      if (an.masse) zeilen.push([`d = ${Z.formatZahl(2 * r, 2)} mm`, false]);
      if (an.zaehne) zeilen.push([`z = ${t.z}`, false]);
      if (an.modul) zeilen.push([`m = ${t.modul}`, false]);
      const q = info.p(-s * 3, ra + f.px(14));
      const vertikal = info.lage === 'v';
      zeilen.forEach(([text, fett], i) => ed.text(oben, q.x + (vertikal ? f.px(4) : 0), q.y + (vertikal ? i * f.px(14) : i * f.px(14)), text,
        { fett, anker: vertikal ? 'start' : 'middle' }));
    },

    eigenschaften(t, box, felder) {
      const m = ed.modell, a = M.achseVon(m, t), linie = G.istLinie(a);
      felder.auswahl(box, 'Modul', G.MODULE.map(x => [x, String(x)]), t.modul,
        v => ed.aendere(() => { t.modul = v; }, `${t.id}: Modul ${v}.`));
      felder.auswahl(box, 'Zähnezahl', G.ZAHNZAHLEN.map(x => [x, String(x)]), t.z,
        v => ed.aendere(() => { t.z = v; }, `${t.id}: ${v} Zähne.`));
      felder.auswahl(box, 'Ebene', ed.EBENEN, t.ebene, v => {
        const besetzt = !linie && M.teileAuf(m, t.achse).find(x => x !== t && x.ebene === v);
        if (besetzt) { ed.status(`Ebene ${v} auf Achse ${t.achse} ist schon von ${besetzt.id} belegt.`); ed.aktualisiere(); return; }
        ed.aendere(() => { t.ebene = v; }, `${t.id}: Ebene ${v}.`);
      });
      const d = G.teilkreis(t.modul, t.z);
      felder.zeile(box, 'Teilkreis d', mm(d));
      felder.zeile(box, 'Radius r', mm(d / 2));
      if (linie) {
        const namen = a.lage === 'h' ? [[-1, 'links'], [1, 'rechts']] : [[-1, 'oben'], [1, 'unten']];
        felder.auswahl(box, 'Zähne zeigen', namen, t.seite || 1, v => ed.aendere(() => { t.seite = v; }));
        felder.zahl(box, 'Stelle', t.pos || 0, 'mm', v => {
          const h = a.laenge / 2;
          if (v < -h || v > h) { ed.status(`Die Stelle muss zwischen ${Z.formatZahl(-h, 1)} und ${Z.formatZahl(h, 1)} mm liegen (Mitte der Achse = 0).`); ed.aktualisiere(); return; }
          ed.aendere(() => { t.pos = v; });
        });
      }
      felder.zeile(box, 'Achse', a.id);
      const kontakte = ed.eingriffeVon ? ed.eingriffeVon(t.id) : [];
      felder.zeile(box, 'Eingriff', kontakte.length ? kontakte.join(', ') : '–');
      ed.zeileWirkungsgrad(box, 'kegelrad');
    },
  };
})();
