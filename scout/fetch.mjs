// News Scout tool: read-only fetch of the last N days of posts.
// Sources: Hacker News (official Firebase API) + 3 RSS/Atom feeds. No login, no key.
// Usage: node scout/fetch.mjs [outFile] [--days 2]
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const daysIdx = args.indexOf("--days");
const DAYS = daysIdx >= 0 ? Number(args[daysIdx + 1]) : 2;
const OUT = args.find((a, i) => !a.startsWith("--") && i !== daysIdx + 1) || "runs/latest/posts.json";
const NOW = Date.now();
const SINCE = NOW - DAYS * 24 * 3600 * 1000;
const UA = { "User-Agent": "news-scout/1.0 (read-only RSS reader)" };

const FEEDS = [
  { source: "Simon Willison", url: "https://simonwillison.net/atom/everything/" },
  { source: "Hugging Face", url: "https://huggingface.co/blog/feed.xml" },
  { source: "Google AI", url: "https://blog.google/technology/ai/rss/" },
];

// HN is general news, so keep only stories that look like AI news.
const AI_RE = /\b(ai|a\.i\.|llms?|gpt[\w.-]*|openai|anthropic|claude|gemini|llama|mistral|deepseek|qwen|grok|copilot|cursor|agents?|agentic|mcp|rag|embeddings?|transformers?|diffusion|neural|machine learning|ml|deep learning|inference|fine[- ]?tun\w*|prompts?|chatbots?|hugging ?face|nvidia|gpus?|tokens?|model weights|open[- ]weights?|reasoning model|vibe cod\w*|coding assistant|lora|vllm|ollama|benchmark)\b/i;
const HN_MAX = 40;

async function getJSON(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.json();
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]); } catch { out[k] = null; } }
  }));
  return out;
}

async function hackerNews() {
  const lists = await Promise.all(["topstories", "beststories", "newstories"].map(
    (l) => getJSON(`https://hacker-news.firebaseio.com/v0/${l}.json`).catch(() => [])));
  const ids = [...new Set(lists.flat())];
  const items = await pool(ids, 24, (id) => getJSON(`https://hacker-news.firebaseio.com/v0/item/${id}.json`));
  return items
    .filter((it) => it && it.type === "story" && !it.dead && !it.deleted && it.title)
    .filter((it) => it.time * 1000 >= SINCE && AI_RE.test(it.title))
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, HN_MAX)
    .map((it) => ({
      source: "Hacker News",
      title: decode(it.title),
      url: it.url || `https://news.ycombinator.com/item?id=${it.id}`,
      discussion: `https://news.ycombinator.com/item?id=${it.id}`,
      published: new Date(it.time * 1000).toISOString(),
      summary: it.text ? clean(it.text).slice(0, 400) : "",
      points: it.score || 0,
      comments: it.descendants || 0,
    }));
}

function decode(s = "") {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
const clean = (s = "") => decode(decode(s).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const tag = (block, name) => {
  const m = block.match(new RegExp(String.raw`<${name}(?:\s[^>]*)?>([\s\S]*?)</${name}>`, "i"));
  return m ? m[1] : "";
};

async function feed({ source, url }) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  const xml = await r.text();
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) || [];
  return blocks.map((b) => {
    let link = clean(tag(b, "link"));
    if (!link) {
      const alt = b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/) || b.match(/<link[^>]*href="([^"]+)"/);
      link = alt ? decode(alt[1]) : "";
    }
    const date = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date");
    const summary = clean(tag(b, "description") || tag(b, "summary") || tag(b, "content"));
    const when = new Date(clean(date));
    if (isNaN(when)) return null;
    return {
      source,
      title: clean(tag(b, "title")),
      url: link,
      published: when.toISOString(),
      summary: summary.slice(0, 400),
    };
  }).filter((p) => p && p.title && p.url && Date.parse(p.published) >= SINCE);
}

const errors = [];
const results = await Promise.all([
  hackerNews().catch((e) => (errors.push(`Hacker News: ${e.message}`), [])),
  ...FEEDS.map((f) => feed(f).catch((e) => (errors.push(`${f.source}: ${e.message}`), []))),
]);

const seen = new Set();
const posts = results.flat().filter((p) => {
  const k = p.url.replace(/[?#].*$/, "").replace(/\/$/, "");
  if (seen.has(k)) return false;
  seen.add(k); return true;
}).map((p, i) => ({ id: `p${String(i + 1).padStart(2, "0")}`, ...p }));

// Every source shows up in counts, even with 0 posts in the window.
const counts = Object.fromEntries(["Hacker News", ...FEEDS.map((f) => f.source)].map((s) => [s, 0]));
for (const p of posts) counts[p.source] = (counts[p.source] || 0) + 1;
const data = { fetchedAt: new Date(NOW).toISOString(), windowDays: DAYS, counts, errors, posts };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(data, null, 2));
console.log(`Fetched ${posts.length} posts from the last ${DAYS} days -> ${OUT}`);
for (const [s, n] of Object.entries(counts)) console.log(`  ${s}: ${n}`);
for (const e of errors) console.log(`  ERROR ${e}`);
