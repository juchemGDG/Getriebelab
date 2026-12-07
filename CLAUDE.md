# CLAUDE.md – GetriebeLab

## Projektüberblick

Getriebe-Baukasten für den NwT-Unterricht (Klasse 8/9), passend zu den LernBausteinen
Getriebe 1 und 2. Gestaltet wie PAP-Editor (`web/static/pap.css`) und SchaltLab.
Fahrplan und Commit-Liste: `PLAN.md`.

## Konventionen

- **Reines HTML/CSS/JavaScript, kein Build-Schritt, keine CDN.** Die App muss offline
  und auf dem iPad laufen.
- **Alle Oberflächentexte und Kommentare auf Deutsch.**
- **Didaktik: nichts vorrechnen.** Die Oberfläche zeigt nur Messwerte (Kraft, Drehzahl,
  Umdrehungen, Weg) und Bauteilgrößen (Zähnezahl, Modul, Teilkreis). Übersetzungsverhältnis
  und Drehmoment werden *nicht* angezeigt. Hilfetexte erklären Prinzipien, nicht die
  Lösungen der Arbeitsblätter.
- **Zähnezahlen** im Standardsatz sind Vielfache von 5 (gut rechenbar).
- **Rechenkern** (`js/kern/`) ohne DOM-Zugriff, damit er mit `node --test` prüfbar ist.
- **Gestaltung:** Farben aus `pap.css` (Slate-Töne, Akzent `#2563eb`, Löschen `#dc2626`),
  Schrift Helvetica/Arial.
- **Keine Browser-Dialoge** (`alert`/`confirm`/`prompt`), sondern die eigenen Dialoge aus
  `js/dialoge.js`: `await zeigeMeldung(titel, text)`, `await frageBestaetigung(text, jaText)`,
  `await frageEingabe(text, vorgabe)` (liefert `null` bei Abbrechen).
- Skripte als `defer` in der Reihenfolge `dialoge.js` → `kern/*.js` → `zeichenflaeche.js` → `editor.js` → Bauteile → `oberflaeche.js`.
- Bauteiltypen melden sich in `GL.editor.typen[typ]` an (`name`, `zeichne`, `eigenschaften`, `setze`, `radius`). Modelländerungen nur über `GL.editor.aendere(fn, statustext)`, damit Rückgängig funktioniert.
- Nach Änderungen an CSS/JS den Cache-Buster `?v=N` in `index.html` hochzählen.
- Jeden Arbeitsschritt aus `PLAN.md` einzeln committen, damit der Werdegang nachvollziehbar bleibt.

## Testen

```bash
python3 -m http.server 8000   # App: http://localhost:8000
npm install                   # einmalig
npm test                      # Rechenkern + Browsertests
```

Alle Tests müssen grün bleiben. Neue Funktionen bekommen einen Test.
