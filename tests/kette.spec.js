// Kettengetriebe und Reibradgetriebe (LernBaustein Getriebe 1, Aufgabe 1)
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe, bildschirm } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');
async function klicke(page, x, y) { const p = await bildschirm(page, x, y); await page.mouse.click(p.x, p.y); }

test('Kette zwischen zwei Kettenrädern: gleichsinnig, Drehzahl im Verhältnis der Zähnezahlen', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Kettenrad', 0, 0);
  await page.selectOption('#eigenschaften select[data-feld="Zähnezahl"]', '15');
  await zieheAusPalette(page, 'Kettenrad', 70, 0);
  await page.selectOption('#eigenschaften select[data-feld="Zähnezahl"]', '30');
  await page.click('#palette [data-werkzeug="kette"]');
  await klicke(page, 0, 6);
  await klicke(page, 70, 10);
  expect((await modell(page)).zugmittel).toEqual([{ id: 'KT1', typ: 'kette', von: 'KE1', bis: 'KE2', gekreuzt: false }]);
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 70, 0);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('15 U/min ↻');
  expect(fehler).toEqual([]);
});

test('Reibräder rasten auf Berührung ein und drehen gegensinnig', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Reibrad', 0, 0);
  await zieheAusPalette(page, 'Reibrad', 0, 40);
  await page.selectOption('#eigenschaften select[data-feld="Durchmesser"]', '40');
  await ziehe(page, { x: 15, y: 40 }, { x: 15, y: 30.6 });   // am Reifen fassen, heranziehen
  expect((await modell(page)).achsen[1]).toMatchObject({ x: 0, y: 30 });
  await expect(page.locator('#status')).toHaveText('RR1 und RR2 berühren sich.');
  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 0, 30);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('15 U/min ↺');
  expect(fehler).toEqual([]);
});
