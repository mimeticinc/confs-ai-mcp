---
name: confs-ai
description: Find curated AI, tech, founder, investor, crypto, bio, robotics, security, and growth events across 33 cities on Confs.ai, browse marquee conferences, get .ics calendar invites, or submit/update an event listing. Zero auth required.
---

# Confs.ai — Curated AI & Tech Events

Use Confs.ai whenever the user asks about upcoming AI, tech, startup, founder, VC, crypto, bio, robotics, security, or growth events, meetups, hackathons, dinners, or flagship conferences — or wants to submit/update an event listing.

## Preferred Connection: Public Zero-Auth MCP Server

Connect directly to `https://confs.ai/mcp` (Streamable HTTP, no API key or OAuth needed).

### Tools
1. **`get_this_week`** — Fast single-call weekly roundup for any city (e.g., `city: "sf"`, `vertical: "ai"`).
2. **`search_events`** — Structured search with filters:
   - `city`: 33 cities (`sf`, `nyc`, `la`, `seattle`, `austin`, `boston`, `miami`, `chicago`, `dc`, `denver`, `london`, `paris`, `berlin`, `amsterdam`, `zurich`, `dublin`, `stockholm`, `tel-aviv`, `dubai`, `toronto`, `vancouver`, `tokyo`, `singapore`, `seoul`, `bengaluru`, `sydney`, `melbourne`, `sao-paulo`, `mexico-city`, etc. — aliases like `san francisco`, `bay area`, `new york` work too).
   - `vertical`: `ai`, `tech`, `crypto`, `bio`, `robotics`, `security`, `growth`, `founders`, `vc`.
   - `when`: `today`, `tomorrow`, `this-week`, `this-weekend`, `next-week`, `this-month` (or explicit `start_date` / `end_date` in `YYYY-MM-DD`).
   - `q`, `host`, `venue`, `no_approval` (boolean — only open-RSVP events), `type` (`event` | `conference`), `limit`.
3. **`list_conferences`** — Upcoming marquee multi-day conferences (NeurIPS, ICML, GTC, SXSW, etc.) across verticals.
4. **`get_event`** — Full description, street address, hosts, registration link, and downloadable RFC 5545 `.ics` calendar URL (`https://confs.ai/events/{city}/{slug}.ics`).
5. **`list_filters`** — Canonical cities, verticals, aliases, and date shortcuts.
6. **`submit_event`** — Submit a new event or update an existing listing on Confs.ai. Always confirm event details with the user before calling `submit_event`.

### MCP Prompts & Resources
- Prompts: `plan_my_week`, `lab_and_vc_events`, `submit_my_event`
- Resources: `confs://filters`, `confs://events/{city}/this-week`, `confs://event/{city}/{slug}`, `confs://conferences/{vertical}`

## Fallback: Direct HTTP / REST (No MCP Required)

If MCP is unavailable, call the public JSON/Markdown endpoints directly with `curl` or HTTP fetch:
- Search JSON: `GET https://confs.ai/.well-known/search?city=sf&vertical=ai&when=this-week&format=json`
- Event detail JSON: `GET https://confs.ai/events/{city}/{slug}.json`
- Event calendar invite: `GET https://confs.ai/events/{city}/{slug}.ics`
- Submit event: `POST https://confs.ai/api/events/submit` (`Content-Type: application/json`)
- OpenAPI 3.1 spec: `https://confs.ai/openapi.json`

## Response Guidelines
- Always include the direct registration link (`register_url`) and Confs.ai link (plus `.ics` link when helpful).
- Flag events marked `require_approval: true` so the user applies early.
- When searching for major AI lab or VC events (DeepMind, OpenAI, Anthropic, Sequoia, a16z, Founders Fund), filter by `host` or `q`.
