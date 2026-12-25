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

const PRIVATE = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};

const clean = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");

function readCodes() {
  return (process.env.ZUGANGSCODES || "")
    .split(/[,;\n]/)
    .map((entry) => clean(entry.slice(entry.lastIndexOf(":") + 1)))
    .filter((code) => code.length >= MIN_LENGTH); // zu kurze Codes gelten nicht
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
  if (!(await isValid(proof))) {
    await new Promise((done) => setTimeout(done, 800)); // bremst Ausprobieren
    return gate("Der Code stimmt nicht. Prüf ihn und versuch es noch mal.");
  }
  return new Response(null, {
    status: 303,
    headers: { ...PRIVATE, Location: "/", "Set-Cookie": cookieFor(proof), "Cache-Control": "no-store" }
  });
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
    return pass(page ? { "Set-Cookie": cookieFor(proof) } : {});
  }
  if (page) return gate();
  return new Response("Kein Zugang", { status: 401, headers: { ...PRIVATE, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
