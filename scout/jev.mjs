// Ask Jev (TypeSafe) "worth it for me?" for every post.
// Usage: node scout/jev.mjs [postsFile] [outFile]
// Reads TYPESAFE_API_KEY from .env. Writes each post with p(yes), certainty and verdict.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const IN = process.argv[2] || "runs/latest/posts.json";
const OUT = process.argv[3] || "runs/latest/judged.json";
const MODEL = "jev-latest";
const SURE = 0.7; // below 70% certainty = "not sure", Claude decides
const BATCH = 8;  // posts (questions) per request

if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const KEY = process.env.TYPESAFE_API_KEY;
if (!KEY) { console.error("TYPESAFE_API_KEY missing (put it in .env)"); process.exit(1); }

const ctx = (f) => readFileSync(`context/${f}`, "utf8").replace(/<!--[\s\S]*?-->/g, "").trim();
const state = {
  reader_profile: ctx("who-i-am.md"),
  what_the_reader_is_building: ctx("what-i-am-building.md"),
  what_the_reader_does_not_care_about: ctx("what-i-dont-care-about.md"),
};

const { posts, ...meta } = JSON.parse(readFileSync(IN, "utf8"));

const question = (p) => ({
  type: "noul",
  instructions:
    "Based on the reader's profile, project and dislikes, is this news post worth this reader's limited reading time?\n\n" +
    `Source: ${p.source}\nTitle: ${p.title}\nURL: ${p.url}\n` +
    (p.points != null ? `Hacker News: ${p.points} points, ${p.comments} comments\n` : "") +
    (p.summary ? `Summary: ${p.summary}\n` : ""),
  criteria: {
    true: "Directly useful for what the reader builds or clearly matches their interests.",
    false: "Matches something the reader does not care about, or has little practical value for them.",
  },
});

async function ask(batch, attempt = 0) {
  const r = await fetch("https://api.typesafe.ai/v1/systemone", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, state, questions: Object.fromEntries(batch.map((p) => [p.id, question(p)])) }),
    signal: AbortSignal.timeout(60000),
  });
  if ((r.status === 429 || r.status === 529 || r.status >= 500) && attempt < 5) {
    const wait = Number(r.headers.get("retry-after")) * 1000 || 1000 * 2 ** attempt;
    await new Promise((s) => setTimeout(s, wait));
    return ask(batch, attempt + 1);
  }
  if (!r.ok) throw new Error(`TypeSafe ${r.status}: ${await r.text()}`);
  return r.json();
}

const batches = [];
for (let i = 0; i < posts.length; i += BATCH) batches.push(posts.slice(i, i + BATCH));
const replies = await Promise.all(batches.map((b) => ask(b)));

let model = MODEL, tokens = 0;
const answers = {};
for (const rep of replies) {
  model = rep.model || model;
  tokens += rep.usage?.input_tokens || 0;
  Object.assign(answers, rep.answers);
}

const judged = posts.map((p) => {
  const yes = answers[p.id]?.noul;
  if (typeof yes !== "number") throw new Error(`No Jev answer for ${p.id}`);
  const certainty = Math.max(yes, 1 - yes);
  const jev = certainty < SURE ? "unsure" : yes >= 0.5 ? "yes" : "no";
  return { ...p, pYes: +yes.toFixed(3), certainty: Math.round(certainty * 100), jev };
});

const tally = { yes: 0, no: 0, unsure: 0 };
for (const p of judged) tally[p.jev]++;
writeFileSync(OUT, JSON.stringify({ ...meta, jev: { model, threshold: SURE, inputTokens: tokens, tally }, posts: judged }, null, 2));

console.log(`Jev (${model}) judged ${judged.length} posts: ${tally.yes} yes, ${tally.no} no, ${tally.unsure} not sure -> ${OUT}`);
for (const p of [...judged].sort((a, b) => b.pYes - a.pYes)) {
  console.log(`${p.id}  ${p.jev.padEnd(6)} ${String(p.certainty).padStart(3)}%  p=${p.pYes.toFixed(2)}  [${p.source}] ${p.title.slice(0, 80)}`);
}
