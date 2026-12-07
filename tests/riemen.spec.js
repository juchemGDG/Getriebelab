// Riemengetriebe: Scheiben setzen, Riemen mit dem Werkzeug verbinden, kreuzen, Schlupf
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, bildschirm } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');
async function klicke(page, x, y) { const p = await bildschirm(page, x, y); await page.mouse.click(p.x, p.y); }

test('Zwei Scheiben, Riemen per Werkzeug, Drehzahl halbiert; gekreuzt dreht anders herum (G2 Aufgabe 3)', async ({ page }) => {
  const { fehler, browserDialoge } = await oeffne(page);
  await zieheAusPalette(page, 'Riemenscheibe', 0, 0);
  await zieheAusPalette(page, 'Riemenscheibe', 60, 0);
  await page.selectOption('#eigenschaften select[data-feld="Durchmesser"]', '40');
  await page.click('#palette [data-werkzeug="riemen"]');
  await expect(page.locator('#palette [data-werkzeug="riemen"]')).toHaveClass(/aktiv/);
  await klicke(page, 0, 7);
  await klicke(page, 60, 15);
  const m = await modell(page);
  expect(m.zugmittel).toEqual([{ id: 'RM1', typ: 'riemen', von: 'R1', bis: 'R2', gekreuzt: false, spannung: 'mittel' }]);
  await expect(page.locator('#status')).toHaveText('Riemen RM1 verbindet R1 und R2.');
  await expect(page.locator('.zugmittel-ok')).toHaveCount(1);

  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 60, 0);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('15 U/min ↻');
  await page.click('#btn-start');

  await page.evaluate(() => { GL.editor.auswahl = new Set(['RM1']); GL.editor.aktualisiere(); });
  await page.selectOption('#eigenschaften select[data-feld="Art"]', 'true');
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText('15 U/min ↺');
  expect(fehler).toEqual([]);
  expect(browserDialoge).toEqual([]);
});

test('Riemen zwischen verschiedenen Ebenen läuft nicht; Riemen rutscht bei zu großer Last durch', async ({ page }) => {
  await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 60, 0);
    const r1 = M.neuesTeil(m, 'riemenscheibe', a.id, { d: 20, ebene: 1 });
    const r2 = M.neuesTeil(m, 'riemenscheibe', b.id, { d: 40, ebene: 2 });
    M.neuesZugmittel(m, 'riemen', r1.id, r2.id, { gekreuzt: false, spannung: 'locker' });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: -1, hebel: 3, kraft: 10 });
    M.neuesTeil(m, 'seiltrommel', b.id, { ebene: 0, radius: 10, masse: 1000 });
    M.neuesTeil(m, 'drehzahlmesser', a.id, { ebene: 0 });
  }));
  await expect(page.locator('.zugmittel-ebene')).toHaveCount(1);
  await expect(page.locator('#status')).toContainText('verschiedenen Ebenen');
  await page.evaluate(() => GL.editor.aendere(m => { m.teile[1].ebene = 1; }));
  await expect(page.locator('.zugmittel-ok')).toHaveCount(1);
  await page.click('#btn-start');
  await expect(page.locator('#status')).toContainText('Der Riemen RM1 rutscht durch (Schlupf).');
  await expect(messwert(page, 'DM1')).toHaveText('30 U/min ↺');
});
