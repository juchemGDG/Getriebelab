/* GetriebeLab – Menü „Ansicht“: Beschriftungen und Hilfslinien ein-/ausblenden.
   Die Wahl merkt sich der Browser (nur Bequemlichkeit, darf fehlen). */
'use strict';

(function () {
  const ed = GL.editor;
  const SPEICHER = 'getriebelab_anzeige';
  const OPTIONEN = [
    ['namen', 'Namen (Z1, A1 …)'],
    ['teilkreis', 'Teilkreis (Strich-Punkt-Linie)'],
    ['masse', 'Radius und Durchmesser'],
    ['kopfFuss', 'Kopf- und Fußkreis'],
    ['zaehne', 'Zähnezahl z'],
    ['modul', 'Modul m'],
  ];

  try {
    const gemerkt = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
    if (gemerkt) for (const [k] of OPTIONEN) if (typeof gemerkt[k] === 'boolean') ed.anzeige[k] = gemerkt[k];
  } catch (e) { /* privates Fenster o.ä.: Vorgaben nehmen */ }

  function merke() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(ed.anzeige)); } catch (e) { /* egal */ }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const knopf = document.getElementById('btn-ansicht');
    const menue = document.getElementById('ansicht-menu');
    for (const [k, text] of OPTIONEN) {
      const zeile = document.createElement('label');
      zeile.className = 'ansicht-option';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.dataset.option = k;
      box.checked = ed.anzeige[k];
      box.addEventListener('change', () => { ed.anzeige[k] = box.checked; merke(); ed.aktualisiere(); });
      zeile.append(box, ' ' + text);
      menue.appendChild(zeile);
    }
    const zu = () => { menue.hidden = true; knopf.setAttribute('aria-expanded', 'false'); };
    knopf.addEventListener('click', e => {
      e.stopPropagation();
      if (!menue.hidden) return zu();
      for (const box of menue.querySelectorAll('input')) box.checked = ed.anzeige[box.dataset.option];
      const r = knopf.getBoundingClientRect();
      menue.style.left = Math.min(r.left, window.innerWidth - 260) + 'px';
      menue.style.top = (r.bottom + 4) + 'px';
      menue.hidden = false;
      knopf.setAttribute('aria-expanded', 'true');
    });
    document.addEventListener('pointerdown', e => {
      if (!menue.hidden && !menue.contains(e.target) && e.target !== knopf) zu();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') zu(); });
  });
})();
