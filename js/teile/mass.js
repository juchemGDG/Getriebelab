/* GetriebeLab – Abstandsmaß zwischen zwei Achsen (Werkzeug „Abstand messen“).
   Maß: { id: 'M1', typ: 'mass', von: 'A1', bis: 'A2' } – folgt den Achsen beim Verschieben. */
'use strict';

(function () {
  const M = GL.modell, Z = GL.zahlen;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const $ = id => document.getElementById(id);

  const abstand = (m, mass) => {
    const a = M.finde(m, mass.von), b = M.finde(m, mass.bis);
    return Math.hypot(b.x - a.x, b.y - a.y);
  };

  function zeichneMasse() {
    const f = F(), m = ed.modell;
    for (const mass of m.masse) {
      const a0 = M.finde(m, mass.von), b0 = M.finde(m, mass.bis);
      if (!a0 || !b0) continue;
      const a = ed.ort ? ed.ort(a0) : a0, b = ed.ort ? ed.ort(b0) : b0;   // Planetenachsen laufen um
      const markiert = ed.auswahl.has(mass.id), farbe = markiert ? '#2563eb' : '#0f172a';
      const g = f.el('g', { 'data-id': mass.id, class: 'mass' }, f.oben);
      const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
      const pfeil = (p, s) => {   // Pfeilspitze an p, zeigt in Richtung s·u
        const l = f.px(9), w = f.px(3.5);
        const bx = p.x - s * ux * l, by = p.y - s * uy * l;
        return `M ${p.x} ${p.y} L ${bx - uy * w} ${by + ux * w} L ${bx + uy * w} ${by - ux * w} Z`;
      };
      f.el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: 'transparent', 'stroke-width': f.px(14) }, g);   // Trefferfläche
      f.el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: farbe, 'stroke-width': f.px(markiert ? 2 : 1.2) }, g);
      f.el('path', { d: pfeil(a, -1) + ' ' + pfeil(b, 1), fill: farbe }, g);
      const mx = (a.x + b.x) / 2 - uy * f.px(12), my = (a.y + b.y) / 2 + ux * f.px(12);
      ed.text(g, mx, my, `${Z.formatZahl(L, 2)} mm`, { farbe, fett: true, groesse: 12 });
    }
  }

  ed.typen.mass = {
    name: 'Abstandsmaß',
    eigenschaften(mass, box, felder) {
      felder.zeile(box, 'von Achse', mass.von);
      felder.zeile(box, 'bis Achse', mass.bis);
      felder.zeile(box, 'Abstand', Z.formatGroesse(abstand(ed.modell, mass), 'mm', 2));
    },
  };

  /* Werkzeug: zwei Achsen nacheinander anklicken */
  const werkzeug = {
    erste: null,
    klick(id) {
      const m = ed.modell;
      const obj = M.finde(m, id);
      const achse = M.istAchse(m, id) ? obj : (obj && obj.achse ? M.finde(m, obj.achse) : null);
      if (!achse) return;
      if (!this.erste) {
        this.erste = achse.id;
        ed.auswahl = new Set([achse.id]);
        ed.aktualisiere();
        ed.status(`Abstand messen: Achse ${achse.id} gewählt – jetzt die zweite Achse anklicken.`, 0);
        return;
      }
      if (achse.id === this.erste) return;
      const von = this.erste;
      if (m.masse.some(x => (x.von === von && x.bis === achse.id) || (x.von === achse.id && x.bis === von))) {
        this.ende();
        ed.status(`Zwischen ${von} und ${achse.id} gibt es schon ein Maß.`);
        return;
      }
      let neu = null;
      ed.aendere(mm => { neu = M.neuesMass(mm, von, achse.id); });
      this.ende();
      ed.auswahl = new Set([neu.id]);
      ed.aktualisiere();
      ed.status(`Maß ${neu.id}: Abstand der Achsen ${von} und ${achse.id}.`);
    },
    ende() {
      this.erste = null;
      ed.werkzeug = null;
      $('btn-messen').classList.remove('aktiv');
      ed.status('Bereit', 1);
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('btn-messen').addEventListener('click', () => {
      if (ed.werkzeug === werkzeug) return werkzeug.ende();
      if (ed.modell.achsen.length < 2) { ed.status('Zum Messen braucht es mindestens zwei Achsen.'); return; }
      ed.werkzeug = werkzeug;
      ed.auswahl.clear();
      ed.aktualisiere();
      $('btn-messen').classList.add('aktiv');
      ed.status('Abstand messen: erste Achse anklicken (Esc bricht ab).', 0);
    });
  });

  ed.nachZeichnen.push(zeichneMasse);
})();
