// Elektromotor und Getriebemotor (G2 Aufgaben 1 und 10)
const { test, expect } = require('@playwright/test');
const { oeffne, zieheAusPalette } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');
// Zahl aus der Anzeige, sobald sie nicht mehr 0 ist (erstes Simulationsbild abwarten)
async function kraft(page, id) {
  await expect(messwert(page, id)).not.toHaveText('0 N');
  return Number((await messwert(page, id).textContent()).replace(' N', '').replace(',', '.'));
}

async function motorachse(page) {
  await page.evaluate(() => GL.editor.aendere(m => { GL.modell.neueAchse(m, 0, 0, true); }));
  await zieheAusPalette(page, 'Elektromotor', 0, 0);
}

test('Motor ohne und mit Getriebe: Drehzahl und Haltekraft (G2 Aufgabe 1)', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await motorachse(page);
  await expect(page.locator('#eigenschaften .eig-titel')).toHaveText('Motor MO1');
  await expect(page.locator('#eigenschaften')).toContainText('selbst messen!');
  await zieheAusPalette(page, 'Drehzahlmesser', 0, 0);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('6000 U/min ↻');
  await page.click('#btn-start');

  // Kraftmesser an 10 cm langer Stange hält die Welle fest
  await zieheAusPalette(page, 'Kraftmesser', 0, 0);
  await page.selectOption('#eigenschaften select[data-feld="Messbereich"]', '1');
  await page.click('#btn-start');
  const ohne = await kraft(page, 'KM1');
  await page.click('#btn-start');

  // Getriebemotor: deutlich größere Kraft
  await page.evaluate(() => { GL.editor.modell.teile.find(t => t.typ === 'motor').art = 'gm12'; });
  await page.click('#btn-start');
  const mit = await kraft(page, 'KM1');
  expect(mit / ohne).toBeGreaterThan(5);
  expect(fehler).toEqual([]);
});

test('Motor ausschalten: Gewicht sinkt; Start mit ausgeschaltetem Motor ohne Last meldet das', async ({ page }) => {
  await oeffne(page);
  await motorachse(page);
  await page.selectOption('#eigenschaften select[data-feld="Schalter"]', 'false');
  await page.click('#btn-start');
  await expect(page.locator('#status')).toHaveText('Der Motor ist aus.');
  await zieheAusPalette(page, 'Seiltrommel', 0, 0);
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('sinkt');
  await page.waitForTimeout(400);
  await page.click('#btn-start');
  expect(await page.evaluate(() => GL.editor.drehwinkel.get('A1'))).toBeGreaterThan(0);
});
