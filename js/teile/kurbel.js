/* GetriebeLab – Handkurbel als Antrieb.
   Teil: { typ: 'kurbel', achse, ebene: 0, n (U/min), richtung (1 = im Uhrzeigersinn, −1 = dagegen),
           hebel (cm), kraft (N, mit der die Hand höchstens drückt) } */
'use strict';

(function () {
  const ed = GL.editor;
  const F = () => GL.flaeche;

  const DREHZAHLEN = [5, 10, 15, 20, 30, 60, 120];
  const RICHTUNG = [[1, 'im Uhrzeigersinn'], [-1, 'gegen den Uhrzeigersinn']];

  ed.typen.kurbel = {
    name: 'Handkurbel',
    radius: t => t.hebel * 10 + 4,
    setze: (m, p) => ed.setzeZubehoer(m, p, 'kurbel', 'Handkurbel', { n: 30, richtung: 1, hebel: 3, kraft: 10 }),

    zeichne(t, g, info) {
      const f = F(), L = t.hebel * 10;   // cm → mm
      const winkel = (ed.drehwinkel.get(t.achse) || 0) * 180 / Math.PI - 90;   // Arm zeigt anfangs nach oben
      const arm = f.el('g', { transform: `rotate(${winkel})` }, g);
      const farbe = info.markiert ? '#0f172a' : '#1e3a8a';
      f.el('line', { x1: 0, y1: 0, x2: L, y2: 0, stroke: '#2563eb', 'stroke-width': 4, 'stroke-linecap': 'round' }, arm);
      f.el('line', { x1: 0, y1: 0, x2: L, y2: 0, stroke: farbe, 'stroke-width': f.px(info.markiert ? 2 : 1), 'stroke-linecap': 'round' }, arm);
      f.el('circle', { cx: L, cy: 0, r: 3.2, fill: '#1d4ed8', stroke: farbe, 'stroke-width': f.px(1.5) }, arm);
      // Drehpfeil an der Achse zeigt die eingestellte Richtung
      const r = 6, s = t.richtung;
      const ende = { x: r * Math.cos(s * 1.2), y: r * Math.sin(s * 1.2) };
      f.el('path', { d: `M ${r} 0 A ${r} ${r} 0 0 ${s > 0 ? 1 : 0} ${ende.x} ${ende.y}`, fill: 'none',
        stroke: '#1d4ed8', 'stroke-width': f.px(1.5), 'pointer-events': 'none' }, g);
      const w = s * 1.2, sp = f.px(5);
      const tx = -Math.sin(w) * s, ty = Math.cos(w) * s;   // Bewegungsrichtung am Pfeilende
      f.el('path', { d: `M ${ende.x + tx * sp} ${ende.y + ty * sp} L ${ende.x - ty * sp * 0.6} ${ende.y + tx * sp * 0.6} L ${ende.x + ty * sp * 0.6} ${ende.y - tx * sp * 0.6} Z`,
        fill: '#1d4ed8', 'pointer-events': 'none' }, g);
    },

    eigenschaften(t, box, felder) {
      felder.zeile(box, 'Achse', t.achse);
      felder.auswahl(box, 'Drehzahl', DREHZAHLEN.map(n => [n, `${n} U/min`]), t.n,
        v => ed.aendere(() => { t.n = v; }, `Kurbel ${t.id}: ${v} U/min.`));
      felder.auswahl(box, 'Drehrichtung', RICHTUNG, t.richtung,
        v => ed.aendere(() => { t.richtung = v; }));
      felder.zahl(box, 'Kurbelarm', t.hebel, 'cm', v => {
        if (v < 1 || v > 20) { ed.status('Der Kurbelarm muss zwischen 1 und 20 cm lang sein.'); ed.aktualisiere(); return; }
        ed.aendere(() => { t.hebel = v; });
      });
      felder.zahl(box, 'Kraft', t.kraft ?? 10, 'N', v => {
        if (v < 0 || v > 200) { ed.status('Die Kraft muss zwischen 0 und 200 N liegen.'); ed.aktualisiere(); return; }
        ed.aendere(() => { t.kraft = v; });
      });
    },
  };
})();
