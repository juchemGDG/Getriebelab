# GetriebeLab – Anleitung

GetriebeLab ist ein Getriebe-Baukasten für den NwT-Unterricht in Klasse 8 und 9. Er passt zu den
LernBausteinen **Getriebe 1** (auswählen und entwerfen) und **Getriebe 2** (dimensionieren).
Du baust Getriebe aus einzelnen Teilen selbst zusammen, treibst sie an, belastest sie und misst
Kräfte, Drehzahlen, Umdrehungen und Wege. **Übersetzungsverhältnis und Drehmoment rechnest du aus
deinen Messwerten selbst aus** – das Programm zeigt sie nicht an.

![Ein dreistufiges Stirnradgetriebe läuft, Drehzahlmesser an An- und Abtrieb](docs/bilder/ueberblick.png)

## 1. Starten

- **Im Browser:** Die Seite läuft in jedem aktuellen Browser, auch auf dem iPad (Safari).
  Sie braucht keine Anmeldung und sendet keine Daten.
- **Ohne Internet:** Den Ordner von GetriebeLab auf den Rechner oder Schulserver kopieren und dort
  über einen Webserver öffnen, z. B. mit `python3 -m http.server 8000` und dann
  `http://localhost:8000` im Browser.

## 2. Die Oberfläche

| Bereich | Was dort ist |
|---|---|
| **Links: Bauteile** | Achsen, Zahnräder, Zugmittel, Antriebe, Messgeräte und Lasten. Ein Teil auf die Fläche **ziehen** – oder kurz antippen, dann erscheint es in der Mitte. |
| **Oben: Menü** | ▶ Start/Pause, ⟲ Zurücksetzen, Zeitlupe, Rückgängig ↶ / Wiederholen ↷, Abstand messen, Ansicht ▾, Neu, Vorlagen, Laden, Speichern, Getriebearten |
| **Mitte: Fläche** | Hier baust du. Ein Kästchen im Raster ist 5 mm groß, 100 % Zoom entspricht ungefähr der Originalgröße. |
| **Rechts: Werte** | Eigenschaften des markierten Teils (Zähnezahl, Modul, Ebene, Kraft …) und darunter die **Messwerte**. |
| **Statuszeile** | Oben rechts: Was gerade passiert, z. B. „Z1 und Z2 greifen ineinander“ oder „klemmen“. |

**Zoomen:** Mausrad, zwei Finger auf dem Trackpad oder iPad, die Knöpfe unten rechts oder
<kbd>+</kbd>/<kbd>−</kbd>. <kbd>0</kbd> zeigt alles. **Verschieben:** auf eine leere Stelle drücken und ziehen.

## 3. Das erste Getriebe

1. **Stirnrad Modul 1** auf die Fläche ziehen. Es bekommt automatisch eine Achse.
2. Ein zweites Stirnrad daneben ziehen und an das erste **heranschieben**. Im richtigen Abstand
   rastet es ein, ein **grüner Ring** zeigt: Die Räder greifen ineinander.
3. Rad markieren und rechts unter „Werte“ die **Zähnezahl** ändern (10 bis 60, Vielfache von 5) –
   oder den **Modul** (1 oder 2).
4. **Handkurbel** auf ein Rad ziehen. Das ist jetzt der Antrieb.
5. **▶ Start** drücken (oder <kbd>Leertaste</kbd>). Mit der **Zeitlupe** (½×, ¼×, ⅒×) kannst du
   Umdrehungen mitzählen.

![Grüner Ring: Die Räder greifen. Roter Punkt mit „!“: Das obere Rad sitzt zu nah und klemmt.](docs/bilder/eingriff.png)

**Wenn etwas nicht passt**, zeigt ein **roter Punkt mit „!“** die Stelle, und die Statuszeile sagt,
was los ist: „klemmt“ (zu nah), „greift kaum“ (zu weit), „Modul passt nicht“ oder „stößt an die
Welle“. Den richtigen Achsabstand verrät das Programm nicht – mit **Abstand messen** und dem
**Teilkreis** (Ansicht ▾) kannst du ihn selbst prüfen.

