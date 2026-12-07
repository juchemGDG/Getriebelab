// Speichern und Laden als .getriebe-Datei
const fs = require('fs');
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

test('Speichern lädt eine .getriebe-Datei herunter, Laden stellt das Getriebe wieder her', async ({ page }, info) => {
  const { fehler, browserDialoge } = await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 20, 0);
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  const vorher = await modell(page);

  await page.click('#btn-save');
  await page.fill('#prompt-input', 'Versuch 1');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#prompt-ok')]);
  expect(download.suggestedFilename()).toBe('Versuch 1.getriebe');
  const pfad = info.outputPath('versuch.getriebe');
  await download.saveAs(pfad);
  const inhalt = JSON.parse(fs.readFileSync(pfad, 'utf8'));
  expect(inhalt).toMatchObject({ format: 'GetriebeLab', version: 1, name: 'Versuch 1' });
  await expect(page.locator('#breadcrumb')).toHaveText('Versuch 1');

  // Neu anfangen, dann die Datei laden
  await page.click('#btn-new');
  await page.click('#prompt-ok');
  await expect(page.locator('#breadcrumb')).toHaveText('Neues Getriebe');
  expect((await modell(page)).teile).toHaveLength(0);
  await page.setInputFiles('#datei-eingabe', pfad);
  await expect(page.locator('#breadcrumb')).toHaveText('Versuch 1');
  expect(await modell(page)).toEqual(vorher);
  await expect(page.locator('.eingriff-greift')).toHaveCount(1);

  // Laden ist rückgängig zu machen
  await page.click('#btn-undo');
  expect((await modell(page)).teile).toHaveLength(0);
  expect(fehler).toEqual([]);
  expect(browserDialoge).toEqual([]);
});

test('Eine fremde Datei wird mit verständlicher Meldung abgelehnt, das Getriebe bleibt', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await page.setInputFiles('#datei-eingabe', { name: 'bild.getriebe', mimeType: 'text/plain', buffer: Buffer.from('Hallo') });
  await expect(page.locator('#modal-title')).toHaveText('Datei kann nicht geöffnet werden');
  await expect(page.locator('#modal-body')).toContainText('keine GetriebeLab-Datei');
  await page.click('#modal-close');
  expect((await modell(page)).teile).toHaveLength(1);
});
