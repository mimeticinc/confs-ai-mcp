#!/usr/bin/env node
/**
 * confs-ai — Zero-dependency MCP stdio bridge & terminal CLI for Confs.ai.
 *
 * Modes:
 *   1. Stdio MCP Server (default when stdin is piped with no subcommand, or `confs-ai mcp`):
 *      Bridges stdio JSON-RPC 2.0 <-> https://confs.ai/mcp (Streamable HTTP, zero auth).
 *   2. CLI:
 *      confs-ai week [city] [vertical] [--limit N] [--json]
 *      confs-ai search <query> [--city sf] [--vertical ai] [--when this-week] [--host H] [--venue V] [--open] [--limit N] [--json]
 *      confs-ai conferences [vertical] [--limit N] [--json]
 *      confs-ai event <slug-or-url> [--city sf] [--json]
 *      confs-ai filters [--json]
 */

import readline from 'node:readline';

const VERSION = '1.1.1';
const MCP_URL = process.env.CONFS_MCP_URL || 'https://confs.ai/mcp';
const USER_AGENT = `confs-ai-cli/${VERSION}`;

function helpText() {
  return `confs-ai v${VERSION} — Curated AI & tech events across 33 cities (https://confs.ai)

Usage:
  confs-ai mcp                               Run as a stdio MCP server (also default when piped)
  confs-ai week [city] [vertical]            Events happening this week (default: sf ai)
  confs-ai search <query> [options]          Search events across 33 cities & 9 verticals
  confs-ai conferences [vertical]            Upcoming marquee multi-day conferences
  confs-ai event <slug-or-url> [--city sf]   Full details, venue address & .ics link
  confs-ai filters                           List all 33 cities, verticals & date shortcuts

Options:
  --city <city>        City code or name (sf, nyc, london, paris, tokyo, austin, ...)
  --vertical <vert>    Vertical (ai, tech, crypto, bio, robotics, security, cmo, ecom, pe, ...)
  --when <shortcut>    Date filter (today, tomorrow, this-week, this-weekend, next-week, this-month)
  --host <name>        Filter by host or organizer (e.g. "DeepMind", "Sequoia")
  --venue <name>       Filter by venue name
  --open               Only events that do not require approval
  --limit <n>          Max results (default: 10)
  --json               Output raw structured JSON
  -v, --version        Show version
  -h, --help           Show help

Direct Streamable HTTP MCP endpoint (zero auth):
  ${MCP_URL}
Docs & 1-click installs: https://confs.ai/agents`;
}

async function rpcCall(payload, sessionId) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream',
    'User-Agent': USER_AGENT,
  };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;

  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const nextSession = res.headers.get('mcp-session-id') || sessionId;
  if (res.status === 202 || res.status === 204) {
    return { response: null, sessionId: nextSession };
  }

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  if (!text.trim()) {
    return { response: null, sessionId: nextSession };
  }

  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('text/event-stream')) {
    const messages = [];
    for (const line of text.split(/\r?\n/)) {
      if (line.startsWith('data:')) {
        const data = line.slice(5).trim();
        if (data && data !== '[DONE]') {
          messages.push(JSON.parse(data));
        }
      }
    }
    return { response: messages.length === 1 ? messages[0] : messages, sessionId: nextSession };
  }

  return { response: JSON.parse(text), sessionId: nextSession };
}

async function runStdioBridge() {
  let sessionId = null;
  let pending = 0;
  let closing = false;

  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
    terminal: false,
  });

  const maybeFinish = async () => {
    if (closing && pending === 0) {
      if (sessionId) {
        try {
          await fetch(MCP_URL, {
            method: 'DELETE',
            headers: { 'Mcp-Session-Id': sessionId, 'User-Agent': USER_AGENT },
          });
        } catch {
          // Best-effort session cleanup
        }
      }
      process.exit(0);
    }
  };

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch (err) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: `Parse error: ${err.message}` },
        }) + '\n'
      );
      return;
    }

    pending += 1;
    rpcCall(msg, sessionId)
      .then(({ response, sessionId: next }) => {
        if (next) sessionId = next;
        if (response !== null && response !== undefined) {
          if (Array.isArray(response) && !Array.isArray(msg)) {
            for (const item of response) {
              process.stdout.write(JSON.stringify(item) + '\n');
            }
          } else {
            process.stdout.write(JSON.stringify(response) + '\n');
          }
        }
      })
      .catch((err) => {
        const id = msg && !Array.isArray(msg) && 'id' in msg ? msg.id : null;
        if (id !== null) {
          process.stdout.write(
            JSON.stringify({
              jsonrpc: '2.0',
              id,
              error: { code: -32603, message: `Upstream error: ${err.message}` },
            }) + '\n'
          );
        } else {
          process.stderr.write(`[confs-ai] upstream error: ${err.message}\n`);
        }
      })
      .finally(() => {
        pending -= 1;
        void maybeFinish();
      });
  });

  rl.on('close', () => {
    closing = true;
    void maybeFinish();
  });
}

function parseFlags(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const tok = argv[i];
    if (tok === '--json' || tok === '--open' || tok === '-h' || tok === '--help' || tok === '-v' || tok === '--version') {
      flags[tok.replace(/^-+/, '')] = true;
    } else if (tok.startsWith('--')) {
      const eq = tok.indexOf('=');
      if (eq !== -1) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      } else if (i + 1 < argv.length) {
        flags[tok.slice(2)] = argv[++i];
      }
    } else {
      pos.push(tok);
    }
  }
  return { pos, flags };
}

async function callTool(name, args) {
  const { response } = await rpcCall(
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    },
    null
  );
  if (response?.error) {
    throw new Error(response.error.message || JSON.stringify(response.error));
  }
  const result = response?.result || {};
  if (result.isError) {
    const msg = result.content?.[0]?.text || 'Tool returned an error';
    throw new Error(msg);
  }
  return result.structuredContent || result;
}

