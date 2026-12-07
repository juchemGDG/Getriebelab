// iPad hochkant (768 px): Leisten sind Overlays und lassen sich antippen
const { test, expect } = require('@playwright/test');
const { oeffne } = require('./helpers');

const imBild = loc => loc.evaluate(el => {
  const r = el.getBoundingClientRect();
  return r.right > 0 && r.left < window.innerWidth;
});

test('Bauteil-Leiste und Werte-Leiste sind eingeklappt und öffnen per Tippen', async ({ page }) => {
  await oeffne(page);
  const sidebar = page.locator('#sidebar'), panel = page.locator('#panel');
  expect(await imBild(sidebar)).toBe(false);
  expect(await imBild(panel)).toBe(false);

  await page.tap('#sidebar-toggle');
  await expect(sidebar).toHaveClass(/open/);
  await page.waitForTimeout(300);           // Einblend-Animation
  expect(await imBild(sidebar)).toBe(true);

  // Tippen neben die Leiste schließt sie
  await page.touchscreen.tap(700, 500);
  await expect(sidebar).not.toHaveClass(/open/);

  await page.tap('#panel-toggle');
  await expect(panel).toHaveClass(/open/);
  // x = 400: weder Bauteil-Leiste (gleitet evtl. noch hinaus) noch Werte-Leiste
  await page.touchscreen.tap(400, 500);
  await expect(panel).not.toHaveClass(/open/);
});

test('Menü liegt hinter ⋮', async ({ page }) => {
  await oeffne(page);
  await expect(page.locator('#menubar')).toBeHidden();
  await page.tap('#menu-toggle');
  await expect(page.locator('#menubar')).toBeVisible();
});

test('Statuszeile erscheint als Hinweis über der Fläche, „Bereit“ wird nicht eingeblendet', async ({ page }) => {
  await oeffne(page);
  const status = page.locator('#status');
  await expect(status).toBeHidden();
  await page.tap('#sidebar-toggle');
  await page.locator('#palette .palette-card', { hasText: 'Stirnrad Modul 1' }).tap();
  await expect(status).toBeVisible();
  await expect(status).toContainText('eingesetzt');
  // liegt über der Zeichenfläche, nicht in der (zu schmalen) Kopfleiste
  const r = await status.boundingBox(), f = await page.locator('#zeichenflaeche').boundingBox();
  expect(r.y).toBeGreaterThanOrEqual(f.y - 20);
});

test('Palette lässt sich auf den Karten senkrecht wischen (scrollen)', async ({ page }) => {
  await oeffne(page);
  const ta = await page.locator('#palette .palette-card').first().evaluate(el => getComputedStyle(el).touchAction);
  expect(ta).toBe('pan-y');
});

test('Start-Knopf liegt auf schmalen Screens direkt in der Kopfleiste', async ({ page }) => {
  await oeffne(page);
  const kurz = page.locator('#btn-start-kurz');
  await expect(kurz).toBeVisible();
  await page.tap('#sidebar-toggle');
  await page.locator('#palette .palette-card', { hasText: 'Stirnrad Modul 1' }).tap();
  await page.tap('#sidebar-toggle');
  await page.locator('#palette .palette-card', { hasText: 'Handkurbel' }).tap();
  await kurz.tap();
  await expect(kurz).toHaveText('⏸');
  await kurz.tap();
  await expect(kurz).toHaveText('▶');
});
