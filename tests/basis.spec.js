// Grundgerüst: Seite lädt, Palette, Hilfe, eigene Dialoge
const { test, expect } = require('@playwright/test');
const { oeffne } = require('./helpers');

test('Seite lädt ohne Fehler und zeigt Palette und Werte-Leiste', async ({ page }) => {
  const { fehler } = await oeffne(page);
  await expect(page).toHaveTitle('GetriebeLab');
  await expect(page.locator('#palette .palette-gruppe').first()).toHaveText('GESTELL');
  await expect(page.locator('#palette .palette-card', { hasText: 'Stirnrad Modul 1' })).toBeVisible();
  await expect(page.locator('#panel')).toBeVisible();
  expect(fehler).toEqual([]);
});

test('Hilfe öffnet und schließt mit Esc', async ({ page }) => {
  await oeffne(page);
  await page.click('#btn-help-side');
  await expect(page.locator('#help-modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#help-modal')).toBeHidden();
});

test('Eingabe-Dialog: Enter liefert den Text, Esc liefert null', async ({ page }) => {
  await oeffne(page);
  let antwort = page.evaluate(() => frageEingabe('Zähnezahl?', '20'));
  await expect(page.locator('#prompt-input')).toHaveValue('20');
  await page.fill('#prompt-input', '40');
  await page.keyboard.press('Enter');
  expect(await antwort).toBe('40');

  antwort = page.evaluate(() => frageEingabe('Zähnezahl?', '20'));
  await page.keyboard.press('Escape');
  expect(await antwort).toBeNull();
});

test('Rückfrage: OK = true, Abbrechen = false', async ({ page }) => {
  await oeffne(page);
  let antwort = page.evaluate(() => frageBestaetigung('Alles löschen?', 'Löschen'));
  await expect(page.locator('#prompt-ok')).toHaveText('Löschen');
  await page.click('#prompt-ok');
  expect(await antwort).toBe(true);

  antwort = page.evaluate(() => frageBestaetigung('Alles löschen?'));
  await page.click('#prompt-cancel');
  expect(await antwort).toBe(false);
});

test('alert() öffnet keinen Browser-Dialog, sondern den eigenen', async ({ page }) => {
  const { browserDialoge } = await oeffne(page);
  await page.evaluate(() => alert('Test'));
  await expect(page.locator('#modal-body')).toHaveText('Test');
  await page.click('#modal-close');
  await expect(page.locator('#modal')).toBeHidden();
  expect(browserDialoge).toEqual([]);
});
