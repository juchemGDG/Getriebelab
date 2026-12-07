// Planetengetriebe: Hohlrad, Sonne und Steg gleichachsig, Planetenrad läuft mit dem Steg um
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Planetengetriebe aus der Palette: Hohlrad fest, Sonne angetrieben, Steg gemessen', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Hohlrad', 0, 0);              // H1 auf A1, 60 Zähne (r = 30 mm)
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);     // Sonne Z1, eigene Achse A2 in der Mitte
  await zieheAusPalette(page, 'Steg', 0, 0);                 // ST1 auf A3 in der Mitte
  await zieheAusPalette(page, 'Stirnrad Modul 1', 20, 0);    // Planetenrad Z2 auf dem Steg
  let m = await modell(page);
  expect(m.achsen.map(a => [a.x, a.y])).toEqual([[0, 0], [0, 0], [0, 0], [20, 0]]);
  expect(m.achsen[3].steg).toBe('ST1');
  await expect(page.locator('.eingriff-greift')).toHaveCount(2);   // Sonne–Planet, Planet–Hohlrad

  // ganze Gruppe am Sonnenrad verschieben
  await ziehe(page, { x: -5, y: 5 }, { x: 25, y: 5 });
  m = await modell(page);
  expect(m.achsen.map(a => [a.x, a.y])).toEqual([[30, 0], [30, 0], [30, 0], [50, 0]]);

  await zieheAusPalette(page, 'Feststeller', 30, -31);       // auf den Kranz des Hohlrads
  await zieheAusPalette(page, 'Handkurbel', 30, 0);          // auf die Sonne
  await zieheAusPalette(page, 'Drehzahlmesser', 42, 0);      // auf den Arm des Stegs
  m = await modell(page);
  expect(m.teile.find(t => t.typ === 'feststeller').achse).toBe('A1');
  expect(m.teile.find(t => t.typ === 'kurbel').achse).toBe('A2');
  expect(m.teile.find(t => t.typ === 'drehzahlmesser').achse).toBe('A3');

  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('7,5 U/min ↻');   // 30 · 20 / (20 + 60)
  // die Planetenachse läuft sichtbar um
  await page.waitForTimeout(500);
  const pos = await page.evaluate(() => GL.editor.ort(GL.modell.finde(GL.editor.modell, 'A4')));
  expect(pos.y).toBeGreaterThan(0.5);
  await expect(page.locator('.eingriff-greift')).toHaveCount(2);
  expect(fehler).toEqual([]);
});

test('Planetenrad zu weit außen: klemmt im Hohlrad', async ({ page }) => {
  await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const h = M.neueAchse(m, 0, 0);
    M.neuesTeil(m, 'hohlrad', h.id, { modul: 1, z: 60, ebene: 1 });
    const p = M.neueAchse(m, 22, 0);
    M.neuesTeil(m, 'stirnrad', p.id, { modul: 1, z: 20, ebene: 1 });
  }));
  await expect(page.locator('.eingriff-zu-eng')).toHaveCount(1);
  await expect(page.locator('.eingriff-zu-eng title')).toHaveText(/zu weit außen/);
});
