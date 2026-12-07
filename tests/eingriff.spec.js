// Eingriffsprüfung und Einrasten (LernBaustein Getriebe 1, Aufgaben 4–6)
const { test, expect } = require('@playwright/test');
const { oeffne, modell, ziehe } = require('./helpers');

// Zwei Räder per Code aufbauen (z1, z2 auf Ebene 1), dann wie gewohnt ziehen
async function zweiRaeder(page, r1, r2) {
  await page.evaluate(([r1, r2]) => {
    const ed = GL.editor;
    ed.aendere(m => {
      for (const r of [r1, r2]) {
        const a = GL.modell.neueAchse(m, r.x, r.y, false);
        GL.modell.neuesTeil(m, 'stirnrad', a.id, { modul: r.m, z: r.z, ebene: r.ebene || 1 });
      }
    });
  }, [r1, r2]);
}

test('Rad rastet beim Ziehen im richtigen Abstand ein: 20 + 40 Zähne, Modul 1 → 30 mm', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await zweiRaeder(page, { x: 0, y: 0, m: 1, z: 20 }, { x: 60, y: 0, m: 1, z: 40 });
  // am Zahnkranz von Z2 anfassen (15 mm rechts der Achse), damit das Rad markiert wird
  await ziehe(page, { x: 75, y: 0 }, { x: 46, y: 0.5 });
  const a2 = (await modell(page)).achsen[1];
  expect(Math.hypot(a2.x, a2.y)).toBeCloseTo(30, 6);
  await expect(page.locator('#status')).toHaveText('Z1 und Z2 greifen ineinander.');
  await expect(page.locator('#oben .eingriff-greift')).toHaveCount(1);
  await expect(page.locator('#eigenschaften')).toContainText('Z1 greift');
  expect(fehler).toEqual([]);
});

test('Mit Alt rastet nichts ein; zu nah klemmt', async ({ page }) => {
  await oeffne(page);
  await zweiRaeder(page, { x: 0, y: 0, m: 1, z: 20 }, { x: 60, y: 0, m: 1, z: 40 });
  await page.keyboard.down('Alt');
  await ziehe(page, { x: 60, y: 0 }, { x: 28, y: 0 });
  await page.keyboard.up('Alt');
  expect((await modell(page)).achsen[1].x).toBe(28);
  await expect(page.locator('#status')).toContainText('klemmen');
  await expect(page.locator('#oben .eingriff-zu-eng')).toHaveCount(1);
});

test('Zu weit auseinander: greift kaum', async ({ page }) => {
  await oeffne(page);
  await zweiRaeder(page, { x: 0, y: 0, m: 1, z: 20 }, { x: 31, y: 0, m: 1, z: 40 });
  await expect(page.locator('#oben .eingriff-zu-weit')).toHaveCount(1);
});

test('Verschiedene Moduln rasten nicht ein und passen nicht zusammen', async ({ page }) => {
  await oeffne(page);
  // gleiche Teilkreise (30 mm): Modul 2 mit 15 Zähnen, Modul 1 mit 30 Zähnen
  await zweiRaeder(page, { x: 0, y: 0, m: 2, z: 15 }, { x: 60, y: 0, m: 1, z: 30 });
  await ziehe(page, { x: 60, y: 0 }, { x: 30.5, y: 0 });
  expect((await modell(page)).achsen[1].x).toBe(30.5);
  await expect(page.locator('#status')).toContainText('passen nicht zusammen');
});

test('Räder in verschiedenen Ebenen greifen nicht ineinander', async ({ page }) => {
  await oeffne(page);
  await zweiRaeder(page, { x: 0, y: 0, m: 1, z: 20 }, { x: 30, y: 0, m: 1, z: 40, ebene: 2 });
  await expect(page.locator('#oben .eingriff')).toHaveCount(0);
});

test('Rad, das über eine fremde Welle ragt, wird gemeldet', async ({ page }) => {
  await oeffne(page);
  await zweiRaeder(page, { x: 0, y: 0, m: 1, z: 60 }, { x: 20, y: 0, m: 1, z: 10, ebene: 2 });
  await expect(page.locator('#oben .eingriff-achse')).toHaveCount(1);
  await expect(page.locator('#status')).toContainText('stößt an die Welle');
});

test('Zähne stehen nach dem Einrasten Zahn in Lücke', async ({ page }) => {
  await oeffne(page);
  await zweiRaeder(page, { x: 0, y: 0, m: 1, z: 20 }, { x: 0, y: 30, m: 1, z: 40 });
  const u = await page.evaluate(() => {
    const p = GL.editor.phasen, tau1 = 2 * Math.PI / 20, tau2 = 2 * Math.PI / 40;
    const lage = (w, phi, tau) => ((((w - phi) / tau) % 1) + 1) % 1;
    return (lage(Math.PI / 2, p.get('Z1'), tau1) + lage(-Math.PI / 2, p.get('Z2'), tau2)) % 1;
  });
  expect(u).toBeCloseTo(0.5, 6);
});
