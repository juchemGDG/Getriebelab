// Drehzahlmesser und Umdrehungszähler (G1 Aufgabe 2c, G2 Aufgabe 2)
const { test, expect } = require('@playwright/test');
const { oeffne, zieheAusPalette } = require('./helpers');

async function getriebe(page) {
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3 });
  }));
}

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Drehzahlmesser zeigt im Lauf die Drehzahl, im Stillstand 0', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Drehzahlmesser', 30, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 0, 0);
  await expect(messwert(page, 'DM1')).toHaveText('0 U/min');
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('15 U/min ↺');
  await expect(messwert(page, 'DM2')).toHaveText('30 U/min ↻');
  await expect(page.locator('#szene text', { hasText: '15 U/min' })).toHaveCount(1);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('0 U/min');
  expect(fehler).toEqual([]);
});

test('Umdrehungszähler zählt mit und lässt sich mit ⟲ nullen', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Umdrehungszähler', 0, 0);
  await zieheAusPalette(page, 'Umdrehungszähler', 30, 0);
  await page.click('#btn-start');
  await page.waitForTimeout(1200);
  await page.click('#btn-start');
  const u = async id => Number((await messwert(page, id).textContent()).replace(' U', '').replace(',', '.'));
  const an = await u('UZ1'), ab = await u('UZ2');
  expect(an).toBeGreaterThan(0.3);
  expect(ab / an).toBeCloseTo(0.5, 1);
  await page.click('#btn-reset');
  await expect(messwert(page, 'UZ1')).toHaveText('0 U');
});
