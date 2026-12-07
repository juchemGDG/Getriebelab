/* GetriebeLab – Messgeräte auf Achsen: Drehzahlmesser und Umdrehungszähler.
   Sie zeigen nur Messwerte (Drehzahl, Umdrehungen) – gerechnet wird von den Schülern. */
'use strict';

(function () {
  const Z = GL.zahlen;
  const ed = GL.editor;
  const F = () => GL.flaeche;

  /* Drehzahl einer Achse in U/min (Betrag) – nur wenn die Simulation läuft */
  ed.messDrehzahl = function (achse) {
    const b = GL.sim && GL.sim.laeuft ? GL.sim.letzter : null;
    return b ? Math.abs(b.omega[achse] || 0) * 60 / (2 * Math.PI) : 0;
  };
  /* Drehrichtung, wie man sie am Gerät sieht (Linienachsen: von außen aufs nähere Achsende) */
  ed.messDrehrichtung = function (t) {
    const b = GL.sim && GL.sim.laeuft ? GL.sim.letzter : null;
    const w = b ? (b.omega[t.achse] || 0) * GL.physik.drehsinn(ed.modell, t) : 0;
    return w > 1e-9 ? '↻' : (w < -1e-9 ? '↺' : '');
  };

  /* Umdrehungen seit dem Einsetzen bzw. seit ⟲ (Startwinkel je Zähler, nicht im Modell) */
  const startwinkel = new Map();
  ed.messUmdrehungen = function (t) {
    const w = ed.drehwinkel.get(t.achse) || 0;
    if (!startwinkel.has(t.id)) startwinkel.set(t.id, w);
    return (w - startwinkel.get(t.id)) / (2 * Math.PI);
  };

  /* Anzeigekästchen außen neben den Rädern der Achse (weg von der Getriebemitte), mit Verbindungslinie */
  function display(g, info, versatzY, zeilen, t) {
    const f = F(), m = ed.modell, achse = GL.modell.finde(m, t.achse);
    const mitteX = m.achsen.reduce((s, a) => s + a.x, 0) / m.achsen.length;
    // gleichachsige Achsen (Planetengetriebe): Anzeigen untereinander, außerhalb aller Räder dort
    const gleich = m.achsen.filter(a => !GL.geometrie.istLinie(a) && Math.hypot(a.x - achse.x, a.y - achse.y) < 1e-6);
    const raeder = m.teile.filter(x => gleich.includes(GL.modell.achseVon(m, x)) && ['stirnrad', 'kegelrad', 'hohlrad'].includes(x.typ));
    const rmax = Math.max(4, ...raeder.map(x => x.typ === 'hohlrad' ? GL.geometrie.hohlradAussen(x.modul, x.z) : GL.geometrie.kopfkreis(x.modul, x.z) / 2));
    versatzY += Math.sign(versatzY) * gleich.indexOf(achse) * f.px(18 * zeilen.length + 12);
    const seite = achse.x >= mitteX && m.achsen.length > 1 ? 1 : -1;
    const b = f.px(124), h = f.px(18 * zeilen.length + 6), y = versatzY - h / 2;
    const innen = seite * (rmax + f.px(12)), x = seite > 0 ? innen : innen - b;
    const farbe = info.markiert ? '#2563eb' : '#334155';
    f.el('line', { x1: 0, y1: 0, x2: innen, y2: versatzY, stroke: farbe, 'stroke-width': f.px(1) }, g);
    f.el('rect', { x, y, width: b, height: h, rx: f.px(5), fill: '#0f172a', stroke: farbe, 'stroke-width': f.px(info.markiert ? 2.5 : 1) }, g);
    zeilen.forEach(([text, farbeText], i) => {
      const t = f.el('text', { x: x + b - f.px(8), y: y + f.px(15 + 18 * i), 'text-anchor': 'end', fill: farbeText || '#4ade80',
        'font-size': f.px(13), 'font-family': 'ui-monospace, Menlo, Consolas, monospace' }, g);
      t.textContent = text;
    });
  }

  /* Anzeige neben einer Linienachse: Drehzahlmesser auf der einen, Zähler auf der anderen Seite */
  function displayLinie(g, info, seite, zeilen) {
    const f = F(), b = f.px(124), h = f.px(18 * zeilen.length + 6);
    const quer = (info.lage === 'h' ? h : b) / 2 + 2 + f.px(12);
    const c = info.p(0, seite * quer), x = c.x - b / 2, y = c.y - h / 2;
    const farbe = info.markiert ? '#2563eb' : '#334155';
    const ende = info.p(0, seite * 2);
    f.el('line', { x1: ende.x, y1: ende.y, x2: c.x, y2: c.y, stroke: farbe, 'stroke-width': f.px(1) }, g);
    f.el('rect', { x, y, width: b, height: h, rx: f.px(5), fill: '#0f172a', stroke: farbe, 'stroke-width': f.px(info.markiert ? 2.5 : 1) }, g);
    zeilen.forEach(([text, farbeText], i) => {
      const t = f.el('text', { x: x + b - f.px(8), y: y + f.px(15 + 18 * i), 'text-anchor': 'end', fill: farbeText || '#4ade80',
        'font-size': f.px(13), 'font-family': 'ui-monospace, Menlo, Consolas, monospace' }, g);
      t.textContent = text;
    });
    // Klemmring auf der Welle
    f.el('rect', { x: -1.5, y: -2.8, width: 3, height: 5.6, rx: 0.6, fill: '#334155', stroke: farbe, 'stroke-width': f.px(1) }, info.lokal);
  }

  ed.typen.drehzahlmesser = {
    name: 'Drehzahlmesser',
    radius: () => 8,
    messwert: t => {
      const n = ed.messDrehzahl(t.achse);   // ab 100 U/min ganze Zahlen – genauer misst kein Schulgerät
      return `${Z.formatZahl(n, n >= 100 ? 0 : 1)} U/min ${ed.messDrehrichtung(t)}`.trim();
    },
    setze: (m, p) => ed.setzeZubehoer(m, p, 'drehzahlmesser', 'Drehzahlmesser'),
    aufLinie: true,
    zeichneLinie(t, g, info) {
      displayLinie(g, info, -1, [[ed.typen.drehzahlmesser.messwert(t)], [t.id, '#94a3b8']]);
    },
    zeichne(t, g, info) {
      display(g, info, -F().px(34), [[ed.typen.drehzahlmesser.messwert(t)], [t.id, '#94a3b8']], t);
    },
    eigenschaften(t, box, felder) {
      felder.zeile(box, 'Achse', t.achse);
      felder.zeile(box, 'misst', 'Drehzahl in U/min');
    },
  };

  ed.typen.zaehler = {
    name: 'Umdrehungszähler',
    radius: () => 8,
    messwert: t => `${Z.formatZahl(Math.abs(ed.messUmdrehungen(t)), 2)} U`,
    setze: (m, p) => ed.setzeZubehoer(m, p, 'zaehler', 'Umdrehungszähler'),
    aufLinie: true,
    zeichneLinie(t, g, info) {
      displayLinie(g, info, 1, [[ed.typen.zaehler.messwert(t)], [t.id, '#94a3b8']]);
      // roter Punkt läuft beim Drehen über den Klemmring – zum Mitzählen
      const w = ed.drehwinkel.get(t.achse) || 0;
      if (Math.cos(w) > -0.2) F().el('circle', { cx: 0, cy: -2.2 * Math.sin(w), r: 1, fill: '#dc2626', 'pointer-events': 'none' }, info.lokal);
    },
    zeichne(t, g, info) {
      const f = F();
      // roter Zeiger dreht mit der Achse – zum Mitzählen
      const w = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI - 90;
      const zeiger = f.el('g', { transform: `rotate(${w})`, 'pointer-events': 'none' }, g);
      f.el('line', { x1: 0, y1: 0, x2: 7, y2: 0, stroke: '#dc2626', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, zeiger);
      f.el('circle', { cx: 7, cy: 0, r: 1.1, fill: '#dc2626' }, zeiger);
      display(g, info, f.px(34), [[ed.typen.zaehler.messwert(t)], [t.id, '#94a3b8']], t);
    },
    eigenschaften(t, box, felder) {
      felder.zeile(box, 'Achse', t.achse);
      felder.zeile(box, 'zählt', 'Umdrehungen seit ⟲');
    },
  };

  /* ⟲ setzt die Zähler auf null */
  document.addEventListener('DOMContentLoaded', () => {
    GL.sim.beiSchritt.push(b => { if (b === null) startwinkel.clear(); });
  });
})();
