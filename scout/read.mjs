// Read a page as plain text, so Claude can read a post before picking it.
// Usage: node scout/read.mjs <url> [maxChars=6000]
// Read-only. If a site blocks it, use WebFetch instead.
const [url, max = "6000"] = process.argv.slice(2);
if (!url) { console.error("usage: node scout/read.mjs <url> [maxChars]"); process.exit(1); }

const r = await fetch(url, {
  headers: { "User-Agent": "Mozilla/5.0 (news-scout read-only reader)", Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5" },
  redirect: "follow",
  signal: AbortSignal.timeout(25000),
}).catch((e) => ({ ok: false, status: e.message }));
if (!r.ok) { console.error(`FAILED ${r.status} ${url}`); process.exit(2); }

const type = r.headers.get("content-type") || "";
if (!/text|html|xml|json/.test(type)) { console.error(`FAILED not a text page (${type}) ${url}`); process.exit(3); }
let html = await r.text();

const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "";
// Prefer the main article when the page marks one.
const main = html.match(/<article[\s\S]*<\/article>/i) || html.match(/<main[\s\S]*<\/main>/i);
if (main && main[0].length > 1500) html = main[0];

const text = html
  .replace(/<(script|style|noscript|svg|nav|footer|header|form|iframe)[\s\S]*?<\/\1>/gi, " ")
  .replace(/<\/(p|div|li|h[1-6]|br|tr|blockquote|pre)>/gi, "\n")
  .replace(/<br\s*\/?>/gi, "\n")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

console.log(`URL: ${r.url}\nTITLE: ${title.replace(/\s+/g, " ").trim()}\n`);
console.log(text.slice(0, Number(max)));
if (text.length > Number(max)) console.log(`\n[... ${text.length - Number(max)} more chars]`);
