# What I am building

<!-- Example project. Replace it with your own. -->

**Inbox Pilot**: an AI agent that reads a small team's support inbox, drafts replies and runs simple actions (refunds, plan changes) through tools.

- Stack: TypeScript, Node, Postgres. Calls frontier models (Claude, GPT, Gemini) through their APIs.
- Uses tool calling / MCP, a small RAG index over help-center docs, and evals on real tickets.
- Open problems right now:
  - picking the best model for the price (quality vs cost per task),
  - making the agent safe: prompt injection, refusals, wrong actions,
  - agent reliability on long multi-step tasks,
  - keeping latency and token bills down.
- Anything new about model releases, pricing, agent frameworks, evals, tool use or AI security can change my roadmap.
