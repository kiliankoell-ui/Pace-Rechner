# Pace-Rechner · Eintracht Hildesheim

Rechner für Pace, Zielzeiten und Zwischenzeiten für die Laufgruppe von Eintracht Hildesheim.
Läuft als installierbare Web-App (PWA), auch offline.

**App öffnen:** https://kiliankoell-ui.github.io/Pace-Rechner/

## Funktionen

Diese Liste muss bei jedem Umbau vollständig erhalten bleiben:

- Pace einstellen: Rad ziehen, Sprungtasten ±1, ±5, ±10 Sekunden (Halten läuft weiter), direkte Eingabe
- Zielzeit einstellen: Sprungtasten (bis 3000 m ±1, ±5, ±10 Sekunden, darüber ±0:10, ±1:00, ±5:00; Halten läuft weiter), direkte Eingabe
- Pace in Minuten und in Sekunden pro km, beide groß sichtbar und direkt einstellbar
- Direkte Eingabe auch für 400-m-Runde und km/h
- Distanzen von 400 m bis Marathon und freie Eingabe der Strecke (50 m bis 50 km), immer sichtbar
- Zwischenzeiten: bis 1000 m alle 100 m, unter 5 km alle 200 m, danach Kilometer, über 10 km alle 5 km
- Vier Bereiche, unten umschaltbar: „Rechner“, „Bestzeiten“, „Hilfe“ und „Profil“ (Symbol: eigenes Foto oder Anfangsbuchstaben) (auf großen Bildschirmen nebeneinander)
- Zehntelsekunden bis 3000 m: Zielzeit, 400-m-Runde und Zwischenzeiten, Eingabe mit Komma
- Renneinteilung über den Zwischenzeiten: gleichmäßig, hinten schneller oder vorne schneller, mit Zeit für beide Hälften, auch im Bild und beim Kopieren
- Schätzung für Strecken ohne Bestzeit (und als Ansporn, wenn sie schneller ist als die Bestzeit), antippbar
- Wunschzeit je Strecke: was noch fehlt, auch pro Runde oder Kilometer, und Rechner darauf einstellen
- Frühere Zeiten je Strecke: alte Bestzeiten merkt sich die App selbst, ältere nachtragen, löschen, Verbesserung insgesamt
- Nächster Wettkampf: Name, Datum, Strecke, Zielzeit, Tage bis dahin auch im Rechner, Antippen stellt alles ein
- Trainingstempo: locker, zügig, schnell, geschätzt aus der Bestzeit, die 5 km am nächsten liegt (ab 800 m), antippbar
- Eigene Bestzeiten mit Foto und Pace, antippbar, per Knopf neu ladbar, und Vergleich mit der aktuellen Zeit
- Für alle gleich: eigenes Profil, beim ersten Öffnen gefragt, später unter „Profil“:
  Vor- und Nachname, Foto (Ausschnitt wählbar, wird grün eingefärbt, auch auf dem Bild zum Teilen),
  Bestzeiten aus dem eigenen ladv-Profil (Suche über den Namen oder Adresse einfügen) und selbst eingetragene Bestzeiten für jede Strecke
- Auf allen Geräten: gleiches Profil auf jedem Gerät mit demselben Code (Name, Foto, ladv-Profil, eigene Bestzeiten, frühere Zeiten, Wunschzeiten, Wettkampf),
  verschlüsselt auf dem Server, abschaltbar unter „Profil“; Änderungen von zwei Geräten werden zusammengeführt
- Abmelden unter „Profil“: zurück zur Eingabe des Codes, das Profil verschwindet von diesem Gerät
- Datenschutz unter „Profil“: was mit den Daten passiert, und alle Daten auf Gerät und Server löschen
- Zielzeiten für 5 km, 10 km, Halbmarathon und Marathon bei gleicher Pace
- Sprüche passend zu Tempo und Distanz
- Neue Version: ist die App beim Erscheinen offen, meldet ein Feld oben „Neue Version verfügbar“ mit „Jetzt updaten“
- Neuigkeiten: nach einem Update einmal beim Öffnen, später über „Was ist neu?“ in der Hilfe
- Hilfe: Anleitung mit Bildern für alle Funktionen, „Zeig es mir“ springt zur Stelle in der App
- Als Bild teilen: Zielzeit, Pace, Spruch und Zwischenzeiten im Vereinsgrün, mit Vorschau, teilen oder speichern
- Beim Scrollen in Bestzeiten und Hilfe wandert der Titel in eine Leiste oben, Antippen führt nach oben
- Startbild in Vereinsgrün mit Logo beim Öffnen vom Home-Bildschirm
- Fenster (Ziffernfeld, Teilen, Neuigkeiten) nach unten wegwischen
- Werte kopieren, letzte Eingabe merken, offline nutzen, als App installieren

