/* GetriebeLab – Zeichenfläche: SVG mit Raster, Zoomen und Verschieben.
   Weltkoordinaten in mm, y zeigt nach unten (wie im SVG).
   100 % Zoom ≈ Originalgröße auf einem üblichen Bildschirm (96 dpi). */
'use strict';

(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const PX_PRO_MM_100 = 96 / 25.4;
  const ZOOM_MIN = 0.25, ZOOM_MAX = 8;
  const KLICK_TOLERANZ_PX = 5;

  const f = {
    svg: null, raster: null, szene: null, oben: null,
    zoom: 1, x0: 0, y0: 0, breite: 0, hoehe: 0,
    beiAnsicht: [],      // Rückrufe nach Zoomen/Verschieben
    beiKlickLeer: [],    // Rückrufe bei Klick auf leere Fläche
    inhaltsRahmen: () => null,   // vom Editor gesetzt: {x1,y1,x2,y2} in mm oder null
  };

  f.s = () => f.zoom * PX_PRO_MM_100;   // Pixel pro mm
  f.px = n => n / f.s();                // n Bildschirm-Pixel in mm

  /* SVG-Element anlegen */
  f.el = function (name, attrs, eltern) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (eltern) eltern.appendChild(e);
    return e;
  };

  /* Bildschirmpunkt → Weltpunkt (mm) */
  f.welt = function (clientX, clientY) {
    const r = f.svg.getBoundingClientRect();
    return { x: f.x0 + (clientX - r.left) / f.s(), y: f.y0 + (clientY - r.top) / f.s() };
  };

  function aktualisiere() {
    const r = f.svg.getBoundingClientRect();
    f.breite = r.width; f.hoehe = r.height;
    const w = r.width / f.s(), h = r.height / f.s();
    f.svg.setAttribute('viewBox', `${f.x0} ${f.y0} ${w} ${h}`);
    for (const k of ['x', 'y']) f.raster.setAttribute(k, k === 'x' ? f.x0 : f.y0);
    f.raster.setAttribute('width', w);
    f.raster.setAttribute('height', h);
    // Linienstärken in Bildschirm-Pixeln halten; feines Raster bei kleinem Zoom ausblenden
    f.svg.querySelector('#raster-fein path').setAttribute('stroke-width', f.px(0.6));
    f.svg.querySelector('#raster-fein path').setAttribute('stroke-opacity', f.s() * 5 < 8 ? 0 : 1);
    f.svg.querySelector('#raster-grob > path').setAttribute('stroke-width', f.px(0.8));
    f.svg.querySelector('#ursprung').setAttribute('stroke-width', f.px(1));
    document.getElementById('zoom-pct').textContent = Math.round(f.zoom * 100) + ' %';
    for (const cb of f.beiAnsicht) cb();
  }
  f.aktualisiere = aktualisiere;

  /* Zoomen um einen Bildschirmpunkt (der Punkt bleibt stehen) */
  f.zoomeUm = function (faktor, clientX, clientY) {
    const r = f.svg.getBoundingClientRect();
    if (clientX === undefined) { clientX = r.left + r.width / 2; clientY = r.top + r.height / 2; }
    const p = f.welt(clientX, clientY);
    f.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, f.zoom * faktor));
    f.x0 = p.x - (clientX - r.left) / f.s();
    f.y0 = p.y - (clientY - r.top) / f.s();
    aktualisiere();
  };

  f.setzeZoom = z => f.zoomeUm(z / f.zoom);

  f.verschiebe = function (dxPx, dyPx) {
    f.x0 -= dxPx / f.s();
    f.y0 -= dyPx / f.s();
    aktualisiere();
  };

  /* Weltpunkt in die Mitte holen */
  f.zentriere = function (x, y) {
    f.x0 = x - f.breite / f.s() / 2;
    f.y0 = y - f.hoehe / f.s() / 2;
    aktualisiere();
  };

  /* Inhalt einpassen (höchstens 200 %), ohne Inhalt: Ursprung in die Mitte bei 100 % */
  f.passeAn = function () {
    const b = f.inhaltsRahmen();
    if (!b) { f.zoom = 1; f.zentriere(0, 0); return; }
    const rand = 20;   // mm
    const w = b.x2 - b.x1 + 2 * rand, h = b.y2 - b.y1 + 2 * rand;
    const s = Math.min(f.breite / w, f.hoehe / h);
    f.zoom = Math.min(2, Math.max(ZOOM_MIN, s / PX_PRO_MM_100));
    f.zentriere((b.x1 + b.x2) / 2, (b.y1 + b.y2) / 2);
  };

  /* Mausrad/Trackpad: Pinch (ctrlKey) und Mausrad zoomen, Zwei-Finger-Wischen verschiebt */
  function rad(e) {
    e.preventDefault();
    const istMausrad = e.deltaMode === 1 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || istMausrad) f.zoomeUm(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX, e.clientY);
    else f.verschiebe(-e.deltaX, -e.deltaY);
  }

  /* Verschieben mit Maus/Finger auf leerer Fläche, Zwei-Finger-Zoom auf dem iPad */
  const zeiger = new Map();
  let geste = null;

  function mitte() {
    const ps = [...zeiger.values()];
    const m = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
    m.d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
    return m;
  }

  function runter(e) {
    if (e.button > 1) return;
    f.svg.setPointerCapture(e.pointerId);
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 1) geste = { art: 'schieben', start: { x: e.clientX, y: e.clientY }, letzt: { x: e.clientX, y: e.clientY }, bewegt: false };
    else if (zeiger.size === 2) geste = { art: 'pinch', letzt: mitte(), bewegt: true };
  }

  function bewege(e) {
    if (!zeiger.has(e.pointerId) || !geste) return;
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (geste.art === 'schieben') {
      if (Math.hypot(e.clientX - geste.start.x, e.clientY - geste.start.y) > KLICK_TOLERANZ_PX) geste.bewegt = true;
      if (geste.bewegt) {
        f.verschiebe(e.clientX - geste.letzt.x, e.clientY - geste.letzt.y);
        f.svg.style.cursor = 'grabbing';
      }
      geste.letzt = { x: e.clientX, y: e.clientY };
    } else if (zeiger.size === 2) {
      const m = mitte();
      f.verschiebe(m.x - geste.letzt.x, m.y - geste.letzt.y);
      if (geste.letzt.d > 0) f.zoomeUm(m.d / geste.letzt.d, m.x, m.y);
      geste.letzt = m;
    }
  }

  function hoch(e) {
    if (!zeiger.has(e.pointerId)) return;
    zeiger.delete(e.pointerId);
    if (geste && geste.art === 'schieben' && !geste.bewegt && e.type === 'pointerup') {
      for (const cb of f.beiKlickLeer) cb(e);
    }
    if (zeiger.size === 0) { geste = null; f.svg.style.cursor = ''; }
    else if (geste && geste.art === 'pinch') {
      // ein Finger bleibt liegen: weiter verschieben, kein Klick mehr
      const [p] = zeiger.values();
      geste = { art: 'schieben', start: p, letzt: p, bewegt: true };
    }
  }

  function baue() {
    f.svg = document.getElementById('zeichenflaeche');
    const defs = f.el('defs', {}, f.svg);
    const fein = f.el('pattern', { id: 'raster-fein', width: 5, height: 5, patternUnits: 'userSpaceOnUse' }, defs);
    f.el('path', { d: 'M 5 0 L 0 0 0 5', fill: 'none', stroke: '#e2e8f0' }, fein);
    const grob = f.el('pattern', { id: 'raster-grob', width: 10, height: 10, patternUnits: 'userSpaceOnUse' }, defs);
    f.el('rect', { width: 10, height: 10, fill: 'url(#raster-fein)' }, grob);
    f.el('path', { d: 'M 10 0 L 0 0 0 10', fill: 'none', stroke: '#cbd5e1' }, grob);
    f.raster = f.el('rect', { id: 'raster', fill: 'url(#raster-grob)' }, f.svg);
    f.el('path', { id: 'ursprung', d: 'M -4 0 H 4 M 0 -4 V 4', stroke: '#94a3b8', fill: 'none' }, f.svg);
    f.szene = f.el('g', { id: 'szene' }, f.svg);
    f.oben = f.el('g', { id: 'oben' }, f.svg);   // Hilfslinien, Fangpunkte über allem

    f.svg.addEventListener('wheel', rad, { passive: false });
    f.svg.addEventListener('pointerdown', runter);
    f.svg.addEventListener('pointermove', bewege);
    f.svg.addEventListener('pointerup', hoch);
    f.svg.addEventListener('pointercancel', hoch);

    document.getElementById('zoom-in').addEventListener('click', () => f.zoomeUm(1.25));
    document.getElementById('zoom-out').addEventListener('click', () => f.zoomeUm(0.8));
    document.getElementById('zoom-pct').addEventListener('click', () => f.setzeZoom(1));
    document.getElementById('zoom-fit').addEventListener('click', () => f.passeAn());

    document.addEventListener('keydown', e => {
      if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '+') f.zoomeUm(1.25);
      else if (e.key === '-') f.zoomeUm(0.8);
      else if (e.key === '0') f.passeAn();
    });

    new ResizeObserver(() => aktualisiere()).observe(f.svg);
    const r = f.svg.getBoundingClientRect();
    f.breite = r.width; f.hoehe = r.height;
    f.zentriere(0, 0);
  }

  document.addEventListener('DOMContentLoaded', baue);
  (globalThis.GL = globalThis.GL || {}).flaeche = f;
})();
