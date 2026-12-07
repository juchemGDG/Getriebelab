// Abstand messen (LernBaustein Getriebe 1, Aufgabe 4 und „praktischer Weg“)
const { test, expect } = require('@playwright/test');
const { oeffne, modell, bildschirm, ziehe } = require('./helpers');

async function klickeWelt(page, x, y) {
  const p = await bildschirm(page, x, y);
  await page.mouse.click(p.x, p.y);
}

async function zweiAchsen(page) {
  await page.evaluate(() => GL.editor.aendere(m => {
    GL.modell.neueAchse(m, 0, 0, true);
    GL.modell.neueAchse(m, 30, 40, true);
  }));
}

test('Zwei Achsen anklicken ergibt ein Maß von 50 mm', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zweiAchsen(page);
  await page.click('#btn-messen');
  await expect(page.locator('#btn-messen')).toHaveClass(/aktiv/);
  await klickeWelt(page, 0, 0);
  await expect(page.locator('#status')).toContainText('zweite Achse');
  await klickeWelt(page, 30, 40);
  const m = await modell(page);
  expect(m.masse).toEqual([{ id: 'M1', typ: 'mass', von: 'A1', bis: 'A2' }]);
  await expect(page.locator('#oben g.mass text')).toHaveText('50 mm');
  await expect(page.locator('#eigenschaften')).toContainText('Abstand50 mm');
  await expect(page.locator('#btn-messen')).not.toHaveClass(/aktiv/);
  expect(fehler).toEqual([]);
});

test('Maß folgt der Achse beim Verschieben und verschwindet mit ihr', async ({ page }) => {
  await oeffne(page);
  await zweiAchsen(page);
  await page.click('#btn-messen');
  await klickeWelt(page, 0, 0);
  await klickeWelt(page, 30, 40);
  await ziehe(page, { x: 30, y: 40 }, { x: 22.5, y: 0 });
  await expect(page.locator('#oben g.mass text')).toHaveText('22,5 mm');
  await klickeWelt(page, 22.5, 0);
  await page.keyboard.press('Delete');
  expect((await modell(page)).masse).toHaveLength(0);
});

test('Maß lässt sich anklicken und löschen; Esc bricht das Messen ab', async ({ page }) => {
  await oeffne(page);
  await zweiAchsen(page);
  await page.click('#btn-messen');
  await klickeWelt(page, 0, 0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#btn-messen')).not.toHaveClass(/aktiv/);
  await page.click('#btn-messen');
  await klickeWelt(page, 0, 0);
  await klickeWelt(page, 30, 40);
  await klickeWelt(page, -50, 50);                // Markierung aufheben
  await klickeWelt(page, 15, 20);                 // Mitte der Maßlinie
  await expect(page.locator('#eigenschaften .eig-titel')).toHaveText('Abstandsmaß M1');
  await page.keyboard.press('Delete');
  expect((await modell(page)).masse).toHaveLength(0);
  expect((await modell(page)).achsen).toHaveLength(2);
});
