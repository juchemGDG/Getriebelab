// Handkurbel und Simulation
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

async function getriebe(page) {
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
  }));
}

test('Start ohne Antrieb meldet das', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('Kein Antrieb');
  await expect(page.locator('#btn-start')).toHaveText('▶ Start');
});

test('Kurbel treibt: Abtrieb dreht halb so weit und gegensinnig', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  expect((await modell(page)).teile[2]).toMatchObject({ id: 'K1', typ: 'kurbel', achse: 'A1', n: 30, richtung: 1 });
  await page.click('#btn-start');
  await expect(page.locator('#btn-start')).toHaveText('⏸ Pause');
  await page.waitForTimeout(700);
  await page.click('#btn-start');
  const w = await page.evaluate(() => Object.fromEntries(GL.editor.drehwinkel));
  expect(w.A1).toBeGreaterThan(0.5);
  expect(w.A2 / w.A1).toBeCloseTo(-0.5, 6);
  // ⟲ setzt die Drehwinkel zurück
  await page.click('#btn-reset');
  expect(await page.evaluate(() => GL.editor.drehwinkel.size)).toBe(0);
  expect(fehler).toEqual([]);
});

test('Zeitlupe verlangsamt; Leertaste startet und hält an', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  await page.selectOption('#zeitlupe', '0.1');
  await page.keyboard.press(' ');
  await page.waitForTimeout(1000);
  await page.keyboard.press(' ');
  const w = await page.evaluate(() => GL.editor.drehwinkel.get('A1'));
  // 30 U/min = π rad/s; 1 s bei ⅒× → etwa 0,31 rad
  expect(w).toBeGreaterThan(0.15);
  expect(w).toBeLessThan(0.5);
});

test('Feststeller im Kraftfluss: nichts dreht sich, Statuszeile erklärt es', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  await zieheAusPalette(page, 'Feststeller', 30, 0);
  await page.click('#btn-start');
  await page.waitForTimeout(300);
  await expect(page.locator('#status')).toContainText('blockiert: Feststeller F1');
  await page.click('#btn-start');
  expect(await page.evaluate(() => GL.editor.drehwinkel.size)).toBe(0);
});

test('Großes Rad dreht als Ganzes mit (Löcher wandern), nicht nur die Zähne', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 45, 0);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 30, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 60, ebene: 1 });
  }));
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  // gezeichnete Lage von Z2 = Phase + Drehwinkel der Achse
  const lage = () => page.evaluate(() => (GL.editor.phasen.get('Z2') || 0) + (GL.editor.drehwinkel.get('A2') || 0));
  const vorher = await lage();
  await page.click('#btn-start');
  await page.waitForTimeout(800);
  await page.click('#btn-start');
  const w = await page.evaluate(() => GL.editor.drehwinkel.get('A2'));
  expect(w).toBeLessThan(-0.5);
  expect((await lage()) - vorher).toBeCloseTo(w, 1);
  expect(fehler).toEqual([]);
});
