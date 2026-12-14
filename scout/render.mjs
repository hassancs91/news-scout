// Fill the fixed page template with this run's real data and open it.
// Usage: node scout/render.mjs [--no-open]
// Inputs:  runs/latest/judged.json    (from jev.mjs)
//          runs/latest/decisions.json (written by Claude, see .claude/skills/scout/SKILL.md)
// Output:  runs/latest/index.html, plus a copy in runs/<timestamp>/
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const DIR = "runs/latest";
// Test options: --decisions <file> uses another decisions file, --out <file> writes there (no archive).
const opt = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const DECISIONS = opt("--decisions") || `${DIR}/decisions.json`;
const OUT = opt("--out");
const judged = JSON.parse(readFileSync(`${DIR}/judged.json`, "utf8"));
const decided = JSON.parse(readFileSync(DECISIONS, "utf8"));
const byId = Object.fromEntries(judged.posts.map((p) => [p.id, p]));
const fail = (m) => { console.error(`decisions.json: ${m}`); process.exit(1); };

// Check Claude's decisions against Jev's output.
const decisions = decided.decisions || {};
for (const p of judged.posts.filter((p) => p.jev === "unsure")) {
  const d = decisions[p.id];
  if (!d || typeof d.pick !== "boolean" || !d.note) fail(`missing decision {pick, note} for not sure post ${p.id}`);
}
for (const id of Object.keys(decisions)) {
  if (byId[id]?.jev !== "unsure") fail(`${id} is not a not sure post`);
}
const picks = decided.picks || [];
if (picks.length > 5) fail(`${picks.length} picks, the maximum is 5`);
for (const pk of picks) {
  const p = byId[pk.id];
  if (!p) fail(`unknown pick ${pk.id}`);
  if (!pk.why) fail(`pick ${pk.id} has no "why"`);
  if (pk.read !== true) fail(`pick ${pk.id} is not marked "read": true. Open its own page and read it, or drop the pick`);
  const ok = p.jev === "yes" || decisions[pk.id]?.pick === true;
  if (!ok) fail(`pick ${pk.id} was neither a Jev yes nor a Claude yes`);
}
if (new Set(picks.map((p) => p.id)).size !== picks.length) fail("duplicate picks");

const data = { ...judged, generatedAt: new Date().toISOString(), decisions, picks };
// Safe to embed inside <script type="application/json">.
const BS = String.fromCharCode(92); // backslash
const json = JSON.stringify(data).split("<").join(BS + "u003c")
  .split(String.fromCharCode(0x2028)).join(BS + "u2028").split(String.fromCharCode(0x2029)).join(BS + "u2029");
const html = readFileSync("scout/template.html", "utf8").replace("__SCOUT_DATA__", () => json);

if (OUT) {
  writeFileSync(OUT, html);
  console.log(`Test page: ${resolve(OUT)}`);
  process.exit(0);
}
writeFileSync(`${DIR}/index.html`, html);
const stamp = judged.fetchedAt.slice(0, 16).replace(/[:T]/g, "-");
const archive = `runs/${stamp}`;
mkdirSync(archive, { recursive: true });
for (const f of ["posts.json", "judged.json", "decisions.json", "index.html"]) copyFileSync(`${DIR}/${f}`, `${archive}/${f}`);

const page = resolve(`${DIR}/index.html`);
console.log(`Page: ${page}`);
console.log(`Archived in ${archive}/`);

if (!process.argv.includes("--no-open")) {
  const [cmd, args] =
    process.platform === "win32" ? ["cmd", ["/c", "start", "", page]] :
    process.platform === "darwin" ? ["open", [page]] : ["xdg-open", [page]];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
}
