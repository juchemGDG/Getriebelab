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
  ed.messDrehrichtung = function (achse) {
    const b = GL.sim && GL.sim.laeuft ? GL.sim.letzter : null;
    const w = b ? b.omega[achse] || 0 : 0;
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
    const raeder = GL.modell.teileAuf(m, t.achse).filter(x => x.typ === 'stirnrad');
    const rmax = Math.max(4, ...raeder.map(x => GL.geometrie.kopfkreis(x.modul, x.z) / 2));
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

  ed.typen.drehzahlmesser = {
    name: 'Drehzahlmesser',
    radius: () => 8,
    messwert: t => {
      const n = ed.messDrehzahl(t.achse);   // ab 100 U/min ganze Zahlen – genauer misst kein Schulgerät
      return `${Z.formatZahl(n, n >= 100 ? 0 : 1)} U/min ${ed.messDrehrichtung(t.achse)}`.trim();
    },
    setze: (m, p) => ed.setzeZubehoer(m, p, 'drehzahlmesser', 'Drehzahlmesser'),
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
