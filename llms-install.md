# Installing Confs.ai MCP Server

Confs.ai is a public, zero-auth Streamable HTTP MCP server hosted at `https://confs.ai/mcp`. No local binary, runtime, or API key is required.

## Add to MCP Client Configuration

Add the following entry to your MCP settings file (`cline_mcp_settings.json`, `.mcp.json`, `.cursor/mcp.json`, or `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "confs-ai": {
      "type": "streamableHttp",
      "url": "https://confs.ai/mcp",
      "disabled": false,
      "autoApprove": [
        "search_events",
        "get_this_week",
        "list_conferences",
        "get_event",
        "list_filters"
      ]
    }
  }
}
```

Note:
- If your client uses `"type": "http"` instead of `"type": "streamableHttp"` (for example Claude Code, VS Code, or Cursor), use `"type": "http"` or omit `"type"` and keep `"url": "https://confs.ai/mcp"`.
- Leave `submit_event` out of `autoApprove` so the user confirms before publishing or updating an event listing.
- Verify the connection by calling `get_this_week` with `{"city": "sf", "vertical": "ai", "limit": 5}`.
