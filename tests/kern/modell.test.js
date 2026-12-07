// Rechenkern: Datenmodell und Verlauf
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../js/kern/modell.js');

test('Namen werden fortlaufend vergeben und nie wiederverwendet', () => {
  const m = M.neuesModell();
  const a1 = M.neueAchse(m, 0, 0, true);
  const a2 = M.neueAchse(m, 30, 0, true);
  assert.deepEqual([a1.id, a2.id], ['A1', 'A2']);
  M.entferne(m, ['A2']);
  assert.equal(M.neueAchse(m, 0, 0).id, 'A3');
  const z = M.neuesTeil(m, 'stirnrad', 'A1', { modul: 1, z: 20, ebene: 1 });
  assert.equal(z.id, 'Z1');
  assert.equal(M.finde(m, 'Z1').z, 20);
});

test('Achse löschen nimmt ihre Teile und Maße mit', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0, true), b = M.neueAchse(m, 30, 0, true);
  M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
  M.neuesMass(m, a.id, b.id);
  M.entferne(m, [a.id]);
  assert.equal(m.teile.length, 0);
  assert.equal(m.masse.length, 0);
  assert.deepEqual(m.achsen.map(x => x.id), ['A2']);
});

test('Träger-Achse verschwindet mit ihrem letzten Teil, selbst gesetzte Achse bleibt', () => {
  const m = M.neuesModell();
  const traeger = M.neueAchse(m, 0, 0, false);
  const eigene = M.neueAchse(m, 50, 0, true);
  const z1 = M.neuesTeil(m, 'stirnrad', traeger.id, { modul: 1, z: 20, ebene: 1 });
  const z2 = M.neuesTeil(m, 'stirnrad', traeger.id, { modul: 1, z: 40, ebene: 2 });
  const z3 = M.neuesTeil(m, 'stirnrad', eigene.id, { modul: 1, z: 30, ebene: 1 });
  M.entferne(m, [z1.id]);
  assert.ok(M.istAchse(m, traeger.id), 'noch ein Rad drauf');
  M.entferne(m, [z2.id, z3.id]);
  assert.ok(!M.istAchse(m, traeger.id));
  assert.ok(M.istAchse(m, eigene.id));
});

test('Verlauf: rückgängig und wiederholen', () => {
  let m = M.neuesModell();
  const v = new M.Verlauf();
  v.merke(m); M.neueAchse(m, 0, 0, true);
  v.merke(m); m.achsen[0].x = 10;
  assert.equal(v.kannVor, false);
  m = v.rueckgaengig(m);
  assert.equal(m.achsen[0].x, 0);
  m = v.rueckgaengig(m);
  assert.equal(m.achsen.length, 0);
  assert.equal(v.rueckgaengig(m), null);
  m = v.wiederholen(m);
  m = v.wiederholen(m);
  assert.equal(m.achsen[0].x, 10);
  // neue Änderung verwirft den Wiederholen-Stapel
  v.merke(m); v.rueckgaengig(m); v.merke(m);
  assert.equal(v.kannVor, false);
});

test('Datei: speichern und wieder laden ergibt dasselbe Modell', () => {
  const m = M.neuesModell();
  const a = M.neueAchse(m, 0, 0, true), b = M.neueAchse(m, 30, 0);
  M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
  const r1 = M.neuesTeil(m, 'riemenscheibe', a.id, { d: 20, ebene: 2 }), r2 = M.neuesTeil(m, 'riemenscheibe', b.id, { d: 40, ebene: 2 });
  M.neuesZugmittel(m, 'riemen', r1.id, r2.id, { gekreuzt: false });
  M.neuesMass(m, a.id, b.id);
  const d = M.ausDatei(M.alsDatei(m, 'Mein Getriebe'));
  assert.equal(d.name, 'Mein Getriebe');
  assert.deepEqual(d.modell, JSON.parse(JSON.stringify(m)));
});

test('Datei: fremde, neuere und beschädigte Dateien werden mit Meldung abgelehnt', () => {
  assert.throws(() => M.ausDatei('kein json'), /keine GetriebeLab-Datei/);
  assert.throws(() => M.ausDatei('{"format":"PAP"}'), /keine GetriebeLab-Datei/);
  assert.throws(() => M.ausDatei('{"format":"GetriebeLab","version":99,"modell":{}}'), /neueren Version/);
  const kaputt = { format: 'GetriebeLab', version: 1, modell: { achsen: [{ id: 'A1', x: 0, y: 0 }], teile: [{ id: 'Z1', typ: 'stirnrad', achse: 'A7' }] } };
  assert.throws(() => M.ausDatei(JSON.stringify(kaputt)), /beschädigt: Z1 sitzt auf keiner Achse/);
});

test('Datei: fehlende Zähler werden ergänzt, damit keine Namen doppelt vergeben werden', () => {
  const datei = { format: 'GetriebeLab', version: 1, modell: { achsen: [{ id: 'A4', x: 0, y: 0 }], teile: [{ id: 'Z9', typ: 'stirnrad', achse: 'A4', modul: 1, z: 20, ebene: 1 }] } };
  const { modell } = M.ausDatei(JSON.stringify(datei));
  assert.equal(M.neueAchse(modell, 10, 0).id, 'A5');
  assert.equal(M.neuesTeil(modell, 'stirnrad', 'A5', {}).id, 'Z10');
  assert.deepEqual(modell.zugmittel, []);
});
