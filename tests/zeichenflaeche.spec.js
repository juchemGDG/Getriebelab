// Zeichenfläche: Raster, Zoomen, Verschieben
const { test, expect } = require('@playwright/test');
const { oeffne } = require('./helpers');

const ansicht = page => page.evaluate(() => ({ zoom: GL.flaeche.zoom, x0: GL.flaeche.x0, y0: GL.flaeche.y0 }));

test('Start: 100 %, Ursprung in der Mitte, Raster vorhanden', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await expect(page.locator('#zoom-pct')).toHaveText('100 %');
  await expect(page.locator('#raster')).toHaveCount(1);
  const mitte = await page.evaluate(() => {
    const r = GL.flaeche.svg.getBoundingClientRect();
    return GL.flaeche.welt(r.left + r.width / 2, r.top + r.height / 2);
  });
  expect(Math.abs(mitte.x)).toBeLessThan(0.01);
  expect(Math.abs(mitte.y)).toBeLessThan(0.01);
  expect(fehler).toEqual([]);
});

test('Zoom-Knöpfe und Tasten', async ({ page }) => {
  await oeffne(page);
  await page.click('#zoom-in');
  await expect(page.locator('#zoom-pct')).toHaveText('125 %');
  await page.click('#zoom-out');
  await page.click('#zoom-out');
  await expect(page.locator('#zoom-pct')).toHaveText('80 %');   // 1,25 · 0,8 · 0,8
  await page.click('#zoom-pct');
  await expect(page.locator('#zoom-pct')).toHaveText('100 %');
  await page.keyboard.press('+');
  await expect(page.locator('#zoom-pct')).toHaveText('125 %');
});

test('Mausrad zoomt um den Mauszeiger, der Punkt darunter bleibt stehen', async ({ page }) => {
  await oeffne(page);
  await page.mouse.move(500, 400);
  const vorher = await page.evaluate(() => GL.flaeche.welt(500, 400));
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await ansicht(page)).zoom).toBeGreaterThan(1);
  const nachher = await page.evaluate(() => GL.flaeche.welt(500, 400));
  expect(Math.abs(nachher.x - vorher.x)).toBeLessThan(0.01);
  expect(Math.abs(nachher.y - vorher.y)).toBeLessThan(0.01);
});

test('Ziehen auf leerer Fläche verschiebt die Ansicht', async ({ page }) => {
  await oeffne(page);
  const vorher = await ansicht(page);
  await page.mouse.move(600, 400);
  await page.mouse.down();
  await page.mouse.move(700, 450, { steps: 5 });
  await page.mouse.up();
  const nachher = await ansicht(page);
  const s = await page.evaluate(() => GL.flaeche.s());
  expect(vorher.x0 - nachher.x0).toBeCloseTo(100 / s, 3);
  expect(vorher.y0 - nachher.y0).toBeCloseTo(50 / s, 3);
});
