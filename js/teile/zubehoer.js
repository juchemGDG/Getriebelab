/* GetriebeLab – Zubehör auf Achsen: Feststeller (später Kurbel, Motor, Messgeräte …).
   Zubehör hat ebene 0, greift nicht ein und sitzt höchstens einmal je Typ auf einer Achse. */
'use strict';

(function () {
  const G = GL.geometrie, M = GL.modell;
  const ed = GL.editor;
  const F = () => GL.flaeche;

  /* Achse unter einem Punkt: nahe Achse, nahe Linienachse, sonst das kleinste Rad, auf dem der Punkt liegt */
  ed.achseUnter = function (m, p) {
    const nah = ed.achseBei(m, p) || ed.linieBei(m, p) || (ed.planetUnter && ed.planetUnter(m, p));
    if (nah) return nah;
    let beste = null, br = Infinity;
    for (const t of m.teile) {
      if (t.typ !== 'stirnrad') continue;
      const a = M.achseVon(m, t), o = ed.ort ? ed.ort(a) : a, r = G.kopfkreis(t.modul, t.z) / 2;
      if (Math.hypot(p.x - o.x, p.y - o.y) <= r && r < br) { beste = a; br = r; }
    }
    return beste;
  };

  /* Gemeinsames Setzen für Zubehör (ebene 0 = vor allen Rädern, 4 = dahinter, z.B. Motor) */
  ed.setzeZubehoer = function (m, p, typ, name, daten = {}) {
    const achse = ed.achseUnter(m, p);
    if (!achse) { ed.status(`${name} bitte auf eine Achse oder ein Rad ziehen.`); return null; }
    const linie = G.istLinie(achse);
    if (linie && !ed.passtAufLinie(typ, achse.lage)) { ed.status(ed.textNichtAufLinie(typ, achse)); return null; }
    const schon = M.teileAuf(m, achse.id).find(t => t.typ === typ);
    if (schon) { ed.status(`Auf Achse ${achse.id} sitzt schon ${name} ${schon.id}.`); return null; }
    const ort = linie ? { pos: Math.round(G.aufLinie(achse, p).pos * 2) / 2 } : {};
    const t = M.neuesTeil(m, typ, achse.id, Object.assign({ ebene: 0 }, daten, ort));
    return { id: t.id, meldung: `${name} ${t.id} auf Achse ${achse.id} gesetzt.` };
  };

  /* Feststeller: hält die Achse fest (ω = 0) */
  ed.typen.feststeller = {
    name: 'Feststeller',
    radius: () => 5,
    aufLinie: true,
    zeichneLinie(t, g, info) {
      const f = F(), farbe = info.markiert ? '#2563eb' : '#0f172a';
      for (const s of [-1, 1]) {
        f.el('rect', { x: -1.5, y: s > 0 ? 2.4 : -5.4, width: 3, height: 3, rx: 0.6,
          fill: '#475569', stroke: farbe, 'stroke-width': f.px(info.markiert ? 2 : 1) }, info.lokal);
      }
      f.el('path', { d: 'M 0 -5.4 V -7.5 M 0 5.4 V 7.5', stroke: farbe, 'stroke-width': f.px(2) }, info.lokal);
    },
    setze: (m, p) => ed.setzeZubehoer(m, p, 'feststeller', 'Feststeller'),
    zeichne(t, g0, info) {
      const f = F();
      // auf Hohlrad oder Steg sitzt er außen am Kranz bzw. am Arm (js/teile/planet.js)
      const v = ed.zubehoerVersatz && ed.zubehoerVersatz(t);
      const g = v ? f.el('g', { transform: `translate(${v.x} ${v.y})` }, g0) : g0;
      const farbe = info.markiert ? '#2563eb' : '#0f172a';
      // Klemmbacken links und rechts der Welle
      for (const s of [-1, 1]) {
        f.el('rect', { x: s > 0 ? 2.4 : -5.4, y: -3.5, width: 3, height: 7, rx: 0.6,
          fill: '#475569', stroke: farbe, 'stroke-width': f.px(info.markiert ? 2 : 1) }, g);
      }
      f.el('path', { d: 'M -5.4 0 H -7.5 M 5.4 0 H 7.5', stroke: farbe, 'stroke-width': f.px(2) }, g);
    },
    eigenschaften(t, box, felder) {
      felder.zeile(box, 'Achse', t.achse);
      felder.zeile(box, 'Wirkung', 'hält die Achse fest');
    },
  };
})();
