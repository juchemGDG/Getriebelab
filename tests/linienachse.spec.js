// Achsen in der Bildebene: setzen, Zubehör daraufziehen und verschieben, Lage umstellen
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Linienachse aus der Palette, Kurbel und Drehzahlmesser darauf, Start', async ({ page }) => {
  const { fehler, browserDialoge } = await oeffne(page);
  await zieheAusPalette(page, 'Achse in der Bildebene', 0, 0);
  let m = await modell(page);
  expect(m.achsen).toEqual([{ id: 'A1', x: 0, y: 0, eigenstaendig: true, lage: 'h', laenge: 80 }]);
  await expect(page.locator('#eigenschaften')).toContainText('in der Bildebene');

  await zieheAusPalette(page, 'Handkurbel', -35, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 20, 1);
  m = await modell(page);
  expect(m.teile.map(t => [t.id, t.achse, t.pos])).toEqual([['K1', 'A1', -35], ['DM1', 'A1', 20]]);

  await page.click('#btn-start');
  // Kurbel am linken Ende im Uhrzeigersinn → vom rechten Ende aus gesehen gegen den Uhrzeigersinn
  await expect(messwert(page, 'DM1')).toHaveText('30 U/min ↺');
  await page.click('#btn-start');

  // Drehzahlmesser ans linke Ende schieben: jetzt sieht er dieselbe Richtung wie die Kurbel
  await ziehe(page, { x: 20, y: 0 }, { x: -25, y: 0 });
  expect((await modell(page)).teile.find(t => t.id === 'DM1').pos).toBe(-25);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('30 U/min ↻');
  expect(fehler).toEqual([]);
  expect(browserDialoge).toEqual([]);
});

test('Kraftmesser passt nicht auf eine Linienachse, Seiltrommel nur auf eine waagrechte', async ({ page }) => {
  await oeffne(page);
  await zieheAusPalette(page, 'Achse in der Bildebene', 0, 0);
  await zieheAusPalette(page, 'Kraftmesser', 10, 0);
  await expect(page.locator('#status')).toContainText('passt nicht auf Achse A1');
  await zieheAusPalette(page, 'Seiltrommel', 10, 0);
  expect((await modell(page)).teile.map(t => t.typ)).toEqual(['seiltrommel']);

  // mit Seiltrommel lässt sich die Achse nicht senkrecht stellen
  await page.evaluate(() => { GL.editor.auswahl = new Set(['A1']); GL.editor.aktualisiere(); });
  await page.selectOption('#eigenschaften select[data-feld="Richtung"]', 'v');
  await expect(page.locator('#status')).toContainText('passt nicht auf eine senkrechte Achse');
  expect((await modell(page)).achsen[0].lage).toBe('h');
});

test('Linienachse senkrecht stellen und Länge ändern; Rad stößt nicht an', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0, true, 'h', 80);
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, pos: -30, n: 30, richtung: 1, hebel: 3, kraft: 10 });
    const b = M.neueAchse(m, 0, 30);
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
  }));
  await page.evaluate(() => { GL.editor.auswahl = new Set(['A1']); GL.editor.aktualisiere(); });
  await page.selectOption('#eigenschaften select[data-feld="Richtung"]', 'v');
  await page.fill('#eigenschaften input[data-feld="Länge"]', '40');
  await page.press('#eigenschaften input[data-feld="Länge"]', 'Enter');
  const m = await modell(page);
  expect(m.achsen[0]).toMatchObject({ lage: 'v', laenge: 40 });
  expect(m.teile[0].pos).toBe(-20);   // auf die kürzere Achse gerückt
  await expect(page.locator('.eingriff-achse')).toHaveCount(0);
  expect(fehler).toEqual([]);
});
