// Editor: Achsen setzen, markieren, verschieben, löschen, rückgängig
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe, bildschirm } = require('./helpers');

test('Antippen der Palettenkarte setzt eine Achse in die Mitte', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await page.click('#palette .palette-card:has-text("Achse")');
  const m = await modell(page);
  expect(m.achsen).toHaveLength(1);
  expect(m.achsen[0]).toMatchObject({ id: 'A1', x: 0, y: 0, eigenstaendig: true });
  await expect(page.locator('#eigenschaften .eig-titel')).toHaveText('Achse A1');
  await expect(page.locator('#status')).toHaveText('Achse A1 eingesetzt.');
  expect(fehler).toEqual([]);
});

test('Ziehen aus der Palette setzt an die Stelle (Raster 0,5 mm)', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Achse', 30.2, -20.1);
  const m = await modell(page);
  expect(m.achsen[0].x).toBe(30);
  expect(m.achsen[0].y).toBe(-20);
});

test('Achse verschieben, Lage eintippen, rückgängig und wiederholen', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Achse', 0, 0);
  await ziehe(page, { x: 0, y: 0 }, { x: 40, y: 10 });
  expect((await modell(page)).achsen[0]).toMatchObject({ x: 40, y: 10 });

  await page.fill('#eigenschaften input[data-feld="x"]', '22,5');
  await page.keyboard.press('Enter');
  expect((await modell(page)).achsen[0].x).toBe(22.5);

  await page.click('#btn-undo');
  expect((await modell(page)).achsen[0].x).toBe(40);
  await page.keyboard.press('Control+z');
  expect((await modell(page)).achsen[0]).toMatchObject({ x: 0, y: 0 });
  await page.click('#btn-redo');
  expect((await modell(page)).achsen[0].x).toBe(40);
});

test('Löschen mit Taste und Knopf, Klick ins Leere hebt Markierung auf', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Achse', 0, 0);
  await zieheAusPalette(page, 'Achse', 50, 0);
  await expect(page.locator('#btn-delete')).toBeEnabled();
  const leer = await bildschirm(page, -60, 40);
  await page.mouse.click(leer.x, leer.y);
  await expect(page.locator('#btn-delete')).toBeDisabled();
  await expect(page.locator('#eigenschaften')).toContainText('Kein Teil markiert.');

  const a1 = await bildschirm(page, 0, 0);
  await page.mouse.click(a1.x, a1.y);
  await page.keyboard.press('Delete');
  expect((await modell(page)).achsen.map(a => a.id)).toEqual(['A2']);
  const a2 = await bildschirm(page, 50, 0);
  await page.mouse.click(a2.x, a2.y);
  await page.click('#btn-delete');
  expect((await modell(page)).achsen).toHaveLength(0);
});

test('Neu fragt nach und lässt sich rückgängig machen', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Achse', 0, 0);
  await page.click('#btn-new');
  await page.click('#prompt-ok');
  expect((await modell(page)).achsen).toHaveLength(0);
  await page.click('#btn-undo');
  expect((await modell(page)).achsen).toHaveLength(1);
});
