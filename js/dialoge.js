/* GetriebeLab – eigene Dialoge statt alert/confirm/prompt.
   Browser-Dialoge blockieren die Seite, sehen auf dem iPad fremd aus und
   lassen sich in eingebetteten Seiten oft gar nicht anzeigen.

   zeigeMeldung(titel, text)            → Promise<void>
   frageBestaetigung(text, jaText)      → Promise<boolean>
   frageEingabe(text, vorgabe)          → Promise<string|null>  (null = Abbrechen) */
'use strict';

(function () {
  const $ = id => document.getElementById(id);

  /* Ein Dialog zur Zeit; Enter bestätigt, Esc bricht ab */
  let offen = null;

  function schliesse(ergebnis) {
    if (!offen) return;
    const { modal, fertig } = offen;
    offen = null;
    modal.style.display = 'none';
    fertig(ergebnis);
  }

  document.addEventListener('keydown', e => {
    if (!offen) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); schliesse(offen.abbruch); }
    else if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); schliesse(offen.ok()); }
  }, true);

  function zeigeMeldung(titel, text) {
    return new Promise(fertig => {
      $('modal-title').textContent = titel;
      $('modal-body').textContent = text;
      const modal = $('modal');
      modal.style.display = 'flex';
      offen = { modal, fertig, abbruch: undefined, ok: () => undefined };
      $('modal-close').focus();
    });
  }

  /* Gemeinsamer Ablauf für Rückfrage und Eingabe */
  function zeigeFrage(text, mitEingabe, vorgabe, jaText) {
    return new Promise(fertig => {
      const eingabe = $('prompt-input');
      $('prompt-title').textContent = mitEingabe ? 'Eingabe' : 'Bitte bestätigen';
      $('prompt-label').textContent = text;
      eingabe.style.display = mitEingabe ? 'block' : 'none';
      eingabe.value = mitEingabe ? (vorgabe ?? '') : '';
      $('prompt-ok').textContent = jaText || 'OK';
      const modal = $('prompt-modal');
      modal.style.display = 'flex';
      offen = {
        modal, fertig,
        abbruch: mitEingabe ? null : false,
        ok: () => (mitEingabe ? eingabe.value : true),
      };
      if (mitEingabe) { eingabe.focus(); eingabe.select(); } else $('prompt-ok').focus();
    });
  }

  const frageBestaetigung = (text, jaText) => zeigeFrage(text, false, '', jaText);
  const frageEingabe = (text, vorgabe) => zeigeFrage(text, true, vorgabe);

  document.addEventListener('DOMContentLoaded', () => {
    $('modal-close').addEventListener('click', () => schliesse(undefined));
    $('prompt-ok').addEventListener('click', () => offen && schliesse(offen.ok()));
    $('prompt-cancel').addEventListener('click', () => offen && schliesse(offen.abbruch));
    for (const id of ['modal', 'prompt-modal']) {
      $(id).addEventListener('click', e => { if (e.target.id === id && offen) schliesse(offen.abbruch); });
    }
  });

  window.zeigeMeldung = zeigeMeldung;
  window.frageBestaetigung = frageBestaetigung;
  window.frageEingabe = frageEingabe;
  /* Sicherheitsnetz: ein vergessenes alert() landet im eigenen Dialog */
  window.alert = text => { zeigeMeldung('Hinweis', String(text)); };
})();
