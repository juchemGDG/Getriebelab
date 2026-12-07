/* GetriebeLab – Rechenkern: Fest- und Loslager (LernBaustein Getriebe 1, Aufgabe 7).
   Eine Welle läuft durch zwei Gestellwände (1 = vorne, 2 = hinten). Stellringe auf der Welle können an
   jeder Wand außen oder innen sitzen: achse.lagerung = { aussen1, innen1, innen2, aussen2 } (true/false).
   Schiebt man die Welle nach hinten (+), stößt ein Ring außen an Wand 1 oder innen an Wand 2 an;
   nach vorne (−) ein Ring innen an Wand 1 oder außen an Wand 2.
   Wand mit Ringen auf beiden Seiten = Festlager (hält in beide Richtungen), Wand ohne Ring = Loslager. */
'use strict';

(function (fabrik) {
  const modul = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = modul;
  else (globalThis.GL = globalThis.GL || {}).lagerung = modul;
})(function () {

  const PLAETZE = ['aussen1', 'innen1', 'innen2', 'aussen2'];

  /* Ergebnis: { art, wand }
     art: 'frei-vor' | 'frei-zurueck' | 'frei' – die Welle kann in Längsrichtung herausrutschen
          'fest-los'      – richtig: eine Wand ist Festlager (wand = 1 oder 2), die andere Loslager
          'angestellt'    – gehalten, aber zwischen beiden Wänden eingespannt (klemmt beim Ausdehnen)
          'ueberbestimmt' – mehr Ringe als nötig an beiden Wänden: zwei Festlager bzw. verspannt */
  function pruefe(l = {}) {
    const plus = new Set(), minus = new Set();   // Wände, die die Bewegung nach hinten (+) bzw. vorne (−) stoppen
    if (l.aussen1) plus.add(1);
    if (l.innen2) plus.add(2);
    if (l.innen1) minus.add(1);
    if (l.aussen2) minus.add(2);
    if (!plus.size && !minus.size) return { art: 'frei', wand: null };
    if (!plus.size) return { art: 'frei-zurueck', wand: null };   // rutscht nach hinten heraus
    if (!minus.size) return { art: 'frei-vor', wand: null };      // rutscht nach vorne heraus
    const waende = new Set([...plus, ...minus]);
    if (waende.size === 1) return { art: 'fest-los', wand: [...waende][0] };
    if (plus.size === 1 && minus.size === 1) return { art: 'angestellt', wand: null };
    return { art: 'ueberbestimmt', wand: null };
  }

  /* Wände benennen: Punktachsen vorne/hinten, Linienachsen links/rechts bzw. oben/unten */
  function namen(lage) {
    if (lage === 'h') return { 1: 'links', 2: 'rechts', vor: 'nach links', zurueck: 'nach rechts' };
    if (lage === 'v') return { 1: 'oben', 2: 'unten', vor: 'nach oben', zurueck: 'nach unten' };
    return { 1: 'vorne', 2: 'hinten', vor: 'nach vorne', zurueck: 'nach hinten' };
  }

  /* Meldung für die Schüler – beschreibt, was passiert, nicht, was richtig wäre */
  function text(ergebnis, lage) {
    const n = namen(lage);
    switch (ergebnis.art) {
      case 'frei': return 'Die Welle wird in Längsrichtung von nichts gehalten – sie kann herausrutschen.';
      case 'frei-vor': return `Die Welle kann ${n.vor} herausrutschen.`;
      case 'frei-zurueck': return `Die Welle kann ${n.zurueck} herausrutschen.`;
      case 'fest-los': return `Die Welle ist in Längsrichtung gehalten. Das Lager ${n[ergebnis.wand]} hält sie fest, `
        + `im Lager ${n[3 - ergebnis.wand]} kann sie sich frei ausdehnen.`;
      case 'angestellt': return 'Die Welle ist gehalten, aber zwischen beiden Lagern eingespannt. '
        + 'Wird sie warm und dehnt sich aus (oder ist das Gestell ungenau), klemmt sie.';
      default: return 'Die Welle wird an beiden Lagern in Längsrichtung festgehalten. '
        + 'Dehnt sie sich aus, verspannt sie sich – die Lagerung ist überbestimmt.';
    }
  }

  return { PLAETZE, pruefe, namen, text };
});
