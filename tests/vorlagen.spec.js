// Vorlagen zu den Arbeitsblättern: laden, greifen, rückgängig
const { test, expect } = require('@playwright/test');
const { oeffne, modell } = require('./helpers');

test('Jede Vorlage lädt ohne Fehler und ohne Eingriffsprobleme', async ({ page }) => {
  const { fehler, browserDialoge } = await oeffne(page);
  const n = await page.evaluate(() => GL.vorlagen.VORLAGEN.length);
  for (let i = 0; i < n; i++) {
    await page.click('#btn-vorlagen');
    await page.locator('.vorlage-karte').nth(i).click();
    await expect(page.locator('#vorlagen-modal')).toBeHidden();
    const titel = await page.locator('.vorlage-karte .vorlage-titel').nth(i).textContent();
    await expect(page.locator('#breadcrumb')).toHaveText(titel);
    await expect(page.locator('[class*="eingriff-"]:not(.eingriff-greift)')).toHaveCount(0);
  }
  expect(fehler).toEqual([]);
  expect(browserDialoge).toEqual([]);
});

test('Vorlage „Mehrstufiges Stirnradgetriebe“ läuft; Rückgängig holt das vorige Getriebe', async ({ page }) => {
  await oeffne(page);
  await page.click('#btn-vorlagen');
  await page.locator('.vorlage-karte[data-vorlage="mehrstufig"]').click();
  await expect(page.locator('.eingriff-greift')).toHaveCount(3);
  expect((await modell(page)).teile.filter(t => t.typ === 'stirnrad')).toHaveLength(6);
  await page.click('#btn-start');
  await expect(page.locator('#status')).toHaveText('Läuft …');
  await page.click('#btn-start');
  await page.click('#btn-undo');
  expect((await modell(page)).teile).toHaveLength(0);
});
