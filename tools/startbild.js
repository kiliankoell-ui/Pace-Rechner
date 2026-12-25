// Macht die Startbilder fürs iPhone neu: node tools/startbild.js
// Jede Größe braucht eine passende Zeile in index.html (apple-touch-startup-image).
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const ASSETS = path.join(__dirname, "..", "assets");
const SIZES = [[393, 852], [390, 844], [402, 874], [430, 932]]; // 393 × 852 ist das iPhone 15
const COLORS = { hell: "#00853f", dunkel: "#006e36" }; // wie --green in index.html

(async () => {
  const logo = fs.readFileSync(path.join(ASSETS, "logo-512.png")).toString("base64");
  fs.mkdirSync(path.join(ASSETS, "start"), { recursive: true });
  const browser = await chromium.launch();
  for (const [width, height] of SIZES) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 3 });
    for (const [name, color] of Object.entries(COLORS)) {
      await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:${color}"><img width="136" src="data:image/png;base64,${logo}">`);
      await page.evaluate(() => document.querySelector("img").decode());
      await page.screenshot({ path: path.join(ASSETS, "start", `${width}x${height}-${name}.png`) });
    }
    await page.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
