# GetriebeLab

Getriebe-Baukasten für den NwT-Unterricht – Schwester zu
[PAP-Editor](https://github.com/juchemGDG/PAP_Editor) und
[SchaltLab](https://github.com/juchemGDG/Schaltlab).

Schülerinnen und Schüler bauen Getriebe aus einzelnen Teilen selbst zusammen, treiben sie an,
belasten sie und messen Kräfte, Drehzahlen und Umdrehungen. Übersetzungsverhältnisse und
Drehmomente rechnen sie aus den Messwerten selbst aus. Die Seite begleitet die LernBausteine
**Getriebe 1** (auswählen und entwerfen) und **Getriebe 2** (dimensionieren).

> **Stand:** im Aufbau. Den Fahrplan mit allen geplanten Commits enthält [PLAN.md](PLAN.md).

## Geplante Funktionen

- Stirnräder in Modul 1 und Modul 2, Schnecke, Kegelrad, Zahnstange, Hohlrad,
  Riemen, Kette, Reibrad, Seiltrommel
- Getriebearten: Stirnrad-, Schnecken-, Planeten-, Kegelrad- und Zahnstangengetriebe
- Eingriffsprüfung über Teilkreise und Achsabstand
- Antrieb mit Handkurbel oder Elektromotor, Lasten, Federkraftmesser an der Hebelstange,
  Schnurmethode, Drehzahlmesser, Umdrehungszähler
- Hilfe-Fenster zu jeder Getriebeart mit Funktion und Übersetzungsverhältnis

## Starten

Die App ist reines HTML/CSS/JavaScript ohne Build-Schritt:

```bash
python3 -m http.server 8000   # dann http://localhost:8000 öffnen
```

## Testen

```bash
npm install    # einmalig
npm test       # Rechenkern (node --test) und Browsertests (Playwright)
```

## Lizenz

MIT, siehe [LICENSE](LICENSE).