## Installieren

- **iPhone (Safari):** Seite öffnen → „Teilen“ → „Zum Home-Bildschirm“
- **Android (Chrome):** Seite öffnen → „Als App installieren“ oder Menü → „App installieren“

## Zugang nur mit Code (Vercel)

Auf Vercel läuft `middleware.js` vor jeder Anfrage. Ohne gültigen Code erscheint nur ein neutrales Eingabefeld.
Frei abrufbar bleiben allein App-Symbol und Startbild (nur Vereinslogo), weil iOS sie womöglich ohne Anmeldung lädt.
GitHub Pages kennt diesen Schutz nicht: Dort und in einem öffentlichen Repo ist weiterhin alles sichtbar.

1. Bei Vercel „Add New Project“ wählen und dieses Repo importieren, Einstellungen unverändert lassen.
2. Codes erzeugen: `node tools/zugangscode.js Max Lena`
3. Die Zeile als Umgebungsvariable `ZUGANGSCODES` eintragen (Production und Preview), dann neu deployen.
4. Seite prüfen: ohne Code kommt nur das Eingabefeld.
5. Erst danach GitHub Pages abschalten und das Repo auf privat stellen.

Person sperren oder hinzufügen: `ZUGANGSCODES` ändern und neu deployen. Codes haben mindestens 12 Zeichen.
Fehlt die Variable, kommt niemand hinein. Nie Codes ins Repo schreiben.
Im Projekt steht unter „Ignored Build Step“ der Befehl `test ! -f middleware.js`: Eine Fassung ohne Zugangsschutz
wird nie veröffentlicht. `middleware.js` sucht auf Wunsch das ladv-Profil einer Person über den Suchdienst Tavily (Schlüssel in der
Vercel-Variable `TAVILY_API_KEY`, ohne ihn bleibt das Einfügen der Adresse) und liest es (der Name
muss passen) und speichert dabei nichts.

**Kosten der Suche:** Tavily gibt 1000 kostenlose Punkte im Monat, eine Suche kostet 2 bis 4. Vor jeder Suche fragt `middleware.js`
den Verbrauch ab und sucht ab 900 Punkten bis zum Monatswechsel nicht mehr. Im Tavily-Konto „Pay-as-you-go“ ausgeschaltet lassen.

**Profile auf dem Server:** `middleware.js` legt je Code eine Datei im nicht öffentlichen Vercel Blob Store
`pace-rechner-profile` (Frankfurt) ab, Zugriff über `BLOB_READ_WRITE_TOKEN`. Inhalt verschlüsselt, Schlüssel und Dateiname
kommen aus dem Code. Deshalb gilt: jede Person braucht einen eigenen Code. Bekommt jemand einen neuen Code, lädt das alte Gerät
das Profil unter dem neuen Code wieder hoch. Die Datei zum alten Code bleibt liegen und ist ohne ihn nicht zuzuordnen: vor dem
Sperren in der App „Auf allen Geräten“ ausschalten, dann ist sie weg.

## Testversion und produktive App

| | Adresse | Vercel-Projekt | Speicher für Profile |
|---|---|---|---|
| Produktiv | https://pace-rechner-beta.vercel.app | `pace-rechner` | `pace-rechner-profile` |
| Test | https://pace-rechner-test.vercel.app | `pace-rechner-test` | `pace-rechner-test-profile` |

Beide haben eigene Codes (`ZUGANGSCODES` im jeweiligen Projekt) und teilen keine Daten. Die Testversion zeigt oben „Test“.

1. Entwickeln, lokal testen, pushen. Ein Push deployt nichts, weder Test noch produktiv.
2. Den Stand auf die Testversion deployen und dort prüfen.
3. Erst nach Freigabe durch den Inhaber genau diesen Commit im Projekt `pace-rechner` deployen.
4. Geht etwas schief: bei Vercel auf die vorige Fassung zurückstellen („Instant Rollback“).

## Entwicklung

### App

Startbilder fürs iPhone neu machen: `node tools/startbild.js`.

Bilder der Hilfe neu machen: `node tools/hilfe-bilder.js` (braucht Playwright und einen laufenden Server auf Port 8000).

Reine statische Seite ohne Build-Schritt: `index.html`, `manifest.webmanifest`, `sw.js`, `assets/`.
Lokal testen: `python3 -m http.server` und http://localhost:8000 öffnen.
Bei Änderungen an App-Dateien `CACHE_VERSION` in `sw.js` und `APP_VERSION` in `index.html` gleich erhöhen, damit installierte Apps das Update laden.
