/* GetriebeLab – Speichern und Laden als .getriebe-Datei (JSON, js/kern/modell.js: alsDatei/ausDatei).
   Speichern lädt die Datei herunter (auch auf dem iPad: „Dateien“), Laden öffnet die Dateiauswahl.
   Laden lässt sich rückgängig machen. */
'use strict';

(function () {
  const M = GL.modell, ed = GL.editor;
  const $ = id => document.getElementById(id);
  const ENDUNG = '.getriebe';

  const datei = {
    name: '',   // Name des Getriebes (steht oben in der Leiste)
  };

  function zeigeName() {
    $('breadcrumb').textContent = datei.name || 'Neues Getriebe';
  }

  /* Dateiname ohne Zeichen, die Betriebssysteme nicht mögen */
  const dateiname = name => (name.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ') || 'getriebe') + ENDUNG;

  datei.speichere = async function () {
    if (!ed.modell.achsen.length) { ed.status('Noch nichts gebaut – es gibt nichts zu speichern.'); return; }
    const name = await frageEingabe('Name des Getriebes:', datei.name || 'Mein Getriebe');
    if (name === null) return;
    datei.name = name.trim();
    zeigeName();
    const blob = new Blob([M.alsDatei(ed.modell, datei.name)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = dateiname(datei.name);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    ed.status(`Gespeichert als „${a.download}“ (im Download-Ordner).`, 6000);
  };

  /* Inhalt einer Datei übernehmen (auch für Vorlagen) */
  datei.uebernimm = function (text, quelle) {
    let d;
    try { d = M.ausDatei(text); } catch (e) {
      zeigeMeldung('Datei kann nicht geöffnet werden', `${quelle ? quelle + ':\n' : ''}${e.message}`);
      return false;
    }
    if (GL.sim && GL.sim.laeuft) GL.sim.pause();
    ed.aendere(m => {
      for (const k of Object.keys(m)) delete m[k];
      Object.assign(m, d.modell);
    });
    ed.drehwinkel.clear();
    ed.phasen && ed.phasen.clear();
    ed.auswahl.clear();
    if (GL.sim) GL.sim.zuruecksetzen();
    datei.name = d.name;
    zeigeName();
    GL.flaeche.passeAn();
    ed.aktualisiere();
    ed.status(`„${d.name || quelle || 'Getriebe'}“ geöffnet. (Rückgängig holt das vorige zurück.)`, 6000);
    return true;
  };

  datei.oeffne = function () {
    // ohne accept-Filter: iPadOS kennt die Endung .getriebe nicht und würde sonst alles ausgrauen
    $('datei-eingabe').value = '';
    $('datei-eingabe').click();
  };

  document.addEventListener('DOMContentLoaded', () => {
    const eingabe = $('datei-eingabe');
    eingabe.addEventListener('change', async () => {
      const f = eingabe.files && eingabe.files[0];
      if (!f) return;
      datei.uebernimm(await f.text(), f.name);
    });
    for (const [id, fn, titel] of [['btn-load', datei.oeffne, 'Getriebe aus einer .getriebe-Datei öffnen (Strg/⌘+O)'],
      ['btn-save', datei.speichere, 'Getriebe als .getriebe-Datei speichern (Strg/⌘+S)']]) {
      $(id).disabled = false;
      $(id).title = titel;
      $(id).addEventListener('click', () => { $('menubar').classList.remove('open'); fn(); });
    }
    document.addEventListener('keydown', e => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      if (document.querySelector('#modal[style*="flex"], #prompt-modal[style*="flex"]')) return;
      const k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); datei.speichere(); }
      else if (k === 'o') { e.preventDefault(); datei.oeffne(); }
    });
    // „Neu“ setzt auch den Namen zurück
    ed.nachNeu.push(() => { datei.name = ''; zeigeName(); });
  });

  GL.datei = datei;
})();
