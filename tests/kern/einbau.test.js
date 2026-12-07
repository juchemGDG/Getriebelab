// Rechenkern: Einbaubarkeit der Planetenräder (Sonne, Hohlrad, mehrere Planeten auf einem Steg)
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../js/kern/modell.js');
const G = require('../../js/kern/geometrie.js');
const K = require('../../js/kern/kinematik.js');
const P = require('../../js/kern/physik.js');

/* Sonne zS, Hohlrad zH, Planeten (zH − zS)/2 unter den angegebenen Winkeln (Grad) */
function getriebe(zS, zH, winkel) {
  const m = M.neuesModell();
  const s = M.neueAchse(m, 0, 0), st = M.neueAchse(m, 0, 0), h = M.neueAchse(m, 0, 0);
  M.neuesTeil(m, 'stirnrad', s.id, { modul: 1, z: zS, ebene: 1 });
  const steg = M.neuesTeil(m, 'steg', st.id, { ebene: 0.5 });
  M.neuesTeil(m, 'hohlrad', h.id, { modul: 1, z: zH, ebene: 1 });
  const zP = (zH - zS) / 2, a = G.achsabstand(G.teilkreis(1, zS), G.teilkreis(1, zP));
  const planeten = winkel.map(w => {
    const r = w * Math.PI / 180;
    const p = M.neueAchse(m, Math.round(a * Math.cos(r) * 1000) / 1000, Math.round(a * Math.sin(r) * 1000) / 1000);
    p.steg = steg.id;
    return M.neuesTeil(m, 'stirnrad', p.id, { modul: 1, z: zP, ebene: 1 }).id;
  });
  return { m, planeten, sonne: s.id, hohlrad: h.id };   // sonne, hohlrad: Achsen-Ids
}
const versetzt = m => K.eingriffe(m).filter(e => e.art === 'versetzt').map(e => e.b);

test('Einbau: 20 + 60 = 80 Zähne – vier Planeten (90°) passen, drei (120°) nicht', () => {
  assert.deepEqual(versetzt(getriebe(20, 60, [0, 90, 180, 270]).m), []);
  const { m, planeten } = getriebe(20, 60, [0, 120, 240]);
  assert.deepEqual(versetzt(m), [planeten[1], planeten[2]]);
});

test('Einbau: 30 + 60 = 90 Zähne – drei Planeten (120°) passen', () => {
  assert.deepEqual(versetzt(getriebe(30, 60, [0, 120, 240]).m), []);
});

test('Einbau: ungleich verteilte Planeten passen, wenn der Winkel ein Vielfaches von 360°/(zS + zH) ist', () => {
  assert.deepEqual(versetzt(getriebe(20, 60, [0, 117]).m), []);     // 117° · 80 / 360° = 26
  assert.equal(versetzt(getriebe(20, 60, [0, 118]).m).length, 1);  // 26,2 Zahnteilungen
});

test('Einbau: ein einzelnes Planetenrad passt immer; ohne Hohlrad gibt es keine Bedingung', () => {
  assert.deepEqual(versetzt(getriebe(20, 60, [37]).m), []);
  const { m, hohlrad } = getriebe(20, 60, [0, 120, 240]);
  m.teile = m.teile.filter(t => t.achse !== hohlrad);
  assert.deepEqual(versetzt(m), []);
});

test('Einbau: nicht einbaubares Planetenrad blockiert das Getriebe', () => {
  const { m, sonne, hohlrad } = getriebe(20, 60, [0, 120]);
  M.neuesTeil(m, 'feststeller', hohlrad, { ebene: 0 });
  M.neuesTeil(m, 'kurbel', sonne, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 50 });
  assert.equal(P.betrieb(m).zustand, 'blockiert');
  // mit 90° statt 120° läuft es
  const g = getriebe(20, 60, [0, 90]);
  M.neuesTeil(g.m, 'feststeller', g.hohlrad, { ebene: 0 });
  M.neuesTeil(g.m, 'kurbel', g.sonne, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 50 });
  assert.equal(P.betrieb(g.m).zustand, 'laeuft');
});

test('Einbau: Winkelraster zum Einrasten', () => {
  const { m, planeten, sonne } = getriebe(20, 60, [0, 120]);
  const r = K.planetenRaster(m, M.achseVon(m, M.finde(m, planeten[1])));   // Bezug ist der erste Planet
  assert.ok(Math.abs(r.schritt - 2 * Math.PI / 80) < 1e-12);
  assert.ok(Math.abs(r.bezug) < 1e-9);
  assert.equal(K.planetenRaster(m, M.finde(m, sonne)), null);   // Sonne ist kein Planet
});
