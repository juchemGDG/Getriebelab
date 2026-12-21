# Versionen

## Nach 1.2

- Zieht man ein Rad auf die Achse eines anderen, sitzen beide jetzt wirklich auf **einer** Achse und drehen
  gemeinsam. Bisher lagen zwei Achsen unbemerkt übereinander, und nur ein Rad drehte sich.
- **Fest oder lose:** Bei jedem Stirnrad lässt sich einstellen, ob es fest mit der Achse verbunden ist
  oder lose darauf sitzt und sich frei dreht.

## 1.2 – Dezember 2026

- Planetenachse bei verdrehtem Steg ziehen: Sie folgt jetzt der Maus und springt nicht mehr.
- Planetengetriebe: Das Lab prüft, ob mehrere Planetenräder einbaubar sind (jedes muss zugleich in Sonne und
  Hohlrad passen). Nicht einbaubare zeigen einen roten Punkt und klemmen; beim Ziehen und Ablegen rasten
  Planetenräder an passenden Stellen ein.
- Vorlage „Planetengetriebe“: Sonne 30, Planeten 15, Hohlrad 60 – mit 20/20/60 waren drei Planeten im
  Abstand von 120° nicht einbaubar.

## 1.1 – Dezember 2026

- **Fest- und Loslager** (Getriebe 1, Aufgabe 7): Seitenansicht jeder Achse mit zwei Gestellwänden,
  Stellringe antippen; das Lab beschreibt, ob die Welle herausrutschen kann, gehalten wird oder sich
  verspannt. Achsen mit nicht passender Lagerung sind auf der Fläche orange markiert.
- **iPad-Bedienung:** Leisten eingeklappt (☰, Werte, ⋮), Start-Knopf in der Kopfleiste, senkrechtes
  Wischen in der Bauteil-Leiste, Statusmeldungen als kurze Einblendung.
- **Anleitung** als [ANLEITUNG.md](ANLEITUNG.md) und PDF (`npm run anleitung`) mit Bildschirmfotos.

## 1.0 – Dezember 2026

- Hilfe-Fenster **Getriebearten** mit Skizze, Funktion, Übersetzungsverhältnis und Tipps zum Nachprüfen,
  dazu die Grundbegriffe Teilkreis/Modul, Achsabstand, Drehzahl, Drehmoment und Wirkungsgrad.
- **Speichern und Laden** als `.getriebe`-Datei, auch auf dem iPad.
- **Vorlagen** zu den Arbeitsblättern Getriebe 1 und 2 (nur Bauteile, keine Lösungen).
- **Wirkungsgrade** sichtbar (Werte-Leiste, wenn nichts markiert ist); Reibung umschaltbar auf den
  Idealfall η = 1; Lagerart je Achse (ohne Verluste, Gleitlager, in Holz gebohrt).
- Im Stillstand (Kraftmesser hält fest) rechnet das Lab ohne Verluste.

## 0.2 – Dezember 2026

- Alle Getriebearten: Schnecke (mit Selbsthemmung), Kegelräder, Zahnstange mit Wegmessung,
  Riemen mit Schlupf, Kette, Reibräder, Planetengetriebe (Sonne, Planeten, Steg, Hohlrad, Feststeller).
- Achsen in der Bildebene; Schnurmethode (Faden auf der Welle) und Seiltrommel.

## 0.1 – Dezember 2026

- Grundlayout im Stil des PAP-Editors, Zeichenfläche mit Raster, Zoom und Verschieben.
- Stirnräder Modul 1 und 2, Ebenen, Eingriffsprüfung mit Einrasten, Anzeigeoptionen, Abstandsmaß.
- Löser für Drehzahlen (erkennt blockierte und unbestimmte Getriebe), Drehmomente über die Leistungsbilanz.
- Handkurbel, Elektro- und Getriebemotor, Drehzahlmesser, Umdrehungszähler, Kraftmesser an der
  Hebelstange, Gewicht als Last; Antrieb und Abtrieb tauschen.
