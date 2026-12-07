/* GetriebeLab – Werte-Leiste „Messwerte“: alle Messgeräte mit ihrem aktuellen Wert.
   Wird nach jedem Zeichnen aufgefrischt, die Liste aber nur bei Änderung neu aufgebaut. */
'use strict';

(function () {
  const ed = GL.editor;
  let letzterText = null;

  function aktualisiere() {
    const box = document.getElementById('messwerte');
    const geraete = ed.modell.teile.filter(t => ed.typen[t.typ] && ed.typen[t.typ].messwert);
    const zeilen = geraete.map(t => [`${t.id} (${ed.typen[t.typ].name}, ${t.achse})`, ed.typen[t.typ].messwert(t)])
      .filter(([, wert]) => wert !== null);   // z.B. Seiltrommel ohne Kraftmesser
    const text = JSON.stringify(zeilen);
    if (text === letzterText) return;
    letzterText = text;
    box.replaceChildren();
    if (!zeilen.length) {
      const p = document.createElement('p');
      p.className = 'panel-leer';
      p.textContent = 'Noch keine Messgeräte eingebaut.';
      box.appendChild(p);
      return;
    }
    for (const [name, wert] of zeilen) {
      const z = ed.felder.zeile(box, name, wert);
      z.classList.add('messwert');
    }
  }

  ed.nachZeichnen.push(aktualisiere);
})();
