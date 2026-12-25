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
- Pauls Bestzeiten mit Foto und Pace, antippbar, per Knopf neu ladbar, und Vergleich mit der aktuellen Zeit
- Paul wird an seinem Zugangscode erkannt (Name „Paul“ in `ZUGANGSCODES`) und sieht gleich sein Profil
- Eigenes Profil für alle anderen, beim ersten Öffnen gefragt, später unter „Profil“, nur auf dem Gerät gespeichert:
  Vor- und Nachname, Foto (Ausschnitt wählbar, wird grün eingefärbt, auch auf dem Bild zum Teilen),
  Bestzeiten aus dem eigenen ladv-Profil (Suche über den Namen oder Adresse einfügen) und selbst eingetragene Bestzeiten für jede Strecke
- Datenschutz unter „Profil“: was mit den Daten passiert, und alle Daten auf dem Gerät löschen
- Zielzeiten für 5 km, 10 km, Halbmarathon und Marathon bei gleicher Pace
- Sprüche passend zu Tempo und Distanz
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
2. Codes erzeugen: `node tools/zugangscode.js Paul Max`
3. Die Zeile als Umgebungsvariable `ZUGANGSCODES` eintragen (Production und Preview), dann neu deployen.
4. Seite prüfen: ohne Code kommt nur das Eingabefeld.
5. Erst danach GitHub Pages abschalten und das Repo auf privat stellen.

Person sperren oder hinzufügen: `ZUGANGSCODES` ändern und neu deployen. Codes haben mindestens 12 Zeichen.
Fehlt die Variable, kommt niemand hinein. Nie Codes ins Repo schreiben.
Im Projekt steht unter „Ignored Build Step“ der Befehl `test ! -f middleware.js`: Eine Fassung ohne Zugangsschutz
wird nie veröffentlicht. `middleware.js` sucht auf Wunsch das ladv-Profil eines Freundes über den Suchdienst Tavily (Schlüssel in der
Vercel-Variable `TAVILY_API_KEY`, ohne ihn bleibt das Einfügen der Adresse) und liest es (der Name
muss passen) und speichert dabei nichts. Bis zum Umzug holt `middleware.js` die Bestzeiten bei jedem Aufruf vom Branch `main`.
Nach dem Umzug prüfen, ob Vercel auch die Commits des Bestzeiten-Abgleichs veröffentlicht.

## Entwicklung

### Bestzeiten

Die Bestzeiten stehen in `bestzeiten.json`. Der Workflow `bestzeiten.yml` gleicht sie jeden Morgen mit dem
Profil auf ladv.de ab (`tools/bestzeiten.py`). Die Profiladresse steht im Actions-Secret `LADV_PROFIL_URL`,
weil sie den vollen Namen enthält. Unter „Actions“ lässt sich der Abgleich auch von Hand starten.
Der Knopf in der App lädt die aktuelle Fassung der Datei.

### App

Startbilder fürs iPhone neu machen: `node tools/startbild.js`.

Bilder der Hilfe neu machen: `node tools/hilfe-bilder.js` (braucht Playwright und einen laufenden Server auf Port 8000).

Reine statische Seite ohne Build-Schritt: `index.html`, `manifest.webmanifest`, `sw.js`, `assets/`.
Lokal testen: `python3 -m http.server` und http://localhost:8000 öffnen.
Bei Änderungen an App-Dateien `CACHE_VERSION` in `sw.js` erhöhen, damit installierte Apps das Update laden.
