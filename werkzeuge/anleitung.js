/* GetriebeLab – Anleitung erzeugen: Bildschirmfotos aus der App, dann ANLEITUNG.md → HTML (pandoc)
   → PDF (Chromium über Playwright).  Aufruf: npm run anleitung
   Ergebnis: docs/bilder/*.png und docs/GetriebeLab-Anleitung.pdf */
'use strict';

const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const WURZEL = path.join(__dirname, '..');
const BILDER = path.join(WURZEL, 'docs', 'bilder');
const PORT = 4331;
const URL = `http://127.0.0.1:${PORT}/index.html`;

const warte = ms => new Promise(r => setTimeout(r, ms));

/* Vorlage laden und ein paar Messgeräte dazusetzen */
async function vorlage(seite, id, extra) {
  await seite.evaluate(([id, extra]) => {
    const v = GL.vorlagen.VORLAGEN.find(x => x.id === id), m = v.baue();
    if (extra) new Function('m', 'M', extra)(m, GL.modell);
    GL.datei.uebernimm(GL.modell.alsDatei(m, v.titel), v.titel);
  }, [id, extra || '']);
  await warte(200);
}

async function fotos(browser) {
  fs.mkdirSync(BILDER, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1300, height: 800 }, deviceScaleFactor: 2, locale: 'de-DE' });
  const s = await ctx.newPage();
  await s.goto(URL);
  await s.waitForSelector('#palette .palette-card');

  // 1. Überblick: mehrstufiges Getriebe läuft, Drehzahlmesser an An- und Abtrieb (ohne Radius/Durchmesser, übersichtlicher)
  await s.evaluate(() => { GL.editor.anzeige.masse = false; });
  await vorlage(s, 'mehrstufig', "M.neuesTeil(m, 'drehzahlmesser', 'A1', { ebene: 0 }); M.neuesTeil(m, 'drehzahlmesser', 'A4', { ebene: 0 });");
  await s.click('#btn-start'); await warte(1200);
  await s.screenshot({ path: path.join(BILDER, 'ueberblick.png') });
  await s.click('#btn-start');

  // 2. Eingriff: zwei Räder, eines rastet ein (grüner Ring) – eines klemmt (roter Punkt)
  await s.evaluate(() => { GL.editor.anzeige.masse = true; });
  await s.evaluate(() => GL.editor.aendere(m => {
    Object.assign(m, GL.modell.neuesModell());
    const M = GL.modell, a = M.neueAchse(m, 0, 0), b = M.neueAchse(m, 30, 0), c = M.neueAchse(m, 0, -22);
    M.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 20, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', b.id, { modul: 1, z: 40, ebene: 1 });
    M.neuesTeil(m, 'stirnrad', c.id, { modul: 1, z: 30, ebene: 1 });
  }));
  await s.evaluate(() => GL.flaeche.passeAn()); await warte(200);
  await s.locator('#arbeitsbereich').screenshot({ path: path.join(BILDER, 'eingriff.png') });

  // 3. Planetengetriebe mit Feststeller am Hohlrad
  await s.evaluate(() => { GL.editor.anzeige.masse = false; });
  await vorlage(s, 'planet', "M.neuesTeil(m, 'feststeller', 'A1', { ebene: 0 }); M.neuesTeil(m, 'kurbel', 'A2', { ebene: 0, n: 30, richtung: 1, hebel: 3, kraft: 10 }); M.neuesTeil(m, 'drehzahlmesser', 'A3', { ebene: 0 });");
  await s.click('#btn-start'); await warte(1500);
  await s.locator('#arbeitsbereich').screenshot({ path: path.join(BILDER, 'planet.png') });
  await s.click('#btn-start');

  // 4. Fenster „Getriebearten“
  await s.click('#btn-arten');
  await s.click('#arten-nav button[data-seite="schnecke"]'); await warte(200);
  await s.locator('#arten-box').screenshot({ path: path.join(BILDER, 'getriebearten.png') });
  await s.keyboard.press('Escape');

  // 5. Werte-Leiste: Achse mit nur einem Stellring (Warnung) – die richtige Lösung (A7) nicht zeigen
  await s.evaluate(() => GL.editor.aendere(m => {
    Object.assign(m, GL.modell.neuesModell());
    const a = GL.modell.neueAchse(m, 0, 0, true);
    GL.modell.neuesTeil(m, 'stirnrad', a.id, { modul: 1, z: 30, ebene: 1 });
    a.lagerung = { aussen1: true };
    a.lager = 'gleit';
  }));
  await s.evaluate(() => { GL.editor.auswahl = new Set(['A1']); GL.editor.aktualisiere(); });
  await s.locator('#panel').screenshot({ path: path.join(BILDER, 'lagerung.png') });

  // 6. Vorlagen
  await s.click('#btn-vorlagen'); await warte(200);
  await s.locator('#vorlagen-box').screenshot({ path: path.join(BILDER, 'vorlagen.png') });
  await s.keyboard.press('Escape');
  await ctx.close();

  // 7. iPad hochkant
  const ipad = await browser.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const t = await ipad.newPage();
  await t.goto(URL);
  await t.waitForSelector('#palette .palette-card');
  await vorlage(t, 'schnecke');
  await t.screenshot({ path: path.join(BILDER, 'ipad.png') });
  await ipad.close();
}

async function pdf(browser) {
  const html = path.join(WURZEL, 'docs', 'anleitung.html');
  execFileSync('pandoc', ['ANLEITUNG.md', '-f', 'gfm', '-t', 'html5', '-s', '--metadata', 'title=GetriebeLab – Anleitung',
    '--css', 'werkzeuge/anleitung.css', '--embed-resources', '-o', html], { cwd: WURZEL });
  const s = await browser.newPage();
  await s.goto('file://' + html);
  await s.pdf({ path: path.join(WURZEL, 'docs', 'GetriebeLab-Anleitung.pdf'), format: 'A4', printBackground: true,
    margin: { top: '18mm', bottom: '18mm', left: '18mm', right: '18mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#64748b">GetriebeLab – Anleitung · Seite <span class="pageNumber"></span> von <span class="totalPages"></span></div>' });
  fs.unlinkSync(html);
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: WURZEL, stdio: 'ignore' });
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch (e) { await warte(100); } }
    const browser = await chromium.launch();
    if (!process.argv.includes('--ohne-fotos')) await fotos(browser);
    await pdf(browser);
    await browser.close();
    console.log('Fertig: docs/GetriebeLab-Anleitung.pdf');
  } finally {
    server.kill();
  }
})();
