// Fenster „Getriebearten“: alle Seiten mit Skizze und Formel, Wechseln, Schließen
const { test, expect } = require('@playwright/test');
const { oeffne } = require('./helpers');

test('Getriebearten: jede Seite hat Skizze, Übersetzung und Lab-Hinweis', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await page.click('#btn-arten');
  await expect(page.locator('#arten-modal')).toBeVisible();
  await expect(page.locator('#arten-inhalt h3')).toHaveText('Stirnradgetriebe');
  const knoepfe = page.locator('#arten-nav button');
  const n = await knoepfe.count();
  expect(n).toBeGreaterThanOrEqual(8);
  for (let i = 0; i < n; i++) {
    await knoepfe.nth(i).click();
    await expect(knoepfe.nth(i)).toHaveClass(/aktiv/);
    await expect(page.locator('#arten-inhalt svg.arten-skizze > *').first()).toBeVisible();
    await expect(page.locator('#arten-inhalt .arten-formel').first()).toBeVisible();
    await expect(page.locator('#arten-inhalt h4', { hasText: 'Im Lab ausprobieren' })).toHaveCount(1);
  }
  // zwei Gruppen: Getriebearten und Grundbegriffe
  await expect(page.locator('#arten-nav .arten-gruppe')).toHaveText(['Getriebearten', 'Grundbegriffe']);
  await page.locator('#arten-nav button', { hasText: 'Teilkreis und Modul' }).click();
  await expect(page.locator('#arten-inhalt .arten-formel').first()).toHaveText('d = m · z');
  await page.locator('#arten-nav button', { hasText: 'Planetengetriebe' }).click();
  await expect(page.locator('#arten-inhalt')).toContainText('Hohlrad fest');
  await page.keyboard.press('Escape');
  await expect(page.locator('#arten-modal')).toBeHidden();
  // beim nächsten Öffnen bleibt die zuletzt gelesene Seite
  await page.click('#btn-arten');
  await expect(page.locator('#arten-inhalt h3')).toHaveText('Planetengetriebe');
  await page.click('#arten-close');
  await expect(page.locator('#arten-modal')).toBeHidden();
  expect(fehler).toEqual([]);
});
