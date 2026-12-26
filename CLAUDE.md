# Pace-Rechner: Regeln für Änderungen

- **Neue Funktion = Neuigkeit.** Jede neue oder spürbar geänderte Funktion bekommt einen Eintrag in `NEWS`
  (`index.html`, neuester zuerst, `stand` muss steigen). Die App zeigt ihn beim ersten Öffnen nach dem Update
  einmal und erklärt, wo die Funktion sitzt und was man tippt. Kurz und in Alltagssprache.
  Reine Korrekturen und Design-Feinheiten bekommen keinen Eintrag.
- **Hilfe aktuell halten.** Neue oder geänderte Funktionen auch in `HELP` (`index.html`) erklären und die Bilder mit
  `tools/hilfe-bilder.js` neu machen. Die Nummern im Bild müssen zu den Schritten passen.
- **Nichts verlieren.** Die Liste „Funktionen“ in der README muss nach jeder Änderung vollständig gelten.
  Neue Funktionen dort ergänzen.
- **Cache.** Bei jeder Änderung an App-Dateien `CACHE_VERSION` in `sw.js` und `APP_VERSION` in `index.html` gleich erhöhen,
  sonst meldet die App dauernd eine neue Version.
- **Für alle gleich.** Nichts in der App ist auf eine Person zugeschnitten: keine festen Namen, Fotos oder Bestzeiten.
- **Datenschutz.** Das Repo ist öffentlich und Paul minderjährig: nur Vorname, kein Nachname, kein Jahrgang,
  keine Profiladresse. Die Adresse steht nur im Actions-Secret `LADV_PROFIL_URL` (für die alte App auf `main`).
- **Zugang.** Zugangscodes stehen nur in der Vercel-Variable `ZUGANGSCODES`, nie im Repo. Neue Dateien sind durch
  `middleware.js` von selbst geschützt, die Ausnahmeliste `OPEN` nicht erweitern.
- **Erst testen, dann freigeben.** Entwickeln, testen und nur auf der Testversion deployen (Vercel-Projekt `pace-rechner-test`).
  Produktiv (Vercel-Projekt `pace-rechner`) erst nach ausdrücklichem „Go“ des Inhabers, und dann genau die getestete Fassung.
  Ein Push deployt nichts (`vercel.json`), das soll so bleiben.
- Sprache der App: Deutsch, du-Form.
- **Zielgerät iPhone 15**, als App installiert: 393 × 852, oben 59 px und unten 34 px Sicherheitsabstand.
  Der Rechner bis einschließlich 400-m-Runde und km/h muss dort ohne Scrollen über die untere Leiste passen.
