// Zugangsschutz auf Vercel: Läuft vor jeder Anfrage. Ohne gültigen Code gibt es nur die Eingabeseite.
// Die Codes stehen in der Umgebungsvariable ZUGANGSCODES, nie im Repo, zum Beispiel:
//   Max: ABCD-EFGH-JKLM, Lena: NPQR-STUV-WXYZ
// Einen Code entfernen und neu deployen sperrt genau diese Person.

const COOKIE = "zugang";
const MAX_AGE = 400 * 24 * 60 * 60; // länger erlauben Browser nicht, jeder Besuch verlängert
const MIN_LENGTH = 12;

// iOS holt Symbol und Startbild beim Hinzufügen zum Home-Bildschirm womöglich ohne Cookie.
// Darauf ist nur das Vereinslogo zu sehen.
const OPEN = /^\/assets\/(apple-touch-icon|logo-192|logo-512|icon-maskable-512|start\/\d+x\d+-(hell|dunkel))\.png$/;

const PRIVATE = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  // Die Seite darf nur Eigenes laden und nur mit dem eigenen Server sprechen
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
};

const isTest = (request) => /-test\./.test(new URL(request.url).hostname);
const clean = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");

function readCodes() {
  return (process.env.ZUGANGSCODES || "")
    .split(/[,;\n]/)
    .map((entry) => clean(entry.slice(entry.lastIndexOf(":") + 1)))
    .filter((code) => code.length >= MIN_LENGTH); // zu kurze Codes gelten nicht
}

async function derive(secret, purpose) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", bytes.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes.encode(purpose)));
}

const hex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

// Im Cookie steht nie der Code selbst, nur ein daraus berechneter Nachweis
const proofOf = async (code) => hex(await derive(code, "pace-rechner-zugang-v1"));

// Vergleicht immer alle Zeichen, damit die Dauer nichts verrät
function same(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return diff === 0;
}

async function isValid(proof) {
  let ok = false;
  for (const code of readCodes()) {
    if (same(proof, await proofOf(code))) ok = true;
  }
  return ok;
}

const cookieFor = (proof) => `${COOKIE}=${proof}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`;

