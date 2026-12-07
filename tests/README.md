# Tests

```bash
npm install          # einmalig (Playwright)
npx playwright install chromium   # einmalig, falls noch kein Browser da ist
npm test             # alles
npm run test:kern    # nur Rechenkern (node --test, ohne Browser)
npm run test:browser # nur Browsertests (Playwright, startet selbst einen Webserver)
```

| Ordner/Datei | Inhalt |
|---|---|
| `kern/*.test.js` | Rechenkern aus `js/kern/` unter Node: Zahlen, später Geometrie, Löser, Drehmomente |
| `basis.spec.js` | Seite lädt, Palette, Hilfe, eigene Dialoge |
| `ipad.spec.js` | Schmale Bildschirme mit Touch: Leisten als Overlay, Menü hinter ⋮ |
| `helpers.js` | `oeffne(page)` zählt Skriptfehler und Browser-Dialoge mit |

Neue Funktionen bekommen einen Test. Rechnungen gehören in `kern/`, Bedienung in eine `*.spec.js`.