function formatStart(start, tz) {
  if (!start) return '';
  try {
    const d = new Date(start);
    if (Number.isNaN(d.getTime())) return String(start);
    const fmt = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: tz || undefined,
    });
    return fmt.format(d);
  } catch {
    return String(start);
  }
}

function formatEventList(data, heading) {
  const results = data.results || [];
  const lines = [];
  lines.push(`${heading} (${data.count ?? results.length} found, showing ${results.length})`);
  lines.push('');
  for (const ev of results) {
    const tags = [ev.price_label, ev.require_approval ? 'Approval required' : null].filter(Boolean);
    const badge = tags.length ? ` [${tags.join(' · ')}]` : '';
    lines.push(`• ${ev.title}${badge}`);
    const when = formatStart(ev.start || ev.start_time, ev.timezone) || [ev.date || ev.start_date, ev.time].filter(Boolean).join(' ');
    const meta = [when, ev.venue || ev.city].filter(Boolean).join(' · ');
    if (meta) lines.push(`  ${meta}`);
    if (ev.hosts?.length) {
      const h = ev.hosts.map((x) => (typeof x === 'string' ? x : x.name)).filter(Boolean).join(', ');
      if (h) lines.push(`  Host: ${h}`);
    }
    const url = ev.register_url || ev.event_url || ev.confs_url || ev.url;
    if (url) lines.push(`  RSVP: ${url}`);
    if (ev.ics_url) lines.push(`  .ics: ${ev.ics_url}`);
    lines.push('');
  }
  if (data.hints?.length) {
    for (const hint of data.hints) {
      lines.push(`Tip: ${hint}`);
    }
  }
  return lines.join('\n').trimEnd();
}

async function runCli(argv) {
  const { pos, flags } = parseFlags(argv);

  if (flags.v || flags.version) {
    console.log(VERSION);
    return;
  }
  if (flags.h || flags.help || pos.length === 0) {
    console.log(helpText());
    return;
  }

  const cmd = pos[0].toLowerCase();
  const limit = flags.limit ? Number(flags.limit) : 10;

  if (cmd === 'mcp') {
    await runStdioBridge();
    return;
  }

  if (cmd === 'week') {
    const city = flags.city || pos[1] || 'sf';
    const vertical = flags.vertical || pos[2] || 'ai';
    const data = await callTool('get_this_week', { city, vertical, limit });
    console.log(flags.json ? JSON.stringify(data, null, 2) : formatEventList(data, `This week in ${city.toUpperCase()} (${vertical})`));
    return;
  }

  if (cmd === 'search') {
    const q = pos.slice(1).join(' ').trim();
    const args = { limit };
    if (q) args.q = q;
    if (flags.city) args.city = flags.city;
    if (flags.vertical) args.vertical = flags.vertical;
    if (flags.when) args.when = flags.when;
    if (flags.host) args.host = flags.host;
    if (flags.venue) args.venue = flags.venue;
    if (flags.open) args.no_approval = true;
    const data = await callTool('search_events', args);
    console.log(flags.json ? JSON.stringify(data, null, 2) : formatEventList(data, `Search${q ? `: "${q}"` : ''}`));
    return;
  }

  if (cmd === 'conferences' || cmd === 'confs') {
    const vertical = flags.vertical || pos[1] || 'ai';
    const data = await callTool('list_conferences', { vertical, limit });
    console.log(flags.json ? JSON.stringify(data, null, 2) : formatEventList(data, `Upcoming conferences (${vertical})`));
    return;
  }

  if (cmd === 'event') {
    const target = pos[1];
    if (!target) {
      console.error('Usage: confs-ai event <slug-or-url> [--city sf]');
      process.exit(1);
    }
    const args = target.startsWith('http') ? { url: target } : { slug: target };
    if (flags.city) args.city = flags.city;
    const data = await callTool('get_event', args);
    if (flags.json) {
      console.log(JSON.stringify(data, null, 2));
    } else {
      const ev = data.event || data;
      console.log(`${ev.title || target}\n`);
      if (ev.date || ev.start_time) console.log(`When:  ${ev.date || ev.start_time}`);
      if (ev.venue || ev.venue_address) console.log(`Where: ${[ev.venue, ev.venue_address].filter(Boolean).join(' — ')}`);
      if (ev.register_url || ev.event_url) console.log(`RSVP:  ${ev.register_url || ev.event_url}`);
      if (ev.ics_url) console.log(`.ics:  ${ev.ics_url}`);
      if (ev.description) console.log(`\n${ev.description}`);
    }
    return;
  }

  if (cmd === 'filters') {
    const data = await callTool('list_filters', {});
    if (flags.json) {
      console.log(JSON.stringify(data, null, 2));
    } else {
      console.log('Cities:', (data.cities || []).map((c) => (typeof c === 'string' ? c : c.code || c.slug)).join(', '));
      console.log('Verticals:', (data.verticals || []).map((v) => (typeof v === 'string' ? v : v.code || v.slug)).join(', '));
      console.log('When shortcuts:', (data.when_shortcuts || ['today', 'tomorrow', 'this-week', 'this-weekend', 'next-week', 'this-month']).join(', '));
    }
    return;
  }

  console.error(`Unknown command: ${cmd}\nRun "confs-ai --help" for usage.`);
  process.exit(1);
}

const argv = process.argv.slice(2);
if (argv.length === 0 && !process.stdin.isTTY) {
  runStdioBridge().catch((err) => {
    process.stderr.write(`[confs-ai] fatal: ${err.message}\n`);
    process.exit(1);
  });
} else {
  runCli(argv).catch((err) => {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  });
}
