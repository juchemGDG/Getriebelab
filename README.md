# GetriebeLab

Getriebe-Baukasten für den NwT-Unterricht – Schwester zu
[PAP-Editor](https://github.com/juchemGDG/PAP_Editor) und
[SchaltLab](https://github.com/juchemGDG/Schaltlab).

Schülerinnen und Schüler bauen Getriebe aus einzelnen Teilen selbst zusammen, treiben sie an,
belasten sie und messen Kräfte, Drehzahlen und Umdrehungen. Übersetzungsverhältnisse und
Drehmomente rechnen sie aus den Messwerten selbst aus. Die Seite begleitet die LernBausteine
**Getriebe 1** (auswählen und entwerfen) und **Getriebe 2** (dimensionieren).

> **Stand: Version 0.1** – Stirnradgetriebe vollständig nutzbar. Weitere Getriebearten folgen,
> den Fahrplan mit allen Commits enthält [PLAN.md](PLAN.md).

## Funktionen (Version 0.1)

- Achsen und Stirnräder in Modul 1 und 2 (10 bis 60 Zähne, Vielfache von 5) frei aufbauen,
  mehrere Räder je Achse in drei Ebenen (mehrstufige Getriebe)
- Eingriffsprüfung: Räder rasten im richtigen Achsabstand ein; „klemmt“, „greift kaum“,
  „Modul passt nicht“ und „stößt an Welle“ werden gemeldet
- Anzeige von Teilkreis, Radius/Durchmesser, Kopf-/Fußkreis, Zähnezahl und Modul (einzeln schaltbar),
  Abstandsmaß zwischen Achsen
- Antrieb mit Handkurbel (Drehzahl, Kraft, Kurbelarm) oder Elektromotor bzw. Getriebemotor
  (Spannung, Kennlinie – Kennwerte werden nicht verraten)
- Messen: Drehzahlmesser, Umdrehungszähler, Federkraftmesser an einer Hebelstange (hält die Achse fest),
  Gewicht an einer Seiltrommel als Last
- Physik: Drehzahlen über ein Gleichungssystem (erkennt blockierte und unbestimmte Getriebe),
  Drehmomente über die Leistungsbilanz mit den Wirkungsgraden aus dem LernBaustein Getriebe 2
- Simulation mit Start/Pause, Zeitlupe und Zurücksetzen; Rückgängig/Wiederholen

## Geplant

Schnecken-, Kegelrad-, Zahnstangen-, Riemen-, Ketten-, Reibrad- und Planetengetriebe,
Hilfe-Fenster zu den Getriebearten, Speichern/Laden, Vorlagen zu den Arbeitsblättern.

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
