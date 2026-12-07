/* GetriebeLab – Rechenkern: Zahlen für die Anzeige (deutsches Komma).
   Kern-Module greifen nicht auf das DOM zu und laufen auch unter Node (Tests). */
'use strict';

(function (fabrik) {
  const modul = fabrik();
  if (typeof module === 'object' && module.exports) module.exports = modul;
  else (globalThis.GL = globalThis.GL || {}).zahlen = modul;
})(function () {

  /* Zahl mit höchstens `stellen` Nachkommastellen, ohne überflüssige Nullen:
     formatZahl(0.035) → "0,035", formatZahl(2.50) → "2,5", formatZahl(1234.5) → "1234,5" */
  function formatZahl(wert, stellen = 3) {
    if (!Number.isFinite(wert)) return '–';
    let text = wert.toFixed(stellen);
    if (text.includes('.')) text = text.replace(/0+$/, '').replace(/\.$/, '');
    if (text === '-0') text = '0';
    return text.replace('.', ',');
  }

  /* Messwert mit Einheit, z.B. formatGroesse(0.7, 'N') → "0,7 N" (schmales Leerzeichen) */
  function formatGroesse(wert, einheit, stellen = 3) {
    return formatZahl(wert, stellen) + ' ' + einheit;
  }

  /* Eingabe mit Komma oder Punkt lesen; liefert NaN bei Unsinn */
  function leseZahl(text) {
    const t = String(text).trim().replace(',', '.');
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
  }

  return { formatZahl, formatGroesse, leseZahl };
});
