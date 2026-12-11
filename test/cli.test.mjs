import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(__dirname, '../bin/confs-ai.mjs');

function run(args, stdinText = null) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BIN, ...args], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    if (stdinText !== null) {
      child.stdin.write(stdinText);
    }
    child.stdin.end();
  });
}

test('CLI --help and --version', async () => {
  const h = await run(['--help']);
  assert.equal(h.code, 0);
  assert.match(h.stdout, /https:\/\/confs\.ai\/mcp/);

  const v = await run(['--version']);
  assert.equal(v.code, 0);
  assert.match(v.stdout.trim(), /^\d+\.\d+\.\d+$/);
});

test('CLI week sf ai --json returns live structured events', async () => {
  const r = await run(['week', 'sf', 'ai', '--limit', '2', '--json']);
  assert.equal(r.code, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.ok(Array.isArray(data.results));
  assert.ok(data.count >= 0);
});

test('CLI conferences ai --json returns marquee conferences', async () => {
  const r = await run(['conferences', 'ai', '--limit', '2', '--json']);
  assert.equal(r.code, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.ok(Array.isArray(data.results));
  assert.ok(data.results.length > 0);
});

test('Stdio MCP bridge forwards initialize, tools/list, and tools/call live', async () => {
  const reqs = [
    {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-03-26',
        capabilities: {},
        clientInfo: { name: 'confs-ai-test', version: '1.0.0' },
      },
    },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'get_this_week', arguments: { city: 'sf', vertical: 'ai', limit: 2 } },
    },
  ];
  const r = await run([], reqs.map((x) => JSON.stringify(x)).join('\n') + '\n');
  assert.equal(r.code, 0, r.stderr);
  const lines = r.stdout.trim().split('\n').map((l) => JSON.parse(l));
  const byId = Object.fromEntries(lines.map((m) => [m.id, m]));

  assert.equal(byId[1].result.serverInfo.name, 'confs-ai');
  assert.equal(byId[2].result.tools.length, 6);
  assert.ok(Array.isArray(byId[3].result.structuredContent.results));
});
