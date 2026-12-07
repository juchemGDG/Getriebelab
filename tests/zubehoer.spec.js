// Zubehör auf Achsen (Feststeller; später Kurbel, Motor, Messgeräte)
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

test('Feststeller nur auf Achse oder Rad, einmal je Achse', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Feststeller', 0, 0);
  await expect(page.locator('#status')).toContainText('auf eine Achse oder ein Rad ziehen');
  expect((await modell(page)).teile).toHaveLength(0);

  await zieheAusPalette(page, 'Stirnrad Modul 1', 0, 0);
  await zieheAusPalette(page, 'Feststeller', 6, 3);   // auf das Rad, neben die Achse
  let m = await modell(page);
  expect(m.teile[1]).toMatchObject({ typ: 'feststeller', achse: 'A1', ebene: 0 });
  expect(m.teile[1].id).toBe('F1');
  await expect(page.locator('#status')).toHaveText('Feststeller F1 auf Achse A1 gesetzt.');

  await zieheAusPalette(page, 'Feststeller', 0, 0);
  await expect(page.locator('#status')).toContainText('sitzt schon');
  m = await modell(page);
  expect(m.teile).toHaveLength(2);
  expect(fehler).toEqual([]);
});