**Ebenen:** Lässt du ein Rad auf eine Achse fallen, auf der schon eins sitzt, kommt es in die nächste
Ebene (1 vorne blau, 2 Mitte grün, 3 hinten orange). Nur Räder **derselben Ebene** greifen ineinander –
so baust du mehrstufige Getriebe. Auch ein Rad, das schon auf der Fläche liegt, kannst du auf die Achse
eines anderen ziehen: Es rastet ein und sitzt dann auf derselben Achse.

**Fest oder lose:** Räder sind zunächst **fest** mit ihrer Achse verbunden – die Achse und alle festen
Räder darauf drehen sich gemeinsam. Bei einem Stirnrad kannst du unter „Sitz auf der Achse“ **lose**
wählen: Dann dreht es sich unabhängig von der Achse (heller Ring in der Mitte). Kurbel, Motor und
Messgeräte sitzen immer auf der Achse, nicht auf dem losen Rad.

## 4. Antreiben, belasten, messen

| Teil | Wozu | Einstellungen (rechts) |
|---|---|---|
| **Handkurbel** | Antrieb | Drehzahl, Drehrichtung, Kurbelarm, Kraft der Hand |
| **Elektromotor** | Antrieb | Kleinmotor oder Getriebemotor (11,6:1 bzw. 84:1), Spannung, Drehrichtung, ein/aus. Wie stark und schnell er ist, findest du durch Messen heraus. |
| **Drehzahlmesser** | Drehzahl in U/min und Drehrichtung (↻ im Uhrzeigersinn, ↺ dagegen) | – |
| **Umdrehungszähler** | Umdrehungen seit ⟲, mit rotem Zeiger zum Mitzählen | – |
| **Kraftmesser** | an einer Hebelstange, hält die Achse fest und zeigt die Haltekraft | Länge der Hebelstange, Messbereich |
| **Seiltrommel** | hebt ein Gewicht | Masse, Trommelradius |
| **Schnur auf der Welle** | Schnurmethode: Faden auf der Welle mit Kraftmesser (oder Gewicht) | Radius 1,5 oder 2 mm, Messbereich |

Die Messwerte stehen am Gerät und rechts unter „Messwerte“. **⟲** setzt Drehwinkel und Zähler zurück.

**Antrieb und Abtrieb tauschen:** Kurbel, Motor oder Messgerät einfach auf eine andere Achse ziehen –
die Räder bleiben stehen. Zieht man dagegen an einem Rad, wandert die ganze Achse mit.

Reicht die Kraft nicht, bleibt das Getriebe stehen und die Statuszeile meldet es. Ein Gewicht, das
nichts hält, sinkt nach unten.

## 5. Die Getriebearten im Lab

- **Stirnradgetriebe:** Stirnräder Modul 1 oder 2, mehrere Ebenen für mehrere Stufen.
- **Schneckengetriebe:** Die **Schnecke** liegt auf einer **Achse in der Bildebene** (sie bringt sie mit).
  Ein Stirnrad mit gleichem Modul daneben wird zum Schneckenrad. Treibt das Rad die Schnecke an,
  hält das Getriebe fest (**Selbsthemmung**).
- **Kegelradgetriebe:** Ein Kegelrad sitzt auf einer normalen Achse (von vorne gesehen), das zweite auf
  einer Achse in der Bildebene durch die Mitte des ersten (von der Seite gesehen).
- **Zahnstange:** läuft in einer Führung. Ein Ritzel an der Zahnseite schiebt sie; den **Weg** zeigen die
  Messwerte. Am Ende kann eine Hand schieben, ein Kraftmesser halten oder (senkrecht) ein Gewicht hängen.
- **Riemen und Kette:** Zwei Riemenscheiben bzw. Kettenräder einsetzen, dann die Karte **Riemen** bzw.
  **Kette** antippen und beide nacheinander anklicken. Riemen lassen sich kreuzen und verschieden straff
  spannen – bei zu großer Kraft **rutschen** sie durch (Schlupf).
- **Reibräder:** treiben sich an, wenn sie sich berühren, und rutschen bei zu großer Kraft.
- **Planetengetriebe:** Hohlrad einsetzen, Sonne (Stirnrad) und **Steg** in seine Mitte ziehen, dann
  Stirnräder als Planeten auf den Steg. Ein Glied festhalten (Feststeller), eines antreiben, am dritten messen.
  Mehrere Planetenräder passen nur an bestimmten Stellen hinein, weil jedes zugleich in die Zähne von Sonne und
  Hohlrad treffen muss. Beim Ziehen rasten sie dort ein; passt eines nicht, zeigt ein roter Punkt „nicht einbaubar“.

