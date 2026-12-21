# Pace-Rechner · Eintracht Hildesheim

Rechner für Pace, Zielzeiten und Zwischenzeiten für die Laufgruppe von Eintracht Hildesheim.
Läuft als installierbare Web-App (PWA), auch offline.

**App öffnen:** https://kiliankoell-ui.github.io/Pace-Rechner/

## Funktionen

Diese Liste muss bei jedem Umbau vollständig erhalten bleiben:

- Pace einstellen: Rad ziehen, Sprungtasten ±1, ±5, ±10 Sekunden (Halten läuft weiter), direkte Eingabe
- Zielzeit einstellen: Sprungtasten (bis 3000 m ±1, ±5, ±10 Sekunden, darüber ±0:10, ±1:00, ±5:00; Halten läuft weiter), direkte Eingabe
- Direkte Eingabe auch für 400-m-Runde, km/h und Sekunden pro km
- Distanzen von 400 m bis Marathon und eigene Strecke
- Zwischenzeiten: bis 1000 m alle 100 m, bis 3000 m Runden und volle Kilometer, danach Kilometer
- Pauls Bestzeiten mit Pace, antippbar, und Vergleich mit der aktuellen Zeit
- Zielzeiten für 5 km, 10 km, Halbmarathon und Marathon bei gleicher Pace
- Sprüche passend zu Tempo und Distanz
- Werte kopieren, letzte Eingabe merken, offline nutzen, als App installieren

## Installieren

- **iPhone (Safari):** Seite öffnen → „Teilen“ → „Zum Home-Bildschirm“
- **Android (Chrome):** Seite öffnen → „Als App installieren“ oder Menü → „App installieren“

## Entwicklung

Reine statische Seite ohne Build-Schritt: `index.html`, `manifest.webmanifest`, `sw.js`, `assets/`.
Lokal testen: `python3 -m http.server` und http://localhost:8000 öffnen.
Bei Änderungen an App-Dateien `CACHE_VERSION` in `sw.js` erhöhen, damit installierte Apps das Update laden.
