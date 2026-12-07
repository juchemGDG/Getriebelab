// Menü „Ansicht“: Beschriftungen ein- und ausblenden
const { test, expect } = require('@playwright/test');
const { oeffne, zieheAusPalette } = require('./helpers');

const texte = page => page.locator('#zeichenflaeche text.beschriftung').allTextContents();

test('Vorgabe: Name, Radius und Durchmesser; Zähnezahl und Modul aus', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  const t = await texte(page);
  expect(t).toEqual(expect.arrayContaining(['Z1', 'r = 10 mm', 'd = 20 mm']));
  expect(t).not.toContain('z = 20');
});

test('Optionen schalten Beschriftung und Kreise um und bleiben nach dem Neuladen', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 2', 0, 0);
  const kreise = () => page.locator('#oben g.beschriftungen > circle').count();
  expect(await kreise()).toBe(2);   // Teilkreis + Punkt am Radiusende

  await page.click('#btn-ansicht');
  await expect(page.locator('#ansicht-menu')).toBeVisible();
  await page.check('#ansicht-menu input[data-option="zaehne"]');
  await page.check('#ansicht-menu input[data-option="modul"]');
  await page.uncheck('#ansicht-menu input[data-option="masse"]');
  await page.check('#ansicht-menu input[data-option="kopfFuss"]');
  const t = await texte(page);
  expect(t).toEqual(expect.arrayContaining(['Z1', 'z = 20', 'm = 2']));
  expect(t).not.toContain('r = 20 mm');
  expect(await kreise()).toBe(3);   // Kopf-, Fuß- und Teilkreis, kein Radiuspunkt mehr

  await page.keyboard.press('Escape');
  await expect(page.locator('#ansicht-menu')).toBeHidden();

  await page.reload();
  await page.click('#btn-ansicht');
  await expect(page.locator('#ansicht-menu input[data-option="zaehne"]')).toBeChecked();
  await expect(page.locator('#ansicht-menu input[data-option="masse"]')).not.toBeChecked();
});

test('Teilkreis lässt sich ausblenden', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  const strichPunkt = page.locator('#zeichenflaeche circle[stroke-dasharray]');   // nur der Teilkreis
  await expect(strichPunkt).toHaveCount(1);
  await page.click('#btn-ansicht');
  await page.uncheck('#ansicht-menu input[data-option="teilkreis"]');
  await expect(strichPunkt).toHaveCount(0);
});
