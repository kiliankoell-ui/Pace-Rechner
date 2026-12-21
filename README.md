# Pace-Rechner · Eintracht Hildesheim

Pace-, Zwischenzeiten- und Intervall-Rechner mit Intervall-Timer für die Laufgruppe von Eintracht Hildesheim.
Läuft als installierbare Web-App (PWA), auch offline.

**App öffnen:** https://kiliankoell-ui.github.io/Pace-Rechner/

## Installieren

- **iPhone (Safari):** Seite öffnen → „Teilen“ → „Zum Home-Bildschirm“
- **Android (Chrome):** Seite öffnen → „Als App installieren“ oder Menü → „App installieren“

## Entwicklung

Reine statische Seite ohne Build-Schritt: `index.html`, `manifest.webmanifest`, `sw.js`, `assets/`.
Lokal testen: `python3 -m http.server` und http://localhost:8000 öffnen.
Bei Änderungen an App-Dateien `CACHE_VERSION` in `sw.js` erhöhen, damit installierte Apps das Update laden.
