/* GetriebeLab – Oberfläche: Bauteil-Palette, Seitenleisten, Menü, Hilfe, Statuszeile */
'use strict';

/* Bauteile der Palette nach Gruppen. „bald: true“ = in einer späteren Version.
   Die Liste wächst mit jedem Schritt aus PLAN.md. */
const PALETTE = [
  { gruppe: 'GESTELL', teile: [
    { typ: 'achse', name: 'Achse', hinweis: 'Welle, auf die Teile gesteckt werden' },
    { typ: 'linienachse', name: 'Achse in der Bildebene', hinweis: 'liegt quer – für Schnecke und Kegelrad' },
    { typ: 'feststeller', name: 'Feststeller', hinweis: 'hält eine Achse fest – auf Achse oder Rad ziehen' },
  ]},
  { gruppe: 'ZAHNRÄDER', teile: [
    { typ: 'stirnrad', daten: { modul: 1 }, name: 'Stirnrad Modul 1', hinweis: '10 bis 60 Zähne' },
    { typ: 'stirnrad', daten: { modul: 2 }, name: 'Stirnrad Modul 2', hinweis: '10 bis 60 Zähne, doppelt so große Zähne' },
    { typ: 'hohlrad', daten: { modul: 1, z: 60 }, name: 'Hohlrad', hinweis: 'Innenverzahnung (Planetengetriebe)' },
    { typ: 'kegelrad', daten: { modul: 1 }, name: 'Kegelrad', hinweis: 'Achsen stehen senkrecht – zweites Rad auf eine Achse in der Bildebene' },
    { typ: 'schnecke', daten: { modul: 1 }, name: 'Schnecke', hinweis: 'Ein Stirnrad daneben wird zum Schneckenrad' },
    { typ: 'zahnstange', daten: { modul: 1 }, name: 'Zahnstange', hinweis: 'Drehung ↔ Längsbewegung, mit Wegmessung' },
    { typ: 'steg', name: 'Steg', hinweis: 'Planetenträger – in die Mitte des Hohlrads ziehen' },
  ]},
  { gruppe: 'ZUGMITTEL', teile: [
    { typ: 'riemenscheibe', daten: { d: 20 }, name: 'Riemenscheibe', hinweis: '10 bis 60 mm Durchmesser' },
    { werkzeug: 'riemen', name: 'Riemen', hinweis: 'antippen, dann zwei Riemenscheiben anklicken' },
    { typ: 'kettenrad', daten: { z: 20 }, name: 'Kettenrad', hinweis: '10 bis 40 Zähne' },
    { werkzeug: 'kette', name: 'Kette', hinweis: 'antippen, dann zwei Kettenräder anklicken' },
    { typ: 'reibrad', daten: { d: 20 }, name: 'Reibrad', hinweis: 'Gummireifen – überträgt durch Reibung' },
  ]},
  { gruppe: 'ANTRIEB', teile: [
    { typ: 'kurbel', name: 'Handkurbel', hinweis: 'auf Achse oder Rad ziehen' },
    { typ: 'motor', name: 'Elektromotor', hinweis: 'mit oder ohne Getriebe – auf eine Achse ziehen' },
  ]},
  { gruppe: 'MESSEN UND BELASTEN', teile: [
    { typ: 'kraftmesser', name: 'Kraftmesser', hinweis: 'an einer Hebelstange – hält die Achse fest' },
    { typ: 'seiltrommel', name: 'Seiltrommel', hinweis: 'mit Gewicht – auf eine Achse ziehen' },
    { typ: 'seiltrommel', daten: { radius: 2, ende: 'kraftmesser' }, name: 'Schnur auf der Welle', hinweis: 'Schnurmethode: Faden mit Kraftmesser' },
    { typ: 'drehzahlmesser', name: 'Drehzahlmesser', hinweis: 'zeigt U/min – auf eine Achse ziehen' },
    { typ: 'zaehler', name: 'Umdrehungszähler', hinweis: 'zählt Umdrehungen – auf eine Achse ziehen' },
  ]},
];

const $ = id => document.getElementById(id);

/* Statuszeile: Meldung anzeigen, nach einiger Zeit wieder „Bereit“ */
let statusTimer = null;
function setzeStatus(text, dauerMs = 4000) {
  const el = $('status');
  el.textContent = text;
  el.classList.toggle('leer', text === 'Bereit');   // schmale Screens: „Bereit“ nicht einblenden
  clearTimeout(statusTimer);
  if (dauerMs > 0) statusTimer = setTimeout(() => { el.textContent = 'Bereit'; el.classList.add('leer'); }, dauerMs);
}

function bauePalette() {
  const ziel = $('palette');
  ziel.innerHTML = '';
  for (const g of PALETTE) {
    const kopf = document.createElement('div');
    kopf.className = 'palette-gruppe';
    kopf.textContent = g.gruppe;
    ziel.appendChild(kopf);
    for (const t of g.teile) {
      const karte = document.createElement('div');
      karte.className = 'palette-card' + (t.bald ? ' bald' : '');
      karte.title = t.bald ? 'Folgt in einer späteren Version' : t.hinweis;
      karte.innerHTML = '<div class="palette-text"><div class="palette-name"></div><div class="palette-hint"></div></div>';
      karte.querySelector('.palette-name').textContent = t.name;
      karte.querySelector('.palette-hint').textContent = t.hinweis;
      if (t.werkzeug) {
        // Werkzeug-Karte: antippen startet das Werkzeug (z.B. Riemen zwischen zwei Scheiben)
        karte.dataset.werkzeug = t.werkzeug;
        karte.classList.add('werkzeug');
        karte.addEventListener('click', () => GL.editor.werkzeuge[t.werkzeug].start());
      } else if (!t.bald) karte.addEventListener('pointerdown', e => GL.editor.ziehAusPalette(t.typ, t.name, e, t.daten));
      ziel.appendChild(karte);
    }
  }
}

/* Seitenleisten und Menü auf schmalen Bildschirmen (≤ 900 px, z.B. iPad hochkant) */
function richteLeistenEin() {
  const sidebar = $('sidebar'), menubar = $('menubar'), panel = $('panel');
  $('sidebar-toggle').addEventListener('click', () => sidebar.classList.toggle('open'));
  $('sidebar-overlay').addEventListener('click', () => sidebar.classList.remove('open'));
  $('menu-toggle').addEventListener('click', () => menubar.classList.toggle('open'));
  $('menu-overlay').addEventListener('click', () => menubar.classList.remove('open'));
  $('panel-toggle').addEventListener('click', () => panel.classList.toggle('open'));
  $('panel-overlay').addEventListener('click', () => panel.classList.remove('open'));
}

/* Hilfe-Fenster */
function richteHilfeEin() {
  const modal = $('help-modal');
  const auf = () => { modal.style.display = 'flex'; };
  const zu = () => { modal.style.display = 'none'; };
  $('btn-help-side').addEventListener('click', auf);
  $('help-close').addEventListener('click', zu);
  modal.addEventListener('click', e => { if (e.target === modal) zu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
}

document.addEventListener('DOMContentLoaded', () => {
  bauePalette();
  richteLeistenEin();
  richteHilfeEin();
});
