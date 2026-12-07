// Rechenkern: Vorlagen – alle Räder greifen, nichts klemmt, Betrieb ist berechenbar
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../js/kern/modell.js');
const K = require('../../js/kern/kinematik.js');
const { VORLAGEN } = require('../../js/kern/vorlagen.js');

for (const v of VORLAGEN) {
  test(`Vorlage „${v.titel}“: sauber gebaut`, () => {
    const m = v.baue();
    // übersteht Speichern und Laden
    assert.deepEqual(M.ausDatei(M.alsDatei(m, v.titel)).modell, JSON.parse(JSON.stringify(m)));
    const probleme = K.eingriffe(m).filter(e => e.art !== 'greift');
    assert.deepEqual(probleme.map(e => `${e.a}/${e.b}: ${e.art}`), []);
    assert.ok(m.teile.every(t => !/messer$|zaehler/.test(t.typ) || t.typ === 'kraftmesser'), 'keine Messgeräte vorgegeben');
  });
}

test('Vorlagen: erwartete Eingriffe', () => {
  const anzahl = id => K.eingriffe(VORLAGEN.find(v => v.id === id).baue()).filter(e => e.art === 'greift').length;
  assert.equal(anzahl('zuordnen'), 2);     // Zahnräder und Reibräder
  assert.equal(anzahl('schnecke'), 1);
  assert.equal(anzahl('achslagen'), 2);    // Kegelräder, Ritzel–Zahnstange
  assert.equal(anzahl('zaehlen'), 2);
  assert.equal(anzahl('mehrstufig'), 3);
  assert.equal(anzahl('teebeutel'), 1);
  assert.equal(anzahl('planet'), 6);       // 3 × Sonne–Planet, 3 × Planet–Hohlrad
});
