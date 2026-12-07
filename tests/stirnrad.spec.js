// Stirnräder: setzen, aufstecken, Eigenschaften
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, bildschirm } = require('./helpers');

test('Stirnrad Modul 1 bekommt eine eigene Achse und zeigt seine Maße', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  const m = await modell(page);
  expect(m.achsen).toHaveLength(1);
  expect(m.teile[0]).toMatchObject({ id: 'Z1', typ: 'stirnrad', achse: 'A1', modul: 1, z: 20, ebene: 1 });
  await expect(page.locator('#eigenschaften .eig-titel')).toHaveText('Stirnrad Z1');
  await expect(page.locator('#eigenschaften')).toContainText('Teilkreis d20 mm');
  await expect(page.locator('#eigenschaften')).toContainText('Radius r10 mm');
  await expect(page.locator('#szene path')).toHaveCount(1);
  expect(fehler).toEqual([]);
});

test('Zähnezahl und Modul ändern', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 2', 0, 0);
  await page.selectOption('#eigenschaften select[data-feld="Zähnezahl"]', '30');
  await expect(page.locator('#eigenschaften')).toContainText('Teilkreis d60 mm');
  await page.selectOption('#eigenschaften select[data-feld="Modul"]', '1');
  await expect(page.locator('#eigenschaften')).toContainText('Teilkreis d30 mm');
  expect((await modell(page)).teile[0]).toMatchObject({ modul: 1, z: 30 });
});

test('Zweites Rad auf derselben Achse landet in Ebene 2; vierte Ebene gibt es nicht', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await zieheAusPalette(page, 'Stirnrad Modul 2', 1, 1);
  let m = await modell(page);
  expect(m.achsen).toHaveLength(1);
  expect(m.teile.map(t => [t.id, t.ebene])).toEqual([['Z1', 1], ['Z2', 2]]);
  await expect(page.locator('#status')).toHaveText('Stirnrad Z2 auf Achse A1 gesteckt (Ebene 2).');
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  m = await modell(page);
  expect(m.teile).toHaveLength(3);
  await expect(page.locator('#status')).toContainText('kein Platz mehr');
});

test('Ebene wechseln nur, wenn sie frei ist', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);   // Z2, Ebene 2, markiert
  await page.selectOption('#eigenschaften select[data-feld="Ebene"]', '1');
  await expect(page.locator('#status')).toContainText('schon von Z1 belegt');
  await page.selectOption('#eigenschaften select[data-feld="Ebene"]', '3');
  expect((await modell(page)).teile[1].ebene).toBe(3);
});

test('Rad löschen nimmt seine Träger-Achse mit; Ziehen am Rad bewegt die Achse', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  // am Zahnkranz anfassen (nicht an der Achse)
  const a = await bildschirm(page, 8, 0), b = await bildschirm(page, 28, 10);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 }); await page.mouse.up();
  expect((await modell(page)).achsen[0]).toMatchObject({ x: 20, y: 10 });
  await expect(page.locator('#eigenschaften .eig-titel')).toHaveText('Stirnrad Z1');
  await page.keyboard.press('Delete');
  const m = await modell(page);
  expect(m.teile).toHaveLength(0);
  expect(m.achsen).toHaveLength(0);
});
