// Reibung: Wirkungsgrade anzeigen, ohne Verluste (η = 1) einstellen
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

const zeile = (page, text) => page.locator('#eigenschaften .eig-zeile', { hasText: text }).locator('.eig-wert');

test('Wirkungsgrad steht beim Teil; ohne Verluste schaltet auf η = 1 und lässt sich rückgängig machen', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await expect(zeile(page, 'Wirkungsgrad η')).toHaveText('0,85 (beim Laufen)');

  // nichts markiert: Getriebe-Einstellungen mit Tabelle
  await page.keyboard.press('Escape');
  await expect(page.locator('#eigenschaften .eig-titel')).toHaveText('Getriebe');
  await expect(zeile(page, 'η Schnecke')).toHaveText('0,6');
  await expect(page.locator('#reibung-hinweis')).toBeHidden();
  await page.selectOption('#eigenschaften select[data-feld="Reibung"]', 'ideal');
  expect((await modell(page)).reibung).toBe('ideal');
  await expect(page.locator('#reibung-hinweis')).toBeVisible();
  await expect(zeile(page, 'η Schnecke')).toHaveCount(0);

  await page.click('#btn-undo');
  expect((await modell(page)).reibung).toBe('real');
  await expect(page.locator('#reibung-hinweis')).toBeHidden();
  expect(fehler).toEqual([]);
});

test('Ohne Verluste reicht beim Heben eine kleinere Kurbelkraft', async ({ page }) => {
  await oeffne(page);
  // Kurbel (3 cm) an Z1 (20 Zähne), Z2 (40 Zähne) mit Trommel r = 10 mm und 500 g: braucht ideal 0,82 N, mit η 0,96 N
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0, true), b = M.neueAchse(m, 30, 0, true);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 0.9 });
    M.neuesTeil(m, 'seiltrommel', b.id, { ebene: 0, radius: 10, masse: 500, ende: 'gewicht', bereich: 1 });
  }));
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('reicht nicht');
  await page.click('#btn-start');
  await page.keyboard.press('Escape');
  await page.selectOption('#eigenschaften select[data-feld="Reibung"]', 'ideal');
  await page.click('#btn-start');
  await expect(page.locator('#status')).toHaveText('Läuft …');
});
