// Erzeugt neue Zugangscodes: node tools/zugangscode.js Max Lena
// Die Ausgabe gehört in die Umgebungsvariable ZUGANGSCODES bei Vercel, nie ins Repo.
const { randomInt } = require("crypto");

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ohne I, O, 0 und 1, die verwechselt man
const block = () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
const names = process.argv.slice(2);

console.log((names.length ? names : ["Name"]).map((name) => `${name}: ${block()}-${block()}-${block()}`).join(", "));
