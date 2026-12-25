"""Gleicht bestzeiten.json mit dem öffentlichen Profil auf ladv.de ab.

Aufruf: python3 tools/bestzeiten.py [gespeicherte-seite.html]
Läuft täglich über .github/workflows/bestzeiten.yml.
"""
import datetime
import html
import json
import os
import pathlib
import re
import sys
import urllib.request

# Die Profiladresse enthält den vollen Namen und steht deshalb nur im GitHub-Secret
URL = os.environ.get("LADV_PROFIL_URL", "").strip()
DATEI = pathlib.Path(__file__).resolve().parent.parent / "bestzeiten.json"
# Name in der App: Name bei ladv.de
DISZIPLINEN = {
    "400 m": r"400 m",
    "800 m": r"800 m",
    "1500 m": r"1\.500 m",
    "3000 m": r"3\.000 m",
    "2000 m Hindernis": r"2\.000 m Hindernis 0,838 m",
    "5 km Straße": r"5 km Straße",
    "10 km Straße": r"10 km Straße",
}
EINTRAG = re.compile(
    r'<span class="badge[^"]*">(?P<zeit>.*?)</span>\s*<h4>(?P<name>.*?)</h4>\s*'
    r"<div>(?P<ort>.*?),\s*den\s*\d\d\.\d\d\.(?P<jahr>\d{4})", re.S)


def sekunden(zeit):
    minuten, sek = zeit.split(":")
    return int(minuten) * 60 + float(sek.replace(",", "."))


def sauber(text):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", text)).split())


def lies(seite):
    """Liefert {Name bei ladv: (Zeit, Ort und Jahr)} aus dem Block der Bestleistungen."""
    teile = seite.split("Persönliche Bestleistungen", 1)
    if len(teile) < 2:
        raise SystemExit("Block mit den Bestleistungen nicht gefunden, hat sich ladv.de geändert?")
    block = teile[1].split("card-header", 1)[0]
    werte = {}
    for m in EINTRAG.finditer(block):
        zeit = sauber(m["zeit"])
        if re.fullmatch(r"\d{2},\d{1,2}", zeit):
            zeit = "0:" + zeit
        if not re.fullmatch(r"\d{1,2}:\d{2}(,\d{1,2})?", zeit):
            continue
        ort = re.sub(r"\s*\(.*?\)|/[A-Z]{3}$", "", sauber(m["ort"])).strip()
        werte[sauber(m["name"])] = (zeit, f"{ort} {m['jahr']}")
    return werte


def main():
    if len(sys.argv) > 1:
        seite = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
    elif not URL:
        print("::warning::Secret LADV_PROFIL_URL fehlt, Bestzeiten werden nicht abgeglichen")
        return
    elif not URL.startswith("https://ladv.de/"):
        raise SystemExit("LADV_PROFIL_URL muss mit https://ladv.de/ beginnen")
    else:
        anfrage = urllib.request.Request(URL, headers={"User-Agent": "Pace-Rechner Bestzeiten-Abgleich (1x taeglich)"})
        with urllib.request.urlopen(anfrage, timeout=30) as antwort:
            seite = antwort.read().decode("utf-8")

    gefunden = lies(seite)
    daten = json.loads(DATEI.read_text(encoding="utf-8"))
    geaendert = False
    treffer = 0
    for pb in daten["bestzeiten"]:
        muster = DISZIPLINEN[pb["name"]]
        neu = next((wert for name, wert in gefunden.items() if re.fullmatch(muster, name)), None)
        if neu is None:
            print(f"{pb['name']}: nicht im Profil, bleibt {pb['time']}")
            continue
        treffer += 1
        zeit, ort = neu
        if sekunden(zeit) == sekunden(pb["time"]):
            continue  # Ort nicht anfassen, er kann von Hand ergänzt sein
        if not 0.85 < sekunden(zeit) / sekunden(pb["time"]) < 1.15:
            raise SystemExit(f"{pb['name']}: {zeit} statt {pb['time']} ist unplausibel, bitte prüfen")
        print(f"{pb['name']}: {pb['time']} -> {zeit} ({ort})")
        pb["time"], pb["place"] = zeit, ort
        geaendert = True
    if treffer < 4:
        raise SystemExit(f"Nur {treffer} Bestzeiten gefunden, hat sich ladv.de geändert?")

    # Ohne neue Zeit nur einmal pro Woche den Stand erneuern
    heute = datetime.date.today()
    if geaendert or (heute - datetime.date.fromisoformat(daten["stand"])).days >= 7:
        daten["stand"] = heute.isoformat()
        zeilen = ",\n".join("    " + json.dumps(pb, ensure_ascii=False) for pb in daten["bestzeiten"])
        DATEI.write_text(f'{{\n  "stand": "{daten["stand"]}",\n  "bestzeiten": [\n{zeilen}\n  ]\n}}\n', encoding="utf-8")
    print(f"{treffer} Bestzeiten geprüft, {'neue Zeit übernommen' if geaendert else 'keine Änderung'}")


if __name__ == "__main__":
    main()
