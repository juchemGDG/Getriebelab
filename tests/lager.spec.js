// Lagerart je Achse und für alle Achsen
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

const zeile = (page, text) => page.locator('#eigenschaften .eig-zeile', { hasText: text }).locator('.eig-wert');

test('Lager je Achse wählen; „Alle Lager“ setzt alle; Holz kostet beim Heben Kraft', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Achse', 0, 0);
  await page.selectOption('#eigenschaften select[data-feld="Lager"]', 'holz');
  await expect(zeile(page, 'Wirkungsgrad η')).toHaveText('0,8 (beim Laufen)');
  expect((await modell(page)).achsen[0].lager).toBe('holz');

  await zieheAusPalette(page, 'Achse', 40, 0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#eigenschaften select[data-feld="Alle Lager"]')).toHaveValue('gemischt');
  await page.selectOption('#eigenschaften select[data-feld="Alle Lager"]', 'gleit');
  expect((await modell(page)).achsen.map(a => a.lager)).toEqual(['gleit', 'gleit']);
  await page.selectOption('#eigenschaften select[data-feld="Alle Lager"]', '');
  expect((await modell(page)).achsen.map(a => a.lager)).toEqual([undefined, undefined]);
  expect(fehler).toEqual([]);
});

test('Mit Holzlagern reicht dieselbe Kurbelkraft nicht mehr', async ({ page }) => {
  await oeffne(page);
  // braucht ohne Lagerverluste 0,96 N, mit zwei Holzlagern 1,51 N
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0, true), b = M.neueAchse(m, 30, 0, true);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 1.2 });
    M.neuesTeil(m, 'seiltrommel', b.id, { ebene: 0, radius: 10, masse: 500, ende: 'gewicht', bereich: 1 });
  }));
  await page.click('#btn-start');
  await expect(page.locator('#status')).toHaveText('Läuft …');
  await page.click('#btn-start');
  await page.keyboard.press('Escape');
  await page.selectOption('#eigenschaften select[data-feld="Alle Lager"]', 'holz');
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('reicht nicht');
});
