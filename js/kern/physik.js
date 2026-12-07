/* GetriebeLab – Rechenkern: Betrieb des Getriebes.
   betrieb(m) → { zustand, omega: { achseId: rad/s }, antrieb, kin, meldung }
     zustand: 'laeuft' | 'blockiert' | 'unbestimmt' | 'kein-antrieb'
   Winkelgeschwindigkeit positiv = im Uhrzeigersinn (Bildschirm, y nach unten). */
'use strict';

(function (fabrik) {
  if (typeof module === 'object' && module.exports) {
    module.exports = fabrik(require('./kinematik.js'));
  } else {
    (globalThis.GL = globalThis.GL || {}).physik = fabrik(GL.kinematik);
  }
})(function (K) {

  const ANTRIEBE = ['kurbel'];
  const UPM = 2 * Math.PI / 60;   // 1 U/min in rad/s

  const liste = ids => ids.length > 1 ? ids.slice(0, -1).join(', ') + ' und ' + ids[ids.length - 1] : ids[0];

  function blockadeText(grund) {
    if (grund.grund === 'feststeller') return `Das Getriebe ist blockiert: Feststeller ${grund.teile[0]} hält eine Achse im Kraftfluss fest.`;
    if (grund.grund === 'klemmt') return `Das Getriebe ist blockiert: ${grund.teile[0]} und ${grund.teile[1]} klemmen.`;
    if (grund.grund === 'welle') return `Das Getriebe ist blockiert: ${grund.teile[0]} stößt an die Welle von Achse ${grund.teile[1]}.`;
    return 'Das Getriebe ist blockiert: Die Räder bilden einen geschlossenen Ring und halten sich gegenseitig fest.';
  }

  function betrieb(m) {
    const omega = Object.fromEntries(m.achsen.map(a => [a.id, 0]));
    const antriebe = m.teile.filter(t => ANTRIEBE.includes(t.typ));
    if (!antriebe.length) {
      return { zustand: 'kein-antrieb', omega, antrieb: null, kin: null, meldung: 'Kein Antrieb – setze eine Handkurbel auf eine Achse.' };
    }
    const an = antriebe[0];
    const kin = K.loese(m, an.achse);
    const ergebnis = { zustand: 'laeuft', omega, antrieb: an, kin, meldung: '' };
    if (antriebe.length > 1) ergebnis.meldung = `Mehrere Antriebe – es zählt nur ${an.id}. `;
    if (kin.zustand === 'blockiert') {
      ergebnis.zustand = 'blockiert';
      ergebnis.meldung += blockadeText(kin.grund);
      return ergebnis;
    }
    const omegaAn = an.richtung * an.n * UPM;
    for (const id in kin.c) omega[id] = kin.c[id] * omegaAn;
    if (kin.zustand === 'unbestimmt') {
      ergebnis.zustand = 'unbestimmt';
      ergebnis.meldung += `Achse ${liste(kin.unbestimmt)} kann sich frei mitdrehen – das Getriebe ist nicht eindeutig. Halte ein Teil fest.`;
    }
    return ergebnis;
  }

  return { UPM, betrieb };
});
