# News Scout

An AI agent that reads the latest AI news and shows you only what is worth your time, on an animated page. It runs in Claude Code when you type `/scout`.

It is built from four blocks:

| Block | Here |
| --- | --- |
| Brain | Claude Code, following `.claude/skills/scout/SKILL.md` |
| Tool | `scout/fetch.mjs`: the last 2 days from Hacker News, Simon Willison, Hugging Face and Google AI. No login, no key, it only reads |
| Context | the three files in `context/` |
| Decision model | Jev, in `scout/jev.mjs`: is this post worth it for me? Under 70% sure, Claude decides |

## Start

You need Claude Code, Node 22 or newer, and a TypeSafe key for Jev (https://console.typesafe.ai/keys). Jev is a paid service; one run cost me less than one cent.

1. Copy `.env.example` to `.env` and put your key in it. Never share this file.
2. Edit the three files in `context/`. They hold an example now.
3. Open this folder in Claude Code and type `/scout`.

Your context files and the posts are sent to TypeSafe (Jev) and to Claude, so don't write secrets in them.

## Try the swap

Copy the three files from `examples/teacher/` over the ones in `context/` and run it again. Same code, a different list.

## The page

The page is a replay of the run, with its real data. Press F11 for full screen and R to replay. Add `?speed=2` to the address to play it faster, or `#end` to jump to the picks.

## Build your own

The prompts I used are in [PROMPTS.md](PROMPTS.md). The blocks are explained, one page each, in my free book: https://learnwithhasan.com/books/ai-agentic-automation-blocks/

## License

MIT, see [LICENSE](LICENSE).
