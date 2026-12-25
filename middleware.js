// Zugangsschutz auf Vercel: Läuft vor jeder Anfrage. Ohne gültigen Code gibt es nur die Eingabeseite.
// Die Codes stehen in der Umgebungsvariable ZUGANGSCODES, nie im Repo, zum Beispiel:
//   Paul: ABCD-EFGH-JKLM, Max: NPQR-STUV-WXYZ
// Einen Code entfernen und neu deployen sperrt genau diese Person.

const COOKIE = "zugang";
const MAX_AGE = 400 * 24 * 60 * 60; // länger erlauben Browser nicht, jeder Besuch verlängert
const MIN_LENGTH = 12;

// iOS holt Symbol und Startbild beim Hinzufügen zum Home-Bildschirm womöglich ohne Cookie.
// Darauf ist nur das Vereinslogo zu sehen.
const OPEN = /^\/assets\/(apple-touch-icon|logo-192|logo-512|icon-maskable-512|start\/\d+x\d+-(hell|dunkel))\.png$/;

// Der tägliche Abgleich schreibt die Bestzeiten auf den Branch main. Solange das Repo öffentlich ist,
// kommen sie frisch von dort, sonst gilt die mit veröffentlichte Datei.
const BESTS = "https://raw.githubusercontent.com/kiliankoell-ui/Pace-Rechner/main/bestzeiten.json";

const PRIVATE = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  // Die Seite darf nur Eigenes laden und nur mit dem eigenen Server sprechen
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
};

const clean = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");

function readCodes() {
  return (process.env.ZUGANGSCODES || "")
    .split(/[,;\n]/)
    .map((entry) => {
      const cut = entry.lastIndexOf(":");
      return { name: entry.slice(0, Math.max(cut, 0)).trim().toLowerCase(), code: clean(entry.slice(cut + 1)) };
    })
    .filter(({ code }) => code.length >= MIN_LENGTH); // zu kurze Codes gelten nicht
}

// Im Cookie steht nie der Code selbst, nur ein daraus berechneter Nachweis
async function proofOf(code) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", bytes.encode(code), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sign = await crypto.subtle.sign("HMAC", key, bytes.encode("pace-rechner-zugang-v1"));
  return [...new Uint8Array(sign)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Vergleicht immer alle Zeichen, damit die Dauer nichts verrät
function same(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return diff === 0;
}

// Wem der Code gehört, null bei ungültigem Nachweis
async function findPerson(proof) {
  let person = null;
  for (const entry of readCodes()) {
    if (same(proof, await proofOf(entry.code))) person = entry;
  }
  return person;
}

const cookieFor = (proof) => `${COOKIE}=${proof}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;

// Für die Seite lesbar: Bei Pauls Code zeigt sie gleich sein Profil. Schützt nichts, ist nur Bedienhilfe.
const whoCookie = (person) => `wer=${person.name === "paul" ? "paul" : ""}; Path=/; Max-Age=${person.name === "paul" ? MAX_AGE : 0}; Secure; SameSite=Lax`;

const setCookies = (response, person, proof) => {
  response.headers.append("Set-Cookie", cookieFor(proof));
  response.headers.append("Set-Cookie", whoCookie(person));
  return response;
};

function readCookie(request) {
  const found = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`));
  return found ? found[1] : "";
}

