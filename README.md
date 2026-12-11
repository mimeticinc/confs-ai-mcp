# Confs.ai MCP Server & Agent Skill

Public, zero-auth Streamable HTTP MCP server, Claude Code plugin, and portable Agent Skill for [Confs.ai](https://confs.ai) — search curated AI, tech, founder, investor, crypto, bio, robotics, security, and growth events across 33 cities, browse marquee conferences, download `.ics` calendar invites, and submit event listings.

- **Install & Docs Hub:** [`https://confs.ai/agents`](https://confs.ai/agents)
- **MCP Endpoint:** `https://confs.ai/mcp` (Streamable HTTP, no API key or OAuth required)
- **Official MCP Registry:** [`ai.confs/confs-ai`](https://registry.modelcontextprotocol.io/v0.1/servers?search=ai.confs)
- **OpenAPI 3.1 Spec:** [`https://confs.ai/openapi.json`](https://confs.ai/openapi.json)
- **Discovery Metadata:** [`https://confs.ai/.well-known/mcp.json`](https://confs.ai/.well-known/mcp.json)
- **Portable Skill:** [`https://confs.ai/skill.md`](https://confs.ai/skill.md)

## Quick Install

### One-Click (Cursor & VS Code)
- **Cursor:** [Install in Cursor](https://cursor.com/en/install-mcp?name=confs-ai&config=eyJ1cmwiOiJodHRwczovL2NvbmZzLmFpL21jcCJ9)
- **VS Code:** [Install in VS Code](https://vscode.dev/redirect/mcp/install?name=confs-ai&config=%7B%22name%22%3A%22confs-ai%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fconfs.ai%2Fmcp%22%7D)

### Claude Code
Add the MCP server directly:
```bash
claude mcp add --transport http confs-ai https://confs.ai/mcp
```
Or install as a Claude Code plugin marketplace:
```text
/plugin marketplace add mimeticinc/confs-ai-mcp
/plugin install confs-ai@confs-ai
```

### Portable Agent Skill (Claude Code, Cursor, Codex, OpenClaw, Gemini CLI, Antigravity)
```bash
npx skills add mimeticinc/confs-ai-mcp
```

### Gemini CLI
```bash
gemini extensions install https://github.com/mimeticinc/confs-gemini-extension
```

### OpenAI Codex CLI
```bash
codex mcp add confs-ai --url https://confs.ai/mcp
```

### npm Package (`npx confs-ai`) — Stdio MCP Bridge & Terminal CLI
Works with any stdio-only MCP client (Claude Desktop, Cline, Zed, etc.) with zero dependencies:
```json
{
  "mcpServers": {
    "confs-ai": {
      "command": "npx",
      "args": ["-y", "confs-ai"]
    }
  }
}
```
Or query Confs.ai directly from your terminal:
```bash
npx confs-ai week sf ai
npx confs-ai search deepmind --city sf
npx confs-ai conferences ai
```

### Manual JSON Config (Streamable HTTP — Claude Desktop, Cursor, Windsurf, Cline, Zed)
```json
{
  "mcpServers": {
    "confs-ai": {
      "type": "http",
      "url": "https://confs.ai/mcp"
    }
  }
}
```
For Cline auto-install instructions, see [`llms-install.md`](./llms-install.md).

## Tools (`v1.1.0`)

| Tool | Description |
| --- | --- |
| `get_this_week` | Single-call weekly roundup for any of 33 cities |
| `search_events` | Filter by city, vertical, date shortcut (`today`, `this-week`, `this-weekend`, `next-week`), host, venue, or open-RSVP |
| `list_conferences` | Upcoming marquee multi-day conferences across verticals |
| `get_event` | Full description, street address, hosts, registration URL, and RFC 5545 `.ics` invite |
| `list_filters` | Canonical list of all 33 cities, 9 verticals, aliases, and date shortcuts |
| `submit_event` | Submit a new event or update an existing listing on Confs.ai |

## Prompts & Resources

- **Prompts:** `plan_my_week`, `lab_and_vc_events`, `submit_my_event`
- **Resources & Templates:**
  - `confs://filters`
  - `confs://events/{city}/this-week`
  - `confs://event/{city}/{slug}`
  - `confs://conferences/{vertical}`

## Direct HTTP / REST API

Prefer plain HTTP without MCP?
- Search: `GET https://confs.ai/.well-known/search?city=sf&vertical=ai&when=this-week&format=json`
- Event JSON / ICS: `GET https://confs.ai/events/{city}/{slug}.json` and `.ics`
- Submit: `POST https://confs.ai/api/events/submit`
- Agent index: [`https://confs.ai/llms.txt`](https://confs.ai/llms.txt) · [`https://confs.ai/llms-full.txt`](https://confs.ai/llms-full.txt)

## Try Online on Glama

Browse Confs.ai's tools, check its Tool Definition Quality Score (Grade A), or test it live in your browser with [Glama MCP Inspector](https://glama.ai/mcp/inspector):
- [Glama Server Listing](https://glama.ai/mcp/servers/mimeticinc/confs-ai-mcp)
- [Glama Remote Connector (`ai.confs/confs-ai`)](https://glama.ai/mcp/connectors/ai.confs/confs-ai)

## License

MIT
