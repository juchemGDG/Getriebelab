# GetriebeLab

Getriebe-Baukasten für den NwT-Unterricht – Schwester zu
[PAP-Editor](https://github.com/juchemGDG/PAP_Editor) und
[SchaltLab](https://github.com/juchemGDG/Schaltlab).

Schülerinnen und Schüler bauen Getriebe aus einzelnen Teilen selbst zusammen, treiben sie an,
belasten sie und messen Kräfte, Drehzahlen und Umdrehungen. Übersetzungsverhältnisse und
Drehmomente rechnen sie aus den Messwerten selbst aus. Die Seite begleitet die LernBausteine
**Getriebe 1** (auswählen und entwerfen) und **Getriebe 2** (dimensionieren).

> **Stand: Version 1.2** – alle Getriebearten, Hilfe-Fenster, Speichern/Laden, Vorlagen zu den
> Arbeitsblättern, Fest- und Loslager, iPad-Bedienung.
> **Anleitung:** [ANLEITUNG.md](ANLEITUNG.md) bzw. als PDF [docs/GetriebeLab-Anleitung.pdf](docs/GetriebeLab-Anleitung.pdf).
> Versionen: [CHANGELOG.md](CHANGELOG.md), Fahrplan mit allen Commits: [PLAN.md](PLAN.md).

## Funktionen (Version 1.2)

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
- Achsen in der Bildebene (waagrecht oder senkrecht) für Schnecke, Kegelrad und Seiltrommel
- Schneckengetriebe mit Selbsthemmung, Kegelradgetriebe (auch mit zwei Abtrieben),
  Zahnstange in einer Führung mit Wegmessung
- Riemen (offen oder gekreuzt, verschieden gespannt, rutscht bei zu großer Kraft), Kette, Reibräder
- Schnurmethode: Faden auf der Welle mit Kraftmesser oder Gewicht
- Planetengetriebe aus Sonne, Planetenrädern, Steg und Hohlrad; die Planeten laufen mit dem Steg um,
  jedes der drei Glieder lässt sich festhalten, antreiben oder messen

- Wirkungsgrade je Eingriff, Zugmittel und Lager (Gleitlager, in Holz gebohrt) – sie wirken beim Laufen;
  im Stillstand (Kraftmesser hält fest) rechnet das Lab ohne Verluste. Umschaltbar auf den Idealfall η = 1
- Fenster „Getriebearten“: Aufbau, Übersetzungsverhältnis und Tipps zum Nachprüfen für jede Getriebeart,
  dazu Grundbegriffe (Teilkreis, Modul, Achsabstand, Drehzahl, Drehmoment, Wirkungsgrad)
- Vorlagen zu den Arbeitsblättern Getriebe 1 und 2 (nur Bauteile, keine Lösungen)
- Speichern und Laden als `.getriebe`-Datei (JSON), auch auf dem iPad
- Fest- und Loslager: Stellringe in der Seitenansicht einer Achse setzen, das Lab beschreibt, was die Welle tut (G1 A7)
- iPad-Bedienung: eingeklappte Leisten, Wischen in der Bauteil-Leiste, Start-Knopf in der Kopfleiste
- Planetengetriebe: Prüfung, ob mehrere Planetenräder einbaubar sind; sie rasten an passenden Stellen ein

## Anleitung neu erzeugen

```bash
npm run anleitung   # Bildschirmfotos (docs/bilder/) und PDF (braucht pandoc)
```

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
