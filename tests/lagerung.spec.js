// Fest- und Loslager: Stellringe in der Seitenansicht setzen, Ergebnis und Markierung
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette } = require('./helpers');

test('Stellringe setzen: rutscht heraus → Fest-/Loslager → überbestimmt; Markierung auf der Fläche', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Achse', 0, 0);
  const ergebnis = page.locator('.lagerung-ergebnis');
  await expect(ergebnis).toContainText('Tippe auf die Plätze');
  await expect(page.locator('.lagerung-warnung')).toHaveCount(0);

  await page.locator('.ring-platz[data-platz="aussen1"]').click();
  await expect(ergebnis).toHaveText('Die Welle kann nach vorne herausrutschen.');
  await expect(page.locator('.lagerung-warnung')).toHaveCount(1);

  await page.locator('.ring-platz[data-platz="innen1"]').click();
  await expect(ergebnis).toContainText('Das Lager vorne hält sie fest');
  await expect(ergebnis).toHaveClass(/ok/);
  await expect(page.locator('.lagerung-warnung')).toHaveCount(0);
  expect((await modell(page)).achsen[0].lagerung).toEqual({ aussen1: true, innen1: true });

  await page.locator('.ring-platz[data-platz="aussen2"]').click();
  await expect(ergebnis).toContainText('überbestimmt');

  // alles wieder weg: keine Angabe mehr
  for (const p of ['aussen1', 'innen1', 'aussen2']) await page.locator(`.ring-platz[data-platz="${p}"]`).click();
  expect((await modell(page)).achsen[0].lagerung).toBeUndefined();
  expect(fehler).toEqual([]);
});
