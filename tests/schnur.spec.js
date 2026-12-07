// Schnurmethode (LernBaustein Getriebe 2, S. 3): Faden auf der Motorwelle, Kraftmesser am Boden
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Schnur auf der Motorwelle mit Kraftmesser: Kraft wird gemessen, Messbereich und Radius einstellbar', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0, true);
    M.neuesTeil(m, 'motor', a.id, { ebene: 4, art: 'motor', spannung: 3, richtung: 1, an: true });
  }));
  await zieheAusPalette(page, 'Schnur auf der Welle', 0, 0);
  const t = (await modell(page)).teile.find(x => x.typ === 'seiltrommel');
  expect(t).toMatchObject({ id: 'S1', radius: 2, ende: 'kraftmesser' });
  await expect(page.locator('#status')).toHaveText('Schnur S1 auf Achse A1 gesetzt.');
  await page.selectOption('#eigenschaften select[data-feld="Messbereich"]', '10');
  await page.click('#btn-start');
  await expect(messwert(page, 'S1')).toHaveText('4 N');   // 0,008 Nm / 2 mm
  await expect(page.locator('#status')).toContainText('S1 hält das Getriebe fest');
  await page.evaluate(() => { GL.editor.auswahl = new Set(['S1']); GL.editor.aktualisiere(); });
  await page.selectOption('#eigenschaften select[data-feld="Radius"]', '1.5');
  await expect(messwert(page, 'S1')).toHaveText('5,33 N');
  // Gewicht statt Kraftmesser: Messwert verschwindet aus der Liste
  await page.selectOption('#eigenschaften select[data-feld="Am Seil"]', 'gewicht');
  await expect(page.locator('#messwerte')).toContainText('Noch keine Messgeräte');
  expect(fehler).toEqual([]);
});