function readCookie(request) {
  const found = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`));
  return found ? found[1] : "";
}

function gate(message = "", test = false) {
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
<label for="code">Zugangscode${test ? " (Testversion)" : ""}</label>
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
  if (!(await isValid(proof))) {
    await new Promise((done) => setTimeout(done, 800)); // bremst Ausprobieren
    return gate("Der Code stimmt nicht. Prüf ihn und versuch es noch mal.", isTest(request));
  }
  return new Response(null, {
    status: 303,
    headers: { ...PRIVATE, Location: "/", "Set-Cookie": cookieFor(proof), "Cache-Control": "no-store" }
  });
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

// Kostenlos sind 1000 Tavily-Punkte im Monat, eine Suche hier kostet 2 bis 4. Bei 900 ist Schluss,
// auch wenn im Tavily-Konto ein größerer oder bezahlter Tarif eingestellt ist.
const TAVILY_STOP = 900;

async function searchAllowed(headers) {
  try {
    const res = await fetch("https://api.tavily.com/usage", { headers, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const { account, key } = await res.json();
    const used = Math.max(Number(account?.plan_usage) || 0, Number(key?.usage) || 0) + (Number(account?.paygo_usage) || 0);
    console.log(`Tavily: ${used} von ${TAVILY_STOP} Punkten verbraucht`);
    return used + 4 <= TAVILY_STOP;
  } catch (err) {
    // Der Stand ist nur 10-mal in 10 Minuten abrufbar. Die 100 Punkte Abstand fangen das auf.
    console.error(`Tavily-Verbrauch unbekannt: ${err.message}`);
    return true;
  }
}

// Sucht ladv-Profile zu Vor- und Nachname über den Suchdienst Tavily. Die Auswahl trifft der Nutzer.
async function ladvSearch(request) {
  const input = await readInput(request);
  const clean = (value, max) => String(value || "").replace(/["\s]+/g, " ").trim().slice(0, max);
  const [name, last] = [clean(input.name, 16), clean(input.last, 30)];
  const [first, family] = [words(name), words(last)];
  if (!first.length || !family.length) return answer({ fehler: "name" }, 400);
  if (!process.env.TAVILY_API_KEY) return answer({ fehler: "suche" }, 503);
  const auth = { Authorization: `Bearer ${process.env.TAVILY_API_KEY.trim()}` };
  if (!(await searchAllowed(auth))) return answer({ fehler: "kontingent" }, 429);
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
        headers: { ...auth, "Content-Type": "application/json" },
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

// ---------- Profil auf allen Geräten mit demselben Code ----------
// Je Code eine verschlüsselte Datei im nicht öffentlichen Vercel Blob Store. Dateiname und Schlüssel
// werden aus dem Zugang berechnet, ohne gültigen Code ist die Datei unlesbar.
const BLOB_API = "https://vercel.com/api/blob";
const PROFILE_LIMIT = 1500000; // Zeichen, das Foto ist als Text dabei
const JPEG = /^data:image\/jpeg;base64,[\w+/=]+$/;
const BEST_TIME = /^(?:\d{1,2}:)?\d{1,2}:\d{2}(?:,\d{1,2})?$/;

function blobRequest(path, method, headers = {}, body = undefined) {
  const token = (process.env.BLOB_READ_WRITE_TOKEN || "").trim();
  const store = token.split("_")[3] || "";
  const url = path.startsWith("/") ? BLOB_API + path : `https://${store}.private.blob.vercel-storage.com/${path}?cache=0`;
  const api = path.startsWith("/") ? { "x-api-version": "13", "x-vercel-blob-store-id": store } : {};
  return fetch(url, {
    method, body, cache: "no-store", signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${token}`, ...api, ...headers }
  });
}

// Nur bekannte Felder in erlaubter Form, sonst null
function readProfile(input) {
  if (!input || typeof input !== "object" || !Array.isArray(input.bests) || input.bests.length > 300) return null;
  const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
  const moment = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0);
  const list = (value) => (Array.isArray(value) ? value.slice(0, 400) : []);
  const timed = (b) => b && b.meters >= 50 && b.meters <= 50000 && BEST_TIME.test(b.time);
  const times = (value) => list(value).filter((b) => timed(b) || (b && b.meters >= 50 && b.meters <= 50000 && b.time === null))
    .map((b) => ({ meters: Number(b.meters), time: b.time, at: moment(b.at) }));
  const race = timed(input.race) && /^20\d\d-\d\d-\d\d$/.test(input.race.day)
    ? { name: text(input.race.name, 40), day: input.race.day, meters: Number(input.race.meters), time: input.race.time, at: moment(input.race.at) }
    : { name: "", day: "", meters: 0, time: "", at: moment(input.race?.at) };
  return {
    name: text(input.name, 16), last: text(input.last, 30),
    ladv: LADV_PROFILE.test(input.ladv) ? input.ladv : "",
    photo: typeof input.photo === "string" && JPEG.test(input.photo) ? input.photo : "",
    bests: times(input.bests), goals: times(input.goals), race,
    log: list(input.log).filter(timed).map((b) => ({ meters: Number(b.meters), time: b.time, src: text(b.src, 9), note: text(b.note, 60), at: moment(b.at), off: b.off === true })),
    at: { person: moment(input.at?.person), photo: moment(input.at?.photo) }
  };
}

async function profileStore(request, proof) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return answer({ fehler: "ablage" }, 503);
  let input = null;
  try {
    if (Number(request.headers.get("content-length") || 0) > PROFILE_LIMIT) return answer({ fehler: "zu gross" }, 413);
    const raw = await request.text();
    if (raw.length > PROFILE_LIMIT) return answer({ fehler: "zu gross" }, 413);
    input = JSON.parse(raw);
  } catch (_) { /* unlesbare Eingabe */ }
  if (!input) return answer({ fehler: "eingabe" }, 400);

  const file = `profile/${hex(await derive(proof, "pace-rechner-ablage-v1"))}`;
  const konto = file.slice(-16); // daran merkt die App, wenn ein anderer Code gilt
  const stand = typeof input.stand === "string" && /^[\w"/+=.-]{1,100}$/.test(input.stand) ? input.stand : "";
  const key = await crypto.subtle.importKey("raw", await derive(proof, "pace-rechner-schluessel-v1"), "AES-GCM", false, ["encrypt", "decrypt"]);
  try {
    if (input.aktion === "laden") {
      const res = await blobRequest(file, "GET");
      if (res.status === 404) return answer({ konto, stand: "", daten: null });
      if (!res.ok) throw new Error(`Laden ${res.status}`);
      const etag = res.headers.get("etag") || "";
      if (etag && etag === stand && input.konto === konto) return answer({ konto, stand, gleich: true });
      const box = new Uint8Array(await res.arrayBuffer());
      const open = await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.slice(0, 12) }, key, box.slice(12));
      return answer({ konto, stand: etag, daten: readProfile(JSON.parse(new TextDecoder().decode(open))) });
    }
    if (input.aktion === "sichern") {
      const daten = readProfile(input.daten);
      if (!daten || !daten.name) return answer({ fehler: "eingabe" }, 400);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(daten))));
      const box = new Uint8Array(12 + sealed.length);
      box.set(iv);
      box.set(sealed, 12);
      // Nur überschreiben, was dieses Gerät schon kennt. Sonst erst laden und zusammenführen.
      const res = await blobRequest(`/?pathname=${encodeURIComponent(file)}`, "PUT", {
        "x-vercel-blob-access": "private", "x-add-random-suffix": "0", "x-content-type": "application/octet-stream",
        "x-allow-overwrite": stand ? "1" : "0", ...(stand ? { "x-if-match": stand } : {})
      }, box);
      const result = await res.json().catch(() => ({}));
      if (res.ok) return answer({ konto, stand: result.etag || "" });
      if (res.status === 412 || /already exists|precondition/i.test(result.error?.message || "")) return answer({ fehler: "neuer" }, 409);
      throw new Error(`Sichern ${res.status} ${result.error?.code || ""}`);
    }
    if (input.aktion === "loeschen") {
      if (input.konto !== konto) return answer({ konto, stand: "" }); // dieses Gerät gehört nicht zum Profil
      const res = await blobRequest("/delete", "POST", { "Content-Type": "application/json" }, JSON.stringify({ urls: [file] }));
      if (!res.ok && res.status !== 404) throw new Error(`Löschen ${res.status}`);
      return answer({ konto, stand: "" });
    }
  } catch (err) {
    console.error(`Profil: ${err.message}`); // ohne Inhalte
    return answer({ fehler: "ablage" }, 502);
  }
  return answer({ fehler: "eingabe" }, 400);
}

export default async function middleware(request) {
  const { pathname } = new URL(request.url);
  const pass = (headers = {}) => new Response(null, { headers: { ...PRIVATE, ...headers, "x-middleware-next": "1" } });

  if (OPEN.test(pathname)) return pass();
  if (pathname === "/zugang" && request.method === "POST") return login(request);

  const proof = readCookie(request);
  const page = (request.headers.get("accept") || "").includes("text/html");
  if (await isValid(proof)) {
    if (pathname === "/zugang") return new Response(null, { status: 303, headers: { ...PRIVATE, Location: "/" } });
    if (pathname === "/profil-suche" && request.method === "POST") return ladvSearch(request);
    if (pathname === "/profil-bestzeiten" && request.method === "POST") return ladvBests(request);
    if (pathname === "/profil" && request.method === "POST") return profileStore(request, proof);
    if (pathname === "/abmelden" && request.method === "POST") {
      const res = answer({ ok: true });
      res.headers.set("Set-Cookie", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
      return res;
    }
    return pass(page ? { "Set-Cookie": cookieFor(proof) } : {});
  }
  if (page) return gate("", isTest(request));
  return new Response("Kein Zugang", { status: 401, headers: { ...PRIVATE, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
