# GetriebeLab – Projektplan

Repository: https://github.com/juchemGDG/Getriebelab (öffentlich, MIT-Lizenz)
Schwester von [PAP-Editor](https://github.com/juchemGDG/PAP_Editor) und
[SchaltLab](https://github.com/juchemGDG/Schaltlab).

Webbasierter Baukasten, in dem Schülerinnen und Schüler Getriebe selbst zusammenbauen,
antreiben, belasten und vermessen – passend zu den LernBausteinen **Getriebe 1**
(auswählen und entwerfen) und **Getriebe 2** (dimensionieren).

## 1. Grundentscheidungen

| Thema | Vorschlag |
|---|---|
| Technik | Reines HTML/CSS/JavaScript, **kein Build-Schritt, keine CDN** (läuft offline, auf dem iPad, vom Schulserver) – wie TM-Draw/PAP-Editor |
| Gestaltung | PAP-Editor-Stil: Menüleiste oben, Bauteil-Palette links, Zeichenfläche Mitte, Eigenschaften/Messwerte rechts, Statuszeile unten |
| Sprache | Oberfläche, Kommentare und Hilfetexte auf Deutsch |
| Darstellung | **2,5D-Stirnansicht**: Achsen stehen entweder *senkrecht zur Bildebene* (Punkt: Stirnräder, Riemenscheiben, Planetensatz) oder *in der Bildebene* (Linie: Schnecke, zweites Kegelrad, Zahnstange). Damit lassen sich alle geforderten Getriebe in **einer** Ansicht bauen und animieren |
| Physik | Kinematik als lineares Gleichungssystem (erkennt „blockiert“, also überbestimmt, und „frei“, also unterbestimmt), Drehmomente über die Leistungsbilanz mit den Wirkungsgraden aus Getriebe 2 (Schnecke 0,6, Stirnrad 0,85, Riemen 0,8, Lager 0,8/0,9) |
| Didaktik | **Nichts vorrechnen.** Angezeigt werden nur *Messwerte* (Kraft am Kraftmesser, Drehzahl, Umdrehungen, Weg). Übersetzungsverhältnis und Drehmoment rechnen die Schüler selbst. Es gibt keinen Lehrermodus |
| Speichern | JSON-Datei `*.getriebe` (Laden/Speichern, Beispiele/Vorlagen) |
| Tests | Playwright (Desktop und iPad) für die Oberfläche, `node --test` für Geometrie und Löser |

## 2. Bauteile (Palette)

- **Gestell:** Achse (Punkt- oder Linienachse), Lager (Gleitlager/Holz), Stellring, Feststeller (Bremse)
- **Zahnräder (Modul 1 und Modul 2):** Stirnrad mit gut rechenbaren Zähnezahlen, Standardsatz 10/15/20/25/30/40/50/60 (nur Vielfache von 5), Hohlrad (Innenverzahnung), Kegelrad, Schnecke (ein- oder mehrgängig, Teilkreis wie die blaue NwT-Schnecke: 10 mm), Zahnstange
- **Zugmittel:** Riemenscheibe und Riemen, Kette und Kettenrad, Reibrad (für die Zuordnungsaufgabe 1 in G1), Seiltrommel und Seil
- **Planetensatz modular:** Sonnenrad, Planetenräder, Steg (Planetenträger) und Hohlrad als **einzelne** Teile
- **Antriebe:** Handkurbel (Kraft und Hebelarm einstellbar), Elektromotor (Kennlinie M₀/n₀ wie im Datenblatt), Getriebemotor (eingebaute Übersetzung, z.B. 11,6:1)
- **Lasten/Messgeräte:** Gewicht am Seil (Masse in g), Hebelstange mit Federkraftmesser (Abstand r einstellbar), Schnurmethode (Faden auf der Welle), Drehzahlmesser (U/min), Umdrehungszähler, Wegmessung an der Zahnstange, Lineal/Abstandsmaß zwischen Achsen

**Eingriffsprüfung:** Zwei Zahnräder greifen nur ineinander, wenn die Moduln gleich sind und der Achsabstand (d₁+d₂)/2 beträgt (mit kleiner Toleranz). Sonst meldet die Statuszeile „klemmt“, „greift nicht“ oder „Modul passt nicht“. Damit wird G1 Aufgabe 4–6 *erprobt*, nicht vorgesagt.

**Anzeigeoptionen (Menü „Ansicht“):** Teilkreis (Strich-Punkt-Linie), Kopf- und Fußkreis, Radius/Durchmesser-Beschriftung, Zähnezahl, Modul. Jede Option ist einzeln schaltbar, so lässt sich z.B. die Zähnezahl ausblenden und die Schüler zählen selbst (G2 A2).

## 3. Abdeckung der Arbeitsblätter

| Aufgabe | Was die Seite dafür bietet |
|---|---|
| G1 A1 Getriebearten zuordnen | Zahnrad, Riemen, Kette, Reibrad als Bauteile |
| G1 A2a Antrieb/Abtrieb tauschen | Antrieb auf beliebige Achse setzen; Schnecke ist selbsthemmend |
| G1 A2b „Schlupf“ | Riemen und Reibrad rutschen ab einem Grenzmoment durch (sichtbar und in der Statuszeile) |
| G1 A2c Drehzahlregel | Drehzahlmesser auf An- und Abtrieb |
| G1 A3 Achslagen, Abstand, Längsbewegung | Kegelrad/Schnecke (senkrecht), Riemen/Kette (großer Abstand), Zahnstange/Seiltrommel (Längsbewegung) |
| G1 A4–6 Achsabstand, Teilkreis, Modul | Eingriffsprüfung, Abstandsmaß, Teilkreis-Anzeige, Modul 1 und 2 |
| G1 A7 Fest- und Loslager | Lager/Stellring im Gestell, Hinweis bei Überbestimmung (Phase 5) ✔ |
| G2 A1 Motor mit/ohne Getriebe | Motor und Getriebemotor, Anhalten mit dem Kraftmesser |
| G2 A2–3 Übersetzungsverhältnisse | Vorlagen der abgebildeten Getriebe, Zähne zählen, Riemen 20/40 |
| G2 A4–6 Drehmoment mit Hebelstange | Kraftmesser an der Stange, Abstand r einstellbar |
| G2 A7–8 Schnurmethode | Faden auf der Welle, Gewicht/Sandtütchen mit Masse |
| G2 A9–11 Getriebe planen, Teebeutelmaschine | Wirkungsgrade, Lagerart wählbar, Selbsthemmung bei ausgeschaltetem Motor |

## 4. Hilfe-Fenster (Menü „Hilfe → Getriebearten“)

Je eine Seite mit Skizze (inline SVG), Funktion, Formel für das Übersetzungsverhältnis und
einem Hinweis, wie man es *im Lab* nachprüft: Stirnrad, Schnecke, Planetengetriebe (Willis-Gleichung,
Fall „Hohlrad fest“), Kegelrad, Zahnstange, dazu Riemen/Seil. Außerdem Seiten zu Grundbegriffen
(Teilkreis, Modul, Achsabstand, Drehmoment, Wirkungsgrad). Erklärt wird das Prinzip, die Lösungen
der Arbeitsblätter stehen nicht darin.

## 5. Commit-Plan

Jeder Commit ist lauffähig, die Tests sind grün. Versionen werden mit Tags markiert.

### Phase 0 – Grundgerüst (fertig)
1. `Projekt anlegen: README, CLAUDE.md, .gitignore, Lizenz` ✔
2. `Grundlayout im PAP-Stil: Menüleiste, Palette, Zeichenfläche, Eigenschaften, Statuszeile` ✔
3. `Dialoge ohne Browser-Popups (zeigeMeldung, frageBestaetigung, frageEingabe)` ✔
4. `Testumgebung: Playwright (Desktop/iPad) und node --test einrichten` ✔

### Phase 1 – Zeichenfläche und Stirnräder (fertig)
5. `Zeichenfläche: Raster, Zoomen und Verschieben` ✔
6. `Datenmodell: Achsen setzen, verschieben, löschen; Rückgängig/Wiederholen` ✔
7. `Geometrie: Teilkreis, Kopf-/Fußkreis, Eingriff, Zahnprofil, Einrasten (mit Tests)` ✔
8. `Stirnräder Modul 1 und 2: setzen, aufstecken, Eigenschaften bearbeiten` ✔
9. `Eingriffsprüfung: Achsabstand und Modul, Einrasten beim Ziehen` ✔
10. `Anzeigeoptionen: Teilkreis, Radien, Zähnezahl, Modul ein-/ausblenden` ✔
11. `Abstandsmaß zwischen Achsen` ✔

### Phase 2 – Bewegung und Messen (fertig)
12. `Löser: Drehzahlen als lineares Gleichungssystem, blockiert/unbestimmt erkennen (mit Tests)` ✔
13. `Handkurbel als Antrieb, Animation mit Start/Pause/Zeitlupe` ✔
14. `Drehzahlmesser und Umdrehungszähler` ✔
15. `Drehmomente über Leistungsbilanz und Wirkungsgrade (mit Tests)` ✔
16. `Hebelstange mit Federkraftmesser, Gewicht am Seil als Last` ✔
17. `Elektromotor und Getriebemotor mit Kennlinie` ✔
18. `Antrieb und Abtrieb tauschen: Zubehör auf andere Achse umsetzen; Version 0.1` ✔
→ Tag **v0.1** (Stirnradgetriebe vollständig nutzbar) ✔

### Phase 3 – Weitere Getriebearten (fertig)
19. `Linienachsen in der Bildebene` ✔
20. `Schneckengetriebe inkl. Selbsthemmung` ✔
21. `Kegelradgetriebe (auch drei Räder, zwei Abtriebe)` ✔
22. `Zahnstangengetriebe mit Wegmessung` ✔
23. `Riemengetriebe mit Schlupf` ✔
24. `Schnurmethode (Faden auf der Welle) und Seilwinde` – Seiltrommel mit Gewicht ist schon in 16 enthalten ✔
25. `Kettengetriebe und Reibradgetriebe` ✔
26. `Planetengetriebe: Sonne, Planeten, Steg, Hohlrad, Feststeller; Löser mit bewegten Achsen` ✔
→ Tag **v0.2** (alle Getriebearten) ✔

### Phase 4 – Hilfe, Dateien, Unterricht (fertig)
27. `Hilfe-Fenster: Getriebearten mit Erklärung und Übersetzungsverhältnis` ✔
28. `Hilfe-Fenster: Grundbegriffe (Teilkreis, Modul, Drehmoment, Wirkungsgrad)` ✔
29. `Speichern/Laden als .getriebe-Datei` ✔
    - eingeschoben: `Kraftmesser im Stillstand ohne Wirkungsgrad` ✔ und
      `Wirkungsgrade anzeigen; Reibung umschaltbar: mit Verlusten oder ideal (η = 1)` ✔
30. `Beispiele/Vorlagen zu den Arbeitsblättern (nur Bauteile, keine Lösungen)` ✔
31. `Lagerart (Holz/Gleitlager) und Verluste` ✔
→ Tag **v1.0** ✔

### Phase 5 – Feinschliff (fertig)
32. `Fest- und Loslager im Gestell prüfen (G1 A7)` ✔
33. `iPad-Bedienung: Touch, schmale Bildschirme` ✔
34. `Anleitung (ANLEITUNG.md → PDF), Versionshistorie` ✔
→ Tag **v1.1** ✔

### Nachträge
35. `Planetenachse bei verdrehtem Steg ziehen` ✔
36. `Planetengetriebe: Einbaubarkeit der Planetenräder prüfen, Vorlage 30/15/60` ✔
→ Tag **v1.2** ✔

37. `Räder auf gemeinsame Achse ziehen; Stirnräder fest oder lose auf der Achse` ✔

## 6. Entscheidungen

1. Name: **GetriebeLab**, Repo `juchemGDG/Getriebelab` (öffentlich)
2. Stil und Aufbau wie PAP-Editor (`web/static/pap.css`) und SchaltLab
3. Kein echter Baukasten nachgebildet; Zähnezahlen sind Vielfache von 5
4. Kein Lehrermodus
5. Wirkungsgrade gelten nur beim Laufen; hält ein Kraftmesser fest (Stillstand), wird ohne Verluste gerechnet.
   Für den Idealfall lässt sich das ganze Getriebe auf η = 1 schalten.