![Planetengetriebe: Hohlrad mit Feststeller, Kurbel an der Sonne, Drehzahlmesser am Steg](docs/bilder/planet.png)

## 6. Hilfe-Fenster „Getriebearten“

Der Knopf **Getriebearten** öffnet ein Fenster mit einer Seite je Getriebeart: Skizze, Funktion,
**Übersetzungsverhältnis** und ein Tipp, wie du es im Lab nachprüfst. Dazu kommen die **Grundbegriffe**
Teilkreis und Modul, Achsabstand, Drehzahl, Drehmoment und Wirkungsgrad.

![Fenster „Getriebearten“](docs/bilder/getriebearten.png)

## 7. Reibung, Wirkungsgrad und Lager

Jeder Eingriff, jeder Riemen und jedes Lager kostet beim **Laufen** etwas Leistung. Den
**Wirkungsgrad η** findest du bei jedem Teil unter „Werte“. Ist **nichts markiert**, zeigt die Leiste
das ganze Getriebe mit allen Wirkungsgraden:

| Teil | η |
|---|---|
| Stirnräder, Hohlrad, Kegelräder, Zahnstange | 0,85 |
| Kette | 0,9 |
| Riemen, Reibräder | 0,8 |
| Schnecke | 0,6 |
| Gleitlager / Lager in Holz (je Achse) | 0,9 / 0,8 |

- Das **Lager** wählst du bei jeder Achse (ohne Verluste, Gleitlager, in Holz gebohrt) –
  oder für alle Achsen auf einmal unter „Alle Lager“.
- **Reibung: ideal (η = 1)** rechnet das ganze Getriebe ohne Verluste – so kannst du Messung und
  Idealfall vergleichen. Oben erscheint dann „η = 1“.
- **Im Stillstand gibt es keine Verluste:** Hält ein Kraftmesser das Getriebe fest, dreht sich nichts.
  Dann gilt M<sub>ab</sub> = M<sub>an</sub> · i. Den Wirkungsgrad merkst du erst, wenn sich das Getriebe dreht – z. B.
  wenn du die Kurbelkraft so weit verringerst, dass sie ein Gewicht gerade nicht mehr hebt.

## 8. Fest- und Loslager

Markiere eine Achse: Unter „Werte“ siehst du sie **von der Seite**, wie sie durch die beiden Gestellwände
läuft. Tippe auf die Plätze neben den Lagern, um **Stellringe** zu setzen oder zu entfernen. Darunter steht,
was mit der Welle passiert – ob sie herausrutschen kann, richtig gehalten wird oder sich verspannt.
Ist etwas nicht in Ordnung, ist die Achse auf der Fläche **orange umrandet**.

![Werte-Leiste einer Achse: Lagerart und Stellringe](docs/bilder/lagerung.png)

## 9. Vorlagen, Speichern, Laden

- **Vorlagen** stellen Aufbauten zu den Arbeitsblättern hin – nur die Bauteile, ohne Messgeräte und ohne
  Lösungen. Dein bisheriges Getriebe wird ersetzt; ↶ Rückgängig holt es zurück.
- **Speichern** (<kbd>Strg/⌘</kbd>+<kbd>S</kbd>) fragt nach einem Namen und legt eine Datei `name.getriebe`
  im Download-Ordner ab – auf dem iPad unter „Dateien“.
- **Laden** (<kbd>Strg/⌘</kbd>+<kbd>O</kbd>) öffnet so eine Datei wieder.

![Vorlagen zu den Arbeitsblättern](docs/bilder/vorlagen.png)

## 10. iPad

Auf dem iPad (hochkant) sind die Leisten eingeklappt: **☰** öffnet die Bauteile, **Werte** die
Eigenschaften und Messwerte, **⋮** das Menü. **▶** startet direkt aus der Kopfleiste. In der
Bauteil-Leiste wischst du senkrecht zum Blättern und ziehst ein Teil zur Seite auf die Fläche.
Zoomen und Verschieben gehen mit zwei Fingern.

![GetriebeLab auf dem iPad (hochkant)](docs/bilder/ipad.png)

## 11. Tastenkürzel

