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

module.exports = { oeffne };
