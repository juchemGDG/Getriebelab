// Antrieb und Abtrieb tauschen (G1 Aufgabe 2a): Zubehör auf eine andere Achse umsetzen
const { test, expect } = require('@playwright/test');
const { oeffne, modell, ziehe } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

async function getriebe(page) {
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
    M.neuesTeil(m, 'drehzahlmesser', a.id, { ebene: 0 });
  }));
}

test('Kurbel am Griff auf das große Rad ziehen: Räder bleiben, kleines Rad dreht doppelt so schnell', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await getriebe(page);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('30 U/min ↻');
  await page.click('#btn-start');
  await page.click('#btn-reset');

  await ziehe(page, { x: 0, y: -30 }, { x: 30, y: -30 });   // Griff der Kurbel
  const m = await modell(page);
  expect(m.teile.find(t => t.id === 'K1').achse).toBe('A2');
  expect(m.achsen.map(a => [a.x, a.y])).toEqual([[0, 0], [30, 0]]);
  await expect(page.locator('#status')).toHaveText('Handkurbel K1 sitzt jetzt auf Achse A2.');

  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('60 U/min ↺');
  expect(fehler).toEqual([]);
});

test('Umsetzen ins Leere oder auf eine Achse mit gleichem Zubehör wird abgelehnt; rückgängig geht', async ({ page }) => {
  await oeffne(page);
  await getriebe(page);
  await ziehe(page, { x: 0, y: -30 }, { x: -80, y: -30 });
  await expect(page.locator('#status')).toContainText('bitte auf eine Achse');
  expect((await modell(page)).teile.find(t => t.id === 'K1').achse).toBe('A1');

  await ziehe(page, { x: 0, y: -30 }, { x: 30, y: -30 });
  await page.keyboard.press('Control+z');
  expect((await modell(page)).teile.find(t => t.id === 'K1').achse).toBe('A1');
});