| Taste | Wirkung |
|---|---|
| <kbd>Leertaste</kbd> | Start / Pause |
| <kbd>Entf</kbd> | Markierte Teile löschen |
| <kbd>Strg/⌘</kbd>+<kbd>Z</kbd> / <kbd>Y</kbd> | Rückgängig / Wiederholen |
| <kbd>Strg/⌘</kbd>+<kbd>S</kbd> / <kbd>O</kbd> | Speichern / Laden |
| <kbd>Shift</kbd> + Klick | Mehrere Teile markieren |
| <kbd>Alt</kbd> beim Ziehen | Nicht einrasten |
| <kbd>+</kbd> / <kbd>−</kbd> / <kbd>0</kbd> | Zoomen / alles zeigen |
| <kbd>Esc</kbd> | Markierung aufheben, Fenster schließen |

## 12. Hinweise für Lehrkräfte

> **Nichts vorrechnen:** Die Oberfläche zeigt nur Messwerte (Kraft, Drehzahl, Umdrehungen, Weg) und
> Bauteilgrößen (Zähnezahl, Modul, Teilkreis). Übersetzungsverhältnis und Drehmoment rechnen die
> Schülerinnen und Schüler selbst. Es gibt bewusst keinen Lehrermodus.

### Zuordnung zu den Arbeitsblättern

| Aufgabe | Im Lab |
|---|---|
| G1 A1 Getriebearten zuordnen | Vorlage „Vier Getriebe im Vergleich“ |
| G1 A2 Antrieb/Abtrieb tauschen, Schlupf, Drehzahlregel | Zubehör umsetzen, Selbsthemmung der Schnecke, Riemen/Reibrad rutschen, Drehzahlmesser |
| G1 A3 Achslagen, Längsbewegung | Kegelrad, Schnecke, Riemen/Kette, Zahnstange, Seiltrommel |
| G1 A4–6 Achsabstand, Teilkreis, Modul | Einrasten, „klemmt“/„greift kaum“, Abstand messen, Ansicht ▾ |
| G1 A7 Fest- und Loslager | Stellringe in der Seitenansicht einer Achse |
| G2 A1 Motor mit und ohne Getriebe | Vorlage „Motor mit und ohne Getriebe“, Kraftmesser, Drehzahlmesser |
| G2 A2–3 Übersetzungsverhältnisse | Vorlagen „Zwei Zahnradpaare“, „Mehrstufiges Stirnradgetriebe“; Zähnezahl ausblendbar |
| G2 A4–6 Drehmoment mit der Hebelstange | Kraftmesser, Länge der Hebelstange einstellbar |
| G2 A7–8 Schnurmethode | „Schnur auf der Welle“ mit Kraftmesser oder Gewicht |
| G2 A9–11 Getriebe planen, Teebeutelmaschine | Wirkungsgrade, Lagerart, Selbsthemmung bei ausgeschaltetem Motor |

### Modellannahmen

- Zwei Räder greifen, wenn Modul und Ebene gleich sind und der Achsabstand (d₁ + d₂)/2 beträgt
  (kleine Toleranz). Die Drehzahlen werden aus einem Gleichungssystem berechnet; das Programm erkennt
  blockierte (z. B. Ring aus drei Rädern) und unbestimmte Getriebe (Planetengetriebe ohne festes Glied).
- Planetenräder sind einbaubar, wenn ihr Winkel zum ersten Planetenrad · (z<sub>Sonne</sub> + z<sub>Hohlrad</sub>) / 360°
  ganzzahlig ist – bei N gleich verteilten Planeten also (z<sub>Sonne</sub> + z<sub>Hohlrad</sub>) / N. Die Vorlage nutzt
  30 + 60 = 90 Zähne mit drei Planeten (mit 20 + 60 ginge es nicht).
- Wirkungsgrade wirken nur beim Laufen (Leistungsbilanz); im Stillstand rechnet das Lab verlustfrei.
- Die Kennwerte der Motoren (Anhaltemoment, Leerlaufdrehzahl) werden nicht angezeigt, sie sollen gemessen werden.
- Ortsfaktor 9,81 N/kg.

## 13. Versionen

Die Versionshistorie steht in [CHANGELOG.md](CHANGELOG.md), der Quelltext auf
[github.com/juchemGDG/Getriebelab](https://github.com/juchemGDG/Getriebelab) (MIT-Lizenz).
