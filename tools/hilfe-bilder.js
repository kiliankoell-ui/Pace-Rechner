// Macht die Bilder der Hilfe neu: node tools/hilfe-bilder.js [Adresse der laufenden App]
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const URL = process.argv[2] || "http://localhost:8000/";
const OUT = path.join(__dirname, "..", "assets", "hilfe");

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, serviceWorkers: "block", reducedMotion: "reduce" });
  await context.addInitScript(() => {
    localStorage.setItem("pace_rechner_neuigkeiten_v1", "9999");
    if (!localStorage.getItem("pace_rechner_profil_v1")) localStorage.setItem("pace_rechner_profil_v1", JSON.stringify({
      name: "Max", last: "Muster", ladv: "https://ladv.de/leistungsdatenbank/athletenprofil/1/Max-Muster.htm",
      ladvData: { stand: "2026-12-25", geladen: Date.now(), bestzeiten: [
        { name: "400 m", meters: 400, time: "0:52,40", place: "Celle 2026" },
        { name: "800 m", meters: 800, time: "1:55,10", place: "Göttingen 2026" },
        { name: "1500 m", meters: 1500, time: "4:02,30", place: "Lingen 2025" }
      ] }
    }));
    navigator.canShare = () => true;
  });
  const page = await context.newPage();
  await page.goto(URL);
  await page.waitForTimeout(600);

  const set = (distance, goal) => page.evaluate(([d, g]) => {
    state.distance = d;
    setPace((g / d) * 1000);
    $("quip").textContent = "Das tut nur bis zum Ziel weh.";
  }, [distance, goal]);

  // Schneidet von „from“ bis „to“ aus und klebt Nummern an die Elemente: [Selektor, x, y] als Anteil der Fläche
  async function shot(name, from, to, marks, pad = 12, start = 1) {
    const clip = await page.evaluate(([a, b, list, space, first]) => {
      document.activeElement.blur();
      const host = document.querySelector("dialog[open]") || document.body;
      list.forEach(([selector, x, y], i) => {
        const r = document.querySelector(selector).getBoundingClientRect();
        const dot = document.createElement("div");
        dot.className = "mark";
        dot.textContent = i + first;
        dot.style.cssText = `position:fixed;z-index:99;left:${r.left + r.width * x - 14}px;top:${r.top + r.height * y - 14}px;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#c3e234;color:#00421f;font:700 16px/1 Archivo;box-shadow:0 0 0 2px #00421f`;
        host.append(dot);
      });
      const top = document.querySelector(a).getBoundingClientRect().top - space;
      const bottom = document.querySelector(b).getBoundingClientRect().bottom + space;
      return { x: 0, y: Math.max(0, top), width: 393, height: Math.min(innerHeight, bottom) - Math.max(0, top) };
    }, [from, to, marks, pad, start]);
    const png = await page.screenshot({ clip });
    const webp = await page.evaluate(async (src) => {
      document.querySelectorAll(".mark").forEach((m) => m.remove());
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", 0.82).split(",")[1];
    }, `data:image/png;base64,${png.toString("base64")}`);
    fs.writeFileSync(path.join(OUT, `${name}.webp`), Buffer.from(webp, "base64"));
    console.log(name, Math.round(clip.width), Math.round(clip.height));
  }

  await set(5000, 1200);
  await shot("bereiche", "#tabs", "#tabs", [["#tabs button:nth-child(1)", 0.24, 0.3], ["#tabs button:nth-child(2)", 0.24, 0.3], ["#tabs button:nth-child(3)", 0.24, 0.3], ["#tabs button:nth-child(4)", 0.2, 0.3]], 10);
  await shot("teilen", ".top", ".top", [["#shareBtn", 0.5, 1.2], ["#copyBtn", 0.5, 1.2]], 28);
  await set(800, 112.4);
  await shot("strecke", ".distance", ".distance", [["#strip [aria-pressed=true]", 0.02, 0.1], ["#ownBtn", 0.02, 0.1]]);
  await shot("pace", "#paceBtn", "#paceSteps", [["#outPace", 0.93, 0.5], [".pace-sec", 1.08, 0.5], ["#quip", 0.93, 0.3], [".dial", 0.93, 0.2], ["#paceSteps", 0.5, 0.5]], 8);
  await shot("zielzeit", ".values", ".values", [["#outGoal", -0.18, 0.5], ["#goalSteps", 0.5, 0.35], ["[data-edit=lap]", 0.88, 0.5], ["[data-edit=kmh]", 0.88, 0.5]]);

  await page.click("[data-edit=goal]");
  await page.keyboard.type("152,4");
  await shot("eintippen", "#pad", "#pad", [["#padValue", 0.13, 0.5], ['[data-key="00"]', 0.25, 0.5], ["[data-key=back]", 0.2, 0.5], ["#padDone", 0.14, 0.5]], 0);
  await page.click("#padCancel");

  await page.click("#shareBtn");
  await page.waitForTimeout(400);
  await shot("bild", "#share", "#share", [], 0);
  await page.click("#shareClose");

  await set(5000, 1200);
  await page.evaluate(() => scrollTo(0, document.querySelector("#splits").closest("section").getBoundingClientRect().top + scrollY - 80));
  await page.waitForTimeout(400);
  await shot("zwischenzeiten", ".report section.calc", "#others", [["#splits div:nth-child(1) dd", 0.82, 0.5], ["#splits .finish dd", 0.82, 0.5], ["#others", 0.93, -0.25]], 18);

  await set(800, 112.4);
  await page.click('#tabs [data-view="bests"]');
  await page.waitForTimeout(300);
  await shot("bestzeiten", ".bests-head", ".best-row:nth-child(2)", [["#reloadBtn", 0, 0], [".duel", 0.6, 0.5], [".best-row:nth-child(2) b", 0.42, 0.45]], 0);

  // Eigenes Profil mit erfundenem Namen
  await page.evaluate(() => localStorage.setItem("pace_rechner_profil_v1", JSON.stringify({ name: "Max", last: "Muster", bests: [{ meters: 400, time: "0:58,20" }, { meters: 800, time: "2:09,45" }] })));
  await page.reload();
  await page.click('#tabs [data-view="bests"]');
  await set(5000, 1200);
  await page.waitForTimeout(300);
  await shot("eigene", ".best-row:nth-child(1)", ".best-row:nth-child(4)", [[".best-row:nth-child(3) .add", -0.25, 0.5]], 0, 4);
  await page.click('#tabs [data-view="profile"]');
  await page.click("#whoAgain");
  await page.waitForTimeout(300);
  await shot("profil", "#who", "#whoDone", [["#whoName", 0.93, 0.05], ["#photoCrop", 0.98, 0.06], ["#whoDone", 0.94, 0.1]], 0);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
