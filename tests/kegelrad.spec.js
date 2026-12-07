// Kegelradgetriebe: Rad von vorne und von der Seite, Einrasten, zwei gegenläufige Abtriebe
const { test, expect } = require('@playwright/test');
const { oeffne, modell, zieheAusPalette, ziehe } = require('./helpers');

const messwert = (page, id) => page.locator('#messwerte .eig-zeile', { hasText: id }).locator('.eig-wert');

test('Kegelrad auf Achse und auf Linienachse; Linienachse rastet ein; Drehzahl im Zähnezahlverhältnis', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zieheAusPalette(page, 'Kegelrad', 0, 0);           // neue Achse A1, von vorne
  await page.selectOption('#eigenschaften select[data-feld="Zähnezahl"]', '40');
  await zieheAusPalette(page, 'Achse in der Bildebene', 60, 10);   // A2 waagrecht, x 20…100
  await zieheAusPalette(page, 'Kegelrad', 30, 10);          // auf A2 bei pos −30, Zähne zeigen zu K1 (links)
  let m = await modell(page);
  expect(m.teile.find(t => t.id === 'KR2')).toMatchObject({ achse: 'A2', pos: -30, seite: -1 });

  // Linienachse am Stab fassen und heranziehen: rastet so ein, dass KR2 bei x = 20 auf der Mittellinie sitzt
  await ziehe(page, { x: 80, y: 10 }, { x: 70.6, y: 0.8 });
  m = await modell(page);
  expect(m.achsen.find(a => a.id === 'A2')).toMatchObject({ x: 50, y: 0 });
  await expect(page.locator('.eingriff-greift')).toHaveCount(1);

  await zieheAusPalette(page, 'Handkurbel', 0, 0);
  await zieheAusPalette(page, 'Drehzahlmesser', 85, 0);
  await page.click('#btn-start');
  await expect(messwert(page, 'DM1')).toHaveText(/^60 U\/min/);   // 30 · 40 / 20
  expect(fehler).toEqual([]);
});

test('Drei Kegelräder, zwei Abtriebe: gleich schnell, gegenläufig', async ({ page }) => {
  await oeffne(page);
  await page.evaluate(() => GL.editor.aendere(m => {
    const M = GL.modell;
    const a = M.neueAchse(m, 0, 0);
    M.neuesTeil(m, 'kegelrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'kurbel', a.id, { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 });
    const r = M.neueAchse(m, 40, 0, true, 'h', 60), l = M.neueAchse(m, -40, 0, true, 'h', 60);
    M.neuesTeil(m, 'kegelrad', r.id, { modul: 1, z: 20, ebene: 1, pos: -30, seite: -1 });
    M.neuesTeil(m, 'kegelrad', l.id, { modul: 1, z: 20, ebene: 1, pos: 30, seite: 1 });
    M.neuesTeil(m, 'drehzahlmesser', r.id, { ebene: 0, pos: 25 });
    M.neuesTeil(m, 'drehzahlmesser', l.id, { ebene: 0, pos: 25 });
  }));
  await expect(page.locator('.eingriff-greift')).toHaveCount(2);
  await page.click('#btn-start');
  // beide Geräte sitzen am rechten Ende ihrer Achse, schauen also aus derselben Richtung
  await expect(messwert(page, 'DM1')).toHaveText('30 U/min ↻');
  await expect(messwert(page, 'DM2')).toHaveText('30 U/min ↺');
});
