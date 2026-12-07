/* GetriebeLab – Simulation: Start/Pause, Zeitlupe, Zurücksetzen, Animation.
   Je Bild wird der Betrieb neu berechnet (js/kern/physik.js) und die Achsen weitergedreht.
   So wirken Änderungen am Getriebe auch während des Laufens sofort. */
'use strict';

(function () {
  const ed = GL.editor;
  const $ = id => document.getElementById(id);

  const sim = {
    laeuft: false,
    zeitfaktor: 1,
    zeit: 0,             // simulierte Sekunden seit dem Zurücksetzen
    letzter: null,       // letzter Betriebszustand
    beiSchritt: [],      // Rückrufe je Bild (z.B. Messgeräte), erhalten (betrieb, dt)
  };

  let letzteZeit = null, letzteMeldung = '';

  function schritt(jetzt) {
    if (!sim.laeuft) return;
    const dt = letzteZeit === null ? 0 : Math.min(0.1, (jetzt - letzteZeit) / 1000) * sim.zeitfaktor;
    letzteZeit = jetzt;
    const b = GL.physik.betrieb(ed.modell, { drehwinkel: Object.fromEntries(ed.drehwinkel) });
    sim.letzter = b;
    sim.zeit += dt;
    for (const id in b.omega) {
      if (b.omega[id] !== 0) ed.drehwinkel.set(id, (ed.drehwinkel.get(id) || 0) + b.omega[id] * dt);
    }
    for (const cb of sim.beiSchritt) cb(b, dt);
    // Gewicht oben an der Trommel angekommen?
    const dw = Object.fromEntries(ed.drehwinkel);
    const oben = ed.modell.teile.find(t => t.typ === 'seiltrommel' && t.ende !== 'kraftmesser' && GL.physik.seillaenge(t, dw) <= GL.physik.seilOben(t));
    if (oben) {
      sim.pause();
      ed.status(`Das Gewicht an ${oben.id} ist oben an der Trommel angekommen. ⟲ setzt zurück.`, 0);
      return;
    }
    const stange = ed.zahnstangeAmEnde && ed.zahnstangeAmEnde();
    if (stange) {
      sim.pause();
      ed.status(`Die Zahnstange ${stange.id} ist am Ende angekommen. ⟲ setzt zurück.`, 0);
      return;
    }
    if (b.meldung !== letzteMeldung) {
      letzteMeldung = b.meldung;
      if (b.meldung) ed.status(b.meldung, 0);
      else ed.status('Läuft …', 0);
    }
    ed.zeichne();
    requestAnimationFrame(schritt);
  }

  sim.start = function () {
    const b = GL.physik.betrieb(ed.modell, { drehwinkel: Object.fromEntries(ed.drehwinkel) });
    if (b.zustand === 'kein-antrieb') { ed.status(b.meldung, 6000); return; }
    sim.laeuft = true;
    letzteZeit = null;
    letzteMeldung = null;
    $('btn-start').textContent = '⏸ Pause';
    $('btn-start').classList.add('aktiv');
    $('btn-start-kurz').textContent = '⏸';
    $('btn-start-kurz').classList.add('aktiv');
    requestAnimationFrame(schritt);
  };

  sim.pause = function () {
    sim.laeuft = false;
    $('btn-start').textContent = '▶ Start';
    $('btn-start').classList.remove('aktiv');
    $('btn-start-kurz').textContent = '▶';
    $('btn-start-kurz').classList.remove('aktiv');
    ed.zeichne();   // Drehzahlmesser zeigen im Stillstand 0
    ed.status('Angehalten.');
  };

  sim.zuruecksetzen = function () {
    ed.drehwinkel.clear();
    sim.zeit = 0;
    for (const cb of sim.beiSchritt) cb(null, 0);   // Messgeräte nullen
    ed.aktualisiere();
    ed.status('Zurückgesetzt.');
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('btn-start').addEventListener('click', () => (sim.laeuft ? sim.pause() : sim.start()));
    $('btn-start-kurz').addEventListener('click', () => (sim.laeuft ? sim.pause() : sim.start()));   // schmale Screens
    $('btn-reset').addEventListener('click', sim.zuruecksetzen);
    $('zeitlupe').addEventListener('change', e => { sim.zeitfaktor = Number(e.target.value); });
    document.addEventListener('keydown', e => {
      if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ') { e.preventDefault(); sim.laeuft ? sim.pause() : sim.start(); }
    });
  });

  GL.sim = sim;
})();
