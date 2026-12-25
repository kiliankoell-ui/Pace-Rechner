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
- Drei Bereiche, unten umschaltbar: „Rechner“, „Bestzeiten“ und „Hilfe“ (auf großen Bildschirmen nebeneinander)
- Zehntelsekunden bis 3000 m: Zielzeit, 400-m-Runde und Zwischenzeiten, Eingabe mit Komma
- Pauls Bestzeiten mit Foto und Pace, antippbar, per Knopf neu ladbar, und Vergleich mit der aktuellen Zeit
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
