// Kraftmesser an der Hebelstange und Gewicht an der Seiltrommel (G2 Aufgaben 1, 4–6, 10)
const { test, expect } = require('@playwright/test');
const { oeffne, zieheAusPalette } = require('./helpers');

async function getriebe(page, kraft = 10) {
  await page.evaluate(kraft => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft });
  }), kraft);
}
const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Kraftmesser am Abtrieb: hält fest und zeigt 6 N (im Stillstand ohne Wirkungsgrad)', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Kraftmesser', 30, 0);
  await expect(messwert(page, 'KM1')).toHaveText('0 N');
  await page.click('#btn-start');
  await expect(messwert(page, 'KM1')).toHaveText('6 N');
  await expect(page.locator('#status')).toHaveText('Kraftmesser KM1 hält das Getriebe fest.');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => GL.editor.drehwinkel.size)).toBe(0);   // nichts dreht sich
  expect(fehler).toEqual([]);
});

test('Längere Hebelstange halbiert die Kraft; Messbereich zeigt Überlast', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Kraftmesser', 30, 0);
  await page.fill('#eigenschaften input[data-feld="Hebelstange"]', '20');
  await page.keyboard.press('Enter');
  await page.click('#btn-start');
  await expect(messwert(page, 'KM1')).toHaveText('3 N');
  await page.click('#btn-start');
  await page.selectOption('#eigenschaften select[data-feld="Messbereich"]', '2');
  await page.click('#btn-start');
  await expect(messwert(page, 'KM1')).toHaveText('> 2 N');
});

test('Gewicht wird gehoben; zu schwache Kurbel bleibt stehen', async ({ page }) => {
  await oeffne(page);
  await getriebe(page, 0.5);
  await zieheAusPalette(page, 'Seiltrommel', 30, 0);
  await page.fill('#eigenschaften input[data-feld="Masse"]', '500');
  await page.keyboard.press('Enter');
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('reicht nicht');
  await page.click('#btn-start');
  // stärkere Hand
  await page.evaluate(() => { GL.editor.modell.teile.find(t => t.typ === 'kurbel').kraft = 10; });
  await page.click('#btn-start');
  await page.waitForTimeout(500);
  await page.click('#btn-start');
  const w = await page.evaluate(() => GL.editor.drehwinkel.get('A2'));
  expect(w).toBeLessThan(0);   // gegen den Uhrzeigersinn = Gewicht geht hoch
});

test('Gewicht kommt oben an: Simulation hält an', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await zieheAusPalette(page, 'Seiltrommel', 0, 0);   // auf der Kurbelachse, Uhrzeigersinn senkt
  await page.evaluate(() => { GL.editor.modell.teile.find(t => t.typ === 'kurbel').richtung = -1;
    GL.editor.modell.teile.find(t => t.typ === 'kurbel').n = 120; });
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('oben an der Trommel angekommen', { timeout: 8000 });
  await expect(page.locator('#btn-start')).toHaveText('▶ Start');
});

test('Ohne Antrieb hält der Kraftmesser das Gewicht', async ({ page }) => {
  await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const a = GL.modell.neueAchse(m, 0, 0, true);
    GL.modell.neuesTeil(m, 'seiltrommel', a.id, { ebene: 0, radius: 10, masse: 100 });
    GL.modell.neuesTeil(m, 'kraftmesser', a.id, { ebene: 0, hebel: 1, bereich: 2 });
  }));
  await page.click('#btn-start');
  await expect(messwert(page, 'KM1')).toHaveText('0,98 N');
});
