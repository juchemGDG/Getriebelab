// Gemeinsame Hilfsfunktionen für die Browsertests.
const { expect } = require('@playwright/test');

// App öffnen; Browser-Dialoge und Skriptfehler mitzählen (beides sollte leer bleiben)
async function oeffne(page) {
  const browserDialoge = [];
  page.on('dialog', d => { browserDialoge.push(d.type()); d.dismiss(); });
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message));
  await page.goto('/index.html');
  await expect(page.locator('#status')).toHaveText('Bereit');
  return { browserDialoge, fehler };
}

// Weltpunkt (mm) → Bildschirmpunkt (px)
const bildschirm = (page, x, y) => page.evaluate(([x, y]) => {
  const f = GL.flaeche, r = f.svg.getBoundingClientRect();
  return { x: r.left + (x - f.x0) * f.s(), y: r.top + (y - f.y0) * f.s() };
}, [x, y]);

// Modell (Kopie) aus dem Editor lesen
const modell = page => page.evaluate(() => JSON.parse(JSON.stringify(GL.editor.modell)));

// Palettenkarte auf einen Weltpunkt ziehen
async function zieheAusPalette(page, name, x, y) {
  // genauer Name (sonst passt z.B. „Schnecke“ auch auf einen Hinweistext)
  const karte = page.locator('#palette .palette-card')
    .filter({ has: page.locator('.palette-name', { hasText: new RegExp('^' + name + '$') }) }).first();
  await karte.scrollIntoViewIfNeeded();   // die Palette ist länger als der Bildschirm
  const k = await karte.boundingBox();
  const ziel = await bildschirm(page, x, y);
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
  await page.mouse.down();
  await page.mouse.move(ziel.x, ziel.y, { steps: 8 });
  await page.mouse.up();
}

// Etwas auf der Fläche von Weltpunkt a nach b ziehen
async function ziehe(page, von, nach) {
  const a = await bildschirm(page, von.x, von.y), b = await bildschirm(page, nach.x, nach.y);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
}

module.exports = { oeffne, bildschirm, modell, zieheAusPalette, ziehe };
