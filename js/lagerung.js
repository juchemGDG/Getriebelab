/* GetriebeLab – Fest- und Loslager: Seitenansicht einer Welle in der Werte-Leiste.
   Die Welle läuft durch zwei Gestellwände; an jeder Wand kann außen und innen ein Stellring sitzen
   (antippen setzt/entfernt ihn). Die Prüfung steht im Rechenkern (js/kern/lagerung.js).
   Achsen mit Stellringen, die nicht richtig gelagert sind, bekommen auf der Fläche eine orange Markierung. */
'use strict';

(function () {
  const L = GL.lagerung, G = GL.geometrie;
  const ed = GL.editor;
  const F = () => GL.flaeche;
  const NS = 'http://www.w3.org/2000/svg';

  const svgEl = (name, attrs, eltern) => {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (eltern) eltern.appendChild(e);
    return e;
  };

  // Lage der Wände und Ringplätze in der Seitenansicht (viewBox 200 × 96)
  const WAND = { 1: 62, 2: 138 };
  const PLATZ = { aussen1: 49, innen1: 75, innen2: 125, aussen2: 151 };
  const BESCHRIFTUNG = { aussen1: 'außen', innen1: 'innen', innen2: 'innen', aussen2: 'außen' };

  const gut = art => art === 'fest-los';

  /* Seitenansicht mit Ringplätzen und Ergebnis (für das Achsen-Panel) */
  ed.zeigeLagerung = function (box, achse) {
    const titel = document.createElement('div');
    titel.className = 'eig-untertitel';
    titel.textContent = 'Fest- und Loslager (von der Seite)';
    box.appendChild(titel);
    const n = L.namen(achse.lage), l = achse.lagerung || {};
    const svg = svgEl('svg', { viewBox: '0 0 200 96', class: 'lagerung-skizze', role: 'img', 'aria-label': 'Welle mit Lagern und Stellringen' }, box);
    // Welle
    svgEl('rect', { x: 8, y: 41, width: 184, height: 8, rx: 2, fill: '#e2e8f0', stroke: '#334155', 'stroke-width': 0.8 }, svg);
    // Rad in der Mitte (nur angedeutet)
    svgEl('rect', { x: 97, y: 14, width: 6, height: 62, rx: 1, fill: '#3b82f6', 'fill-opacity': 0.8, stroke: '#1e40af', 'stroke-width': 0.6 }, svg);
    // Gestellwände mit Bohrung
    for (const w of [1, 2]) {
      const x = WAND[w];
      svgEl('rect', { x: x - 5, y: 6, width: 10, height: 31, fill: '#d6b38a', stroke: '#7c5a32', 'stroke-width': 0.8 }, svg);
      svgEl('rect', { x: x - 5, y: 53, width: 10, height: 31, fill: '#d6b38a', stroke: '#7c5a32', 'stroke-width': 0.8 }, svg);
      const t = svgEl('text', { x, y: 94, 'text-anchor': 'middle', 'font-size': 8, fill: '#475569', 'font-family': 'Helvetica, Arial, sans-serif' }, svg);
      t.textContent = `Lager ${n[w]}`;
    }
    // Stellringe bzw. freie Plätze (antippen schaltet um)
    for (const p of L.PLAETZE) {
      const x = PLATZ[p], an = !!l[p];
      const g = svgEl('g', { class: 'ring-platz' + (an ? ' an' : ''), 'data-platz': p, tabindex: 0, role: 'button',
        'aria-label': `Stellring ${BESCHRIFTUNG[p]} am Lager ${n[p.endsWith('1') ? 1 : 2]}${an ? ' (gesetzt)' : ''}` }, svg);
      svgEl('rect', { x: x - 7, y: 26, width: 14, height: 38, fill: 'transparent' }, g);   // Trefferfläche
      if (an) {
        svgEl('rect', { x: x - 5, y: 33, width: 10, height: 24, rx: 2, fill: '#1f2937', stroke: '#0f172a', 'stroke-width': 0.6 }, g);
        svgEl('rect', { x: x - 3, y: 29, width: 6, height: 4, rx: 1, fill: '#e2e8f0', stroke: '#334155', 'stroke-width': 0.5 }, g);   // Schraube
      } else {
        svgEl('rect', { x: x - 5, y: 33, width: 10, height: 24, rx: 2, fill: 'none', stroke: '#94a3b8', 'stroke-width': 0.8, 'stroke-dasharray': '2 1.5' }, g);
        const plus = svgEl('text', { x, y: 48, 'text-anchor': 'middle', 'font-size': 9, fill: '#94a3b8', 'font-family': 'Helvetica, Arial, sans-serif' }, g);
        plus.textContent = '+';
      }
      const umschalten = () => ed.aendere(() => {
        const neu = Object.assign({}, achse.lagerung, { [p]: !an });
        for (const k of L.PLAETZE) if (!neu[k]) delete neu[k];
        if (Object.keys(neu).length) achse.lagerung = neu; else delete achse.lagerung;
      }, an ? 'Stellring entfernt.' : 'Stellring gesetzt.');
      g.addEventListener('click', umschalten);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); umschalten(); } });
    }
    const p = document.createElement('p');
    p.className = 'eig-hinweis lagerung-ergebnis';
    if (!achse.lagerung) p.textContent = 'Tippe auf die Plätze neben den Lagern, um Stellringe auf die Welle zu setzen.';
    else {
      const e = L.pruefe(achse.lagerung);
      p.textContent = L.text(e, achse.lage);
      p.classList.add(gut(e.art) ? 'ok' : 'warnung');
    }
    box.appendChild(p);
  };

  /* Orange Ring auf der Fläche: Stellringe gesetzt, aber nicht als Fest- und Loslager */
  function markiere() {
    const f = F(), m = ed.modell;
    for (const a of m.achsen) {
      if (!a.lagerung || gut(L.pruefe(a.lagerung).art)) continue;
      const o = G.istLinie(a) ? G.linie(a).punkt(-G.linie(a).h + 1.5) : (ed.ort ? ed.ort(a) : a);
      const g = f.el('g', { class: 'lagerung-warnung', transform: `translate(${o.x} ${o.y})`, 'pointer-events': 'none' }, f.oben);
      f.el('circle', { r: 2 + f.px(7), fill: 'none', stroke: '#f59e0b', 'stroke-width': f.px(2.5), 'stroke-dasharray': [5, 3].map(f.px).join(' ') }, g);
      f.el('title', {}, g).textContent = `Achse ${a.id}: ${L.text(L.pruefe(a.lagerung), a.lage)}`;
    }
  }
  ed.nachZeichnen.push(markiere);
})();
