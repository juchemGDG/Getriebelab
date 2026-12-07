// Schneckengetriebe: Schnecke setzen, Schneckenrad einrasten, antreiben, Selbsthemmung
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Schnecke bringt ihre Achse mit, Rad rastet ein, Kurbel an der Schnecke dreht das Rad langsam', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Schnecke', 0, 0);
  let m = await modell(page);
  expect(m.achsen[0]).toMatchObject({ id: 'A1', lage: 'h', laenge: 60 });
  expect(m.teile[0]).toMatchObject({ id: 'SN1', typ: 'schnecke', achse: 'A1', pos: 0, modul: 1, gaenge: 1 });

  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 25);
  // Rad am Rand fassen und neben die Schnecke ziehen: rastet bei 15 mm Abstand ein
  await ziehe(page, { x: 6, y: 25 }, { x: 6.5, y: 15.6 });
  m = await modell(page);
  expect(m.achsen[1]).toMatchObject({ x: 0, y: 15 });
  await expect(page.locator('.eingriff-greift')).toHaveCount(1);
  await expect(page.locator('#status')).toHaveText('SN1 und Z1 greifen ineinander.');

  await zieheAusPalette(page, 'Handkurbel', -25, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 0, 15);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('1,5 U/min ↺');   // 30 U/min : 20 Zähne
  await page.click('#btn-start');

  // Antrieb und Abtrieb tauschen: Kurbel aufs Schneckenrad → Selbsthemmung
  await page.click('#btn-reset');
  // Griff (Arm zeigt nach oben, Griff nach außen) so ziehen, dass die Kurbel auf A2 landet
  await ziehe(page, { x: -33, y: -30 }, { x: -8, y: -15 });
  expect((await modell(page)).teile.find(t => t.id === 'K1')).toMatchObject({ achse: 'A2' });
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('Selbsthemmung');
  await expect(messwert(page, 'DM1')).toHaveText('0 U/min');
  expect(fehler).toEqual([]);
});

test('Schnecke: Modul und Gänge einstellen; Rad mit anderem Modul passt nicht', async ({ page }) => {
  await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0, true, 'h', 80);
    M.neuesTeil(m, 'schnecke', a.id, { pos: 0, modul: 1, gaenge: 1, ebene: 1 });
    const b = M.neueAchse(m, 0, 15);
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 20, ebene: 1 });
  }));
  await page.evaluate(() => { GL.editor.auswahl = new Set(['SN1']); GL.editor.aktualisiere(); });
  await expect(page.locator('#eigenschaften')).toContainText('Teilkreis d10 mm');
  await expect(page.locator('#eigenschaften')).toContainText('Z1 greift');
  await page.selectOption('#eigenschaften select[data-feld="Gänge"]', '2');
  await page.selectOption('#eigenschaften select[data-feld="Modul"]', '2');
  await expect(page.locator('.eingriff-modul')).toHaveCount(1);
  expect((await modell(page)).teile[0]).toMatchObject({ modul: 2, gaenge: 2 });
});
