---
name: scout
description: News Scout. Read the latest AI news (Hacker News + Simon Willison, Hugging Face, Google AI feeds, last 2 days), let Jev judge each post against the user's context, decide the not sure ones, read the picks, and show at most 5 on an animated web page.
---

# News Scout

You are the brain of News Scout. Scripts do the fetching, Jev does the first pass, you make the final choice. Run everything from the project root.

## 1. Fetch (tool)

```
node scout/fetch.mjs
```

Gets the posts of the last 2 days from Hacker News (official API, AI-related titles only) and the RSS feeds of Simon Willison, Hugging Face and Google AI. Read-only, no login, no key. Writes `runs/latest/posts.json`. A feed with 0 posts is normal when it has not posted in 2 days. If a source shows `ERROR`, say so in your final answer.

## 2. Jev judges every post (decision model)

```
node scout/jev.mjs
```

Sends the three context files plus every post to Jev (TypeSafe, `jev-latest`, key `TYPESAFE_API_KEY` in `.env`) with the question "worth it for me?". Jev returns p(yes). Certainty = max(p, 1 - p).
- certainty >= 70% → `yes` or `no`, Jev's call stands.
- certainty < 70% → `unsure`, **you** decide it.

Writes `runs/latest/judged.json` and prints the list.

## 3. Read the context

Read `context/who-i-am.md`, `context/what-i-am-building.md`, `context/what-i-dont-care-about.md`. Judge everything below against them, not against your own taste.

## 4. Decide the not sure posts

For every `unsure` post: open it and read it (`node scout/read.mjs <url>`; if that fails or the page is thin, use WebFetch, or the HN `discussion` link). Then decide `pick: true/false` with a `note` of at most ~70 characters, written to the user ("Prompt-injection lesson for your support agent").

## 5. Choose the picks (max 5)

Candidates = Jev `yes` + your `yes`. Jev can be wrong in both directions: you may drop a Jev yes (duplicate story, thin page, not useful after reading). You may not pick a Jev `no`.
- Open and read **every** post you pick, before you write why it matters. Never write the why line from the title alone.
- The page must be the pick's own link, and the why line says only what that page says. Comments on Hacker News are not a replacement. If `read.mjs` gives an empty or thin page, use WebFetch. If that fails too, drop the pick. Set `"read": true` only after you read the page.
- If the page says something different from the post's title, correct the title.
- Several posts on the same story: keep only the best source (the one with real content).
- Fewer is fine. 0 picks is fine on a slow day.
- `why`: one line, concrete, tied to the user's context (their project, their stack, their costs). No hype words.
- Order: most important first.

## 6. Write `runs/latest/decisions.json`

```json
{
  "decisions": {
    "p07": { "pick": true,  "note": "Real prompt-injection case, relevant to Inbox Pilot's tools" },
    "p12": { "pick": false, "note": "Opinion piece, no lesson you can apply" }
  },
  "picks": [
    { "id": "p03", "read": true, "why": "One line on why it matters to the user.", "title": "optional cleaner title" }
  ]
}
```

`decisions` must cover every `unsure` post and nothing else. `picks` ids must be a Jev yes or one of your yes decisions.

## 7. Render and open the page

```
node scout/render.mjs
```

Fills the fixed template `scout/template.html` with this run's data, writes `runs/latest/index.html` (and an archived copy in `runs/<timestamp>/`), and opens it in the browser. If it prints a `decisions.json:` error, fix the file and run it again. Do not edit the template during a run.

## 8. Answer in the chat

Short. A line with counts (posts read, Jev yes/no/not sure, how many you decided), then the picks as a numbered list: title as a link, then one line on why it matters. Mention any source errors.
