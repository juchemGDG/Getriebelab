/* GetriebeLab – Fenster „Vorlagen“: fertige Aufbauten zu den Arbeitsblättern (js/kern/vorlagen.js).
   Eine Vorlage ersetzt das aktuelle Getriebe; Rückgängig holt es zurück. */
'use strict';

(function () {
  const $ = id => document.getElementById(id);

  document.addEventListener('DOMContentLoaded', () => {
    const modal = $('vorlagen-modal'), liste = $('vorlagen-liste');
    const zu = () => { modal.style.display = 'none'; };
    for (const v of GL.vorlagen.VORLAGEN) {
      const karte = document.createElement('button');
      karte.className = 'vorlage-karte';
      karte.dataset.vorlage = v.id;
      karte.innerHTML = '<span class="vorlage-titel"></span><span class="vorlage-bezug"></span><span class="vorlage-text"></span>';
      karte.querySelector('.vorlage-titel').textContent = v.titel;
      karte.querySelector('.vorlage-bezug').textContent = v.bezug;
      karte.querySelector('.vorlage-text').textContent = v.text;
      karte.addEventListener('click', () => {
        zu();
        GL.datei.uebernimm(GL.modell.alsDatei(v.baue(), v.titel), v.titel);
      });
      liste.appendChild(karte);
    }
    $('btn-vorlagen').addEventListener('click', () => {
      $('menubar').classList.remove('open');
      modal.style.display = 'flex';
    });
    $('vorlagen-close').addEventListener('click', zu);
    modal.addEventListener('click', e => { if (e.target === modal) zu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
  });
})();