function gate(message = "") {
  return new Response(`<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>Zugang</title>
<style>
:root { color-scheme: light dark; --page: #ffffff; --ink: #000000; --soft: #63686a; --field: #eef1ef; --red: #c62218; }
@media (prefers-color-scheme: dark) { :root { --page: #000000; --ink: #ffffff; --soft: #a0a6a3; --field: #1b1f1d; --red: #ff6961; } }
* { box-sizing: border-box; margin: 0; }
body { min-height: 100dvh; display: grid; align-items: center; padding: 24px 24px 20dvh; background: var(--page); color: var(--ink); font: 400 17px/1.4 -apple-system, BlinkMacSystemFont, system-ui, sans-serif; }
form { width: 100%; max-width: 353px; margin: 0 auto; }
label { display: block; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }
p { margin-top: 6px; color: var(--soft); }
p.error { color: var(--red); }
input { width: 100%; height: 56px; margin-top: 20px; padding: 0 16px; border: 0; border-radius: 16px; background: var(--field); color: var(--ink); font: 600 20px/1 ui-monospace, Menlo, monospace; }
button { width: 100%; height: 54px; margin-top: 12px; border: 0; border-radius: 27px; background: var(--ink); color: var(--page); font: inherit; font-weight: 600; }
:focus-visible { outline: 3px solid var(--soft); outline-offset: 2px; }
</style>
</head>
<body>
<form method="post" action="/zugang">
<label for="code">Zugangscode</label>
${message ? `<p class="error" id="info" role="alert">${message}</p>` : `<p id="info">Gib den Code ein, den du bekommen hast.</p>`}
<input id="code" name="code" required maxlength="60" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-describedby="info">
<button>Weiter</button>
</form>
</body>
</html>`, {
    status: 401,
    headers: { ...PRIVATE, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

async function login(request) {
  let code = "";
  try {
    if (Number(request.headers.get("content-length") || 0) < 2000) code = clean((await request.formData()).get("code") || "");
  } catch (_) { /* unlesbare Eingabe zählt als falscher Code */ }
  const proof = code ? await proofOf(code) : "";
  const person = await findPerson(proof);
  if (!person) {
    await new Promise((done) => setTimeout(done, 800)); // bremst Ausprobieren
    return gate("Der Code stimmt nicht. Prüf ihn und versuch es noch mal.");
  }
  return setCookies(new Response(null, {
    status: 303,
    headers: { ...PRIVATE, Location: "/", "Cache-Control": "no-store" }
  }), person, proof);
}

async function freshBests() {
  try {
    const res = await fetch(BESTS, { signal: AbortSignal.timeout(2500) });
    const data = res.ok ? await res.json() : null;
    if (!data || !Array.isArray(data.bestzeiten) || !data.bestzeiten.length) return null;
    return new Response(JSON.stringify(data), { headers: { ...PRIVATE, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (_) {
    return null;
  }
}

// ---------- Bestzeiten aus einem öffentlichen ladv-Profil ----------
const LADV_PROFILE = /^https:\/\/ladv\.de\/leistungsdatenbank\/athletenprofil\/(\d{1,9})\/([^/\\?#\s]{1,120}?)\.htm$/;
const LADV_ENTRY = /<span class="badge[^"]*">([\s\S]*?)<\/span>\s*<h4>([\s\S]*?)<\/h4>\s*<div>([\s\S]*?),\s*den\s*\d\d\.\d\d\.(\d{4})/g;
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", eacute: "é" };

const plain = (html) => html.replace(/<[^>]+>/g, " ")
  .replace(/&(?:#(\d{1,6})|#x([0-9a-f]{1,5})|(\w+));/gi, (all, dec, hex, name) => (name ? ENTITIES[name] ?? all : String.fromCodePoint(Math.min(0x10ffff, parseInt(dec || hex, dec ? 10 : 16)))))
  .replace(/\s+/g, " ").trim();

// Für den Namensvergleich: ohne Akzente, Groß- und Kleinschreibung und Satzzeichen
const words = (text) => text.toLowerCase().replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(Boolean);

// „1.500 m“, „5 km Straße“, „2.000 m Hindernis 0,838 m“, „Halbmarathon“. Hürden, Staffeln usw. zählen nicht.
function readDiscipline(name) {
  if (/^Halbmarathon( Straße)?$/i.test(name)) return { name: "Halbmarathon", meters: 21097.5 };
  if (/^Marathon( Straße)?$/i.test(name)) return { name: "Marathon", meters: 42195 };
  const track = /^(\d{1,2}\.?\d{3}|\d{2,3}) m( Hindernis\b.*)?$/.exec(name);
  if (track) {
    const meters = Number(track[1].replace(".", ""));
    return track[2] ? { name: `${meters} m Hindernis`, meters, steeple: true } : { name: `${meters} m`, meters };
  }
  const road = /^(\d{1,2}(?:,\d{1,3})?) km( Straße)?$/.exec(name);
  return road ? { name, meters: Math.round(Number(road[1].replace(",", ".")) * 1000) } : null;
}

export function readLadv(page) {
  const [, rest = ""] = page.split("Persönliche Bestleistungen");
  const best = new Map();
  for (const [, mark, event, where, year] of rest.split("card-header")[0].matchAll(LADV_ENTRY)) {
    const discipline = readDiscipline(plain(event));
    let time = plain(mark);
    if (/^\d{1,2},\d{1,2}$/.test(time)) time = `0:${time.padStart(5, "0")}`;
    const parts = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2}(?:,\d{1,2})?)$/.exec(time);
    if (!discipline || !parts || discipline.meters < 50 || discipline.meters > 50000) continue;
    const sec = Number(parts[1] || 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3].replace(",", "."));
    const pace = (sec / discipline.meters) * 1000;
    if (pace < 90 || pace > 1200) continue; // so weit reicht der Rechner
    const old = best.get(discipline.name);
    if (old && old.sec <= sec) continue;
    const place = plain(where).replace(/\s*\(.*?\)|\/[A-Z]{3}$/g, "").trim() || "ladv.de";
    best.set(discipline.name, { sec, entry: { ...discipline, time, place: `${place} ${year}` } });
  }
  return [...best.values()].map(({ entry }) => entry).sort((a, b) => a.meters - b.meters);
}

const answer = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...PRIVATE, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

async function readInput(request) {
  try {
    if (Number(request.headers.get("content-length") || 0) < 2000) return (await request.json()) || {};
  } catch (_) { /* unlesbare Eingabe gilt als leer */ }
  return {};
}

// Passende ladv-Profile aus den Suchergebnissen, jedes nur einmal
function ladvHits(results, first, family) {
  const found = new Map();
  for (const { url, title } of Array.isArray(results) ? results : []) {
    const hit = /^https?:\/\/(?:www\.)?ladv\.de\/leistungsdatenbank\/athletenprofil\/(\d{1,9})\/([^/\\?#\s]{1,120}?)\.html?(?:[?#]|$)/i.exec(String(url));
    if (!hit || found.has(hit[1])) continue;
    let label = hit[2];
    try { label = decodeURIComponent(label); } catch (_) { /* dann eben so */ }
    const known = words(label);
    if (![first[0], ...family].every((word) => known.includes(word))) continue;
    // Titel der Seite: „Vorname Nachname - Verein“
    const [, club = ""] = / - ([^|]{2,60})/.exec(plain(String(title || ""))) || [];
    found.set(hit[1], {
      profil: `https://ladv.de/leistungsdatenbank/athletenprofil/${hit[1]}/${hit[2]}.htm`,
      name: label.replace(/-/g, " "), verein: club.replace(/ - LADV.*$/i, "").trim()
    });
  }
  return [...found.values()];
}

// Sucht ladv-Profile zu Vor- und Nachname über den Suchdienst Tavily. Die Auswahl trifft der Nutzer.
async function ladvSearch(request) {
  const input = await readInput(request);
  const clean = (value, max) => String(value || "").replace(/["\s]+/g, " ").trim().slice(0, max);
  const [name, last] = [clean(input.name, 16), clean(input.last, 30)];
  const [first, family] = [words(name), words(last)];
  if (!first.length || !family.length) return answer({ fehler: "name" }, 400);
  if (!process.env.TAVILY_API_KEY) return answer({ fehler: "suche" }, 503);
  // Erst nur auf ladv.de, dann im ganzen Web. „basic“ fand im Test keine Profile.
  const tries = [
    { query: `${name} ${last} Athletenprofil Persönliche Bestleistungen`, include_domains: ["ladv.de"], search_depth: "advanced" },
    { query: `"${name} ${last}" ladv.de Leistungsdatenbank Athletenprofil`, search_depth: "advanced" }
  ];
  let reached = false;
  for (const [i, attempt] of tries.entries()) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST", signal: AbortSignal.timeout(8000),
        headers: { Authorization: `Bearer ${process.env.TAVILY_API_KEY.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ...attempt, max_results: 20 })
      });
      if (!res.ok) {
        console.error(`Tavily ${i + 1}: Status ${res.status}`);
        continue;
      }
      reached = true;
      const { results } = await res.json();
      const hits = ladvHits(results, first, family);
      // Nur Zahlen ins Protokoll, keine Namen
      const urls = (Array.isArray(results) ? results : []).map(({ url }) => String(url));
      console.log(`Tavily ${i + 1}: ${urls.length} Ergebnisse, ${urls.filter((url) => url.includes("ladv.de")).length} ladv, ${urls.filter((url) => url.includes("/athletenprofil/")).length} Profile, ${hits.length} passend`);
      if (hits.length) return answer({ profile: hits.slice(0, 6) });
    } catch (_) {
      console.error(`Tavily ${i + 1}: keine Antwort`);
    }
  }
  return reached ? answer({ profile: [] }) : answer({ fehler: "suche" }, 502);
}

async function ladvBests(request) {
  const input = await readInput(request);
  const profile = LADV_PROFILE.exec(String(input.profil || ""));
  if (!profile) return answer({ fehler: "adresse" }, 400);
  const [first, last] = [words(String(input.name || "")), words(String(input.last || ""))];
  if (!first.length || !last.length) return answer({ fehler: "name" }, 400);
  let page = "";
  try {
    const res = await fetch(profile[0], {
      redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "User-Agent": "Pace-Rechner Bestzeiten-Abgleich (auf Wunsch des Athleten)" }
    });
    if (!res.ok) return answer({ fehler: "laden" }, 502);
    page = await res.text();
  } catch (_) {
    return answer({ fehler: "laden" }, 502);
  }
  // Der Titel der Seite nennt den Athleten
  const title = words(plain((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(page) || [])[1] || ""));
  if (![first[0], ...last].every((word) => title.includes(word))) return answer({ fehler: "name" }, 409);
  const bestzeiten = readLadv(page);
  if (!bestzeiten.length) return answer({ fehler: "leer" }, 404);
  return answer({ stand: new Date().toISOString().slice(0, 10), bestzeiten });
}

export default async function middleware(request) {
  const { pathname } = new URL(request.url);
  const pass = () => new Response(null, { headers: { ...PRIVATE, "x-middleware-next": "1" } });

  if (OPEN.test(pathname)) return pass();
  if (pathname === "/zugang" && request.method === "POST") return login(request);

  const proof = readCookie(request);
  const page = (request.headers.get("accept") || "").includes("text/html");
  const person = await findPerson(proof);
  if (person) {
    if (pathname === "/zugang") return new Response(null, { status: 303, headers: { ...PRIVATE, Location: "/" } });
    if (pathname === "/profil-suche" && request.method === "POST") return ladvSearch(request);
    if (pathname === "/profil-bestzeiten" && request.method === "POST") return ladvBests(request);
    if (pathname === "/bestzeiten.json") return (await freshBests()) || pass();
    return page ? setCookies(pass(), person, proof) : pass();
  }
  if (page) return gate();
  return new Response("Kein Zugang", { status: 401, headers: { ...PRIVATE, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
