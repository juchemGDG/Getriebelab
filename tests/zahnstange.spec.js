// Zahnstangengetriebe: Führung, Ritzel einrasten, Weg messen, Kraftmesser, Hand schiebt
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Zahnstange mit Führung, Ritzel rastet ein, Kurbel schiebt die Stange, Weg wird gemessen', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Zahnstange', 0, 0);
  let m = await modell(page);
  expect(m.achsen[0]).toMatchObject({ id: 'A1', lage: 'h', laenge: 160, schub: true });
  expect(m.teile[0]).toMatchObject({ id: 'ZS1', achse: 'A1', modul: 1, laenge: 100, seite: -1, ende: 'frei' });
  await expect(messwert(page, 'ZS1')).toHaveText('0 mm');

  await zieheAusPalette(page, 'Stirnrad Modul 1', 5, -16);
  await ziehe(page, { x: 11, y: -16 }, { x: 11, y: -10.6 });   // am Rand fassen, an die Zähne heranziehen
  m = await modell(page);
  expect(m.achsen[1]).toMatchObject({ x: 5, y: -10 });
  await expect(page.locator('.eingriff-greift')).toHaveCount(1);

  await zieheAusPalette(page, 'Handkurbel', 5, -10);
  await page.selectOption('#zeitlupe', '0.25');
  await page.click('#btn-start');
  await expect(messwert(page, 'ZS1')).not.toHaveText('0 mm');
  await expect(messwert(page, 'ZS1')).toContainText('←');   // Ritzel oben im Uhrzeigersinn → Stange nach links
  await page.click('#btn-start');
  await page.click('#btn-reset');
  await expect(messwert(page, 'ZS1')).toHaveText('0 mm');
  expect(fehler).toEqual([]);
});

function aufbau(page, ende) {
  return page.evaluate(ende => GL.editor.aendere(m => {
    const M = GL.modell;
    const f = M.neueAchse(m, 0, 0, false, 'h', 160);
    f.schub = true;
    M.neuesTeil(m, 'zahnstange', f.id, { modul: 1, laenge: 100, ebene: 1, pos: 0, seite: -1, ende, richtung: 1, v: 20, kraft: 10, bereich: 10, masse: 100 });
    const a = M.neueAchse(m, 0, -10);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'drehzahlmesser', a.id, { ebene: 0 });
    if (ende === 'kraftmesser') M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 5, kraft: 2 });
  }), ende);
}

test('Kraftmesser am Ende der Zahnstange misst die Schubkraft', async ({ page }) => {
  await oeffne(page);
  await aufbau(page, 'kraftmesser');
  await page.click('#btn-start');
  await expect(messwert(page, 'ZS1')).toHaveText('10 N');   // 0,1 Nm / 1 cm – im Stillstand ohne Wirkungsgrad
  await expect(page.locator('#status')).toContainText('Kraftmesser ZS1 hält');
});

test('Hand schiebt die Zahnstange: Ritzel dreht sich; am Ende hält die Simulation an', async ({ page }) => {
  await oeffne(page);
  await aufbau(page, 'hand');
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('19,1 U/min ↺');   // 20 mm/s : (π · 20 mm) · 60
  await page.selectOption('#zeitlupe', '1');
  await expect(page.locator('#status')).toContainText('am Ende angekommen', { timeout: 6000 });
});
