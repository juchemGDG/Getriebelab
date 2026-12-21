// Zwei Räder auf einer Achse: Aufstecken durch Ziehen, fest oder lose verbunden
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe, bildschirm } = require('./helpers');

const sitz = '#eigenschaften select[data-feld="Sitz auf der Achse"]';
const winkel = (page, id) => page.locator(`#szene [data-id="${id}"] .rad`).evaluate(e => Number(e.getAttribute('transform').match(/\((.*)\)/)[1]));

test('Vorhandenes Rad auf die Achse eines anderen ziehen: eine gemeinsame Achse, nächste Ebene, rückgängig in einem Schritt', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 50, 0);
  await ziehe(page, { x: 57, y: 0 }, { x: 8, y: 1 });   // nicht ganz genau: rastet ein
  let m = await modell(page);
  expect(m.achsen).toHaveLength(1);
  expect(m.teile.map(t => [t.id, t.achse, t.ebene])).toEqual([['Z1', 'A1', 1], ['Z2', 'A1', 2]]);
  await expect(page.locator('#status')).toHaveText('Auf Achse A1 gesteckt: Z2 (Ebene 2).');
  await expect(page.locator(sitz)).toHaveValue('false');
  await page.keyboard.press('Control+z');
  m = await modell(page);
  expect(m.achsen.map(a => [a.x, a.y])).toEqual([[0, 0], [50, 0]]);
  expect(fehler).toEqual([]);
});

test('Sonne auf die Mitte des Hohlrads ziehen: behält ihre eigene Achse', async ({ page }) => {
  await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell, h = M.neueAchse(m, 0, 0), s = M.neueAchse(m, 60, 0);
    M.neuesTeil(m, 'hohlrad', h.id, { modul: 1, z: 60, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', s.id, { modul: 1, z: 20, ebene: 1 });
  }));
  await ziehe(page, { x: 66, y: 0 }, { x: 6, y: 0 });
  const m = await modell(page);
  expect(m.achsen.map(a => [a.x, a.y])).toEqual([[0, 0], [0, 0]]);
});

test('Rad lose stellen: Es dreht sich unabhängig von Achse und zweitem Rad, wieder fest dreht alles mit', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell, a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 10, ebene: 2 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
  }));
  const p = await bildschirm(page, 42, 0);
  await page.mouse.click(p.x, p.y);   // Z2 markieren
  await page.selectOption(sitz, 'true');
  await expect(page.locator('#status')).toContainText('Z2 sitzt jetzt lose auf Achse A2');
  await expect(page.locator('.lose-ring')).toHaveCount(1);
  const vorher = [await winkel(page, 'Z2'), await winkel(page, 'Z3')];
  await page.click('#btn-start');
  await expect.poll(async () => Math.abs(await winkel(page, 'Z2') - vorher[0])).toBeGreaterThan(20);
  expect(await winkel(page, 'Z3')).toBe(vorher[1]);
  await page.click('#btn-start');

  // wieder fest: das Rad springt nicht, danach drehen beide
  const halt = await winkel(page, 'Z2');
  await page.selectOption(sitz, 'false');
  expect(await winkel(page, 'Z2')).toBeCloseTo(halt, 3);
  await page.click('#btn-start');
  await expect.poll(async () => Math.abs(await winkel(page, 'Z3') - vorher[1])).toBeGreaterThan(20);
  expect(fehler).toEqual([]);
});
