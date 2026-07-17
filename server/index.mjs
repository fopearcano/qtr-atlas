// QTR Atlas — control server.
// A tiny, dependency-free provider proxy. The browser owns tool EXECUTION
// (tools move the camera); this server only talks to the model and normalizes
// its replies into { type: 'text' | 'tool_calls' | 'error' }.
//
// Configure via server/.env (see server/.env.example). Zero npm deps: Node's
// built-in http + global fetch (Node >= 18).

import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ATLAS_TOOLS, SYSTEM_PROMPT } from './tools.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── minimal .env loader ─────────────────────────────────────────────────────
function loadEnv() {
  const p = join(__dirname, '.env');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim().replace(/^["']|["']$/g, '');
    if (process.env[key] === undefined) process.env[key] = val;
  }
}
loadEnv();

const PORT = Number(process.env.ATLAS_PORT || 8787);
const PROVIDER = (process.env.ATLAS_PROVIDER || '').toLowerCase();

function providerConfig() {
  if (PROVIDER === 'anthropic') {
    return {
      provider: 'anthropic',
      ok: !!process.env.ANTHROPIC_API_KEY,
      model: process.env.ATLAS_MODEL || 'claude-sonnet-5',
      key: process.env.ANTHROPIC_API_KEY,
      baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
    };
  }
  if (PROVIDER === 'openai') {
    return {
      provider: 'openai',
      ok: !!process.env.OPENAI_BASE_URL,
      model: process.env.ATLAS_MODEL || 'gpt-4o-mini',
      key: process.env.OPENAI_API_KEY || 'not-needed',
      baseUrl: (process.env.OPENAI_BASE_URL || '').replace(/\/$/, ''),
    };
  }
  return { provider: 'none', ok: false };
}

const safeParse = (s) => {
  try {
    return typeof s === 'string' ? JSON.parse(s || '{}') : s || {};
  } catch {
    return {};
  }
};

// ── OpenAI-compatible (LM Studio / vLLM / OpenAI) ───────────────────────────
async function callOpenAI(cfg, messages) {
  const oaMessages = [{ role: 'system', content: SYSTEM_PROMPT }];
  for (const m of messages) {
    if (m.role === 'user') oaMessages.push({ role: 'user', content: m.content });
    else if (m.role === 'assistant') {
      if (m.tool_calls?.length) {
        oaMessages.push({
          role: 'assistant',
          content: m.content || null,
          tool_calls: m.tool_calls.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.name, arguments: tc.arguments || '{}' },
          })),
        });
      } else {
        oaMessages.push({ role: 'assistant', content: m.content });
      }
    } else if (m.role === 'tool') {
      oaMessages.push({ role: 'tool', tool_call_id: m.tool_call_id, content: m.content });
    }
  }

  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${cfg.key}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages: oaMessages,
      tools: ATLAS_TOOLS,
      tool_choice: 'auto',
      temperature: 0.6,
      max_tokens: 1024,
    }),
  });
  if (!res.ok) throw new Error(`openai ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const msg = data.choices?.[0]?.message ?? {};
  if (msg.tool_calls?.length) {
    return {
      type: 'tool_calls',
      content: msg.content || '',
      toolCalls: msg.tool_calls.map((tc) => ({
        id: tc.id,
        name: tc.function?.name,
        arguments: tc.function?.arguments || '{}',
      })),
    };
  }
  return { type: 'text', content: msg.content || '' };
}

// ── Anthropic ───────────────────────────────────────────────────────────────
async function callAnthropic(cfg, messages) {
  const anthMessages = [];
  const pushOrMerge = (role, block) => {
    const last = anthMessages[anthMessages.length - 1];
    if (last && last.role === role) last.content.push(block);
    else anthMessages.push({ role, content: [block] });
  };

  for (const m of messages) {
    if (m.role === 'user') {
      anthMessages.push({ role: 'user', content: [{ type: 'text', text: m.content }] });
    } else if (m.role === 'assistant') {
      const blocks = [];
      if (m.content) blocks.push({ type: 'text', text: m.content });
      for (const tc of m.tool_calls || []) {
        blocks.push({ type: 'tool_use', id: tc.id, name: tc.name, input: safeParse(tc.arguments) });
      }
      anthMessages.push({ role: 'assistant', content: blocks.length ? blocks : [{ type: 'text', text: ' ' }] });
    } else if (m.role === 'tool') {
      // Coalesce consecutive tool results into one user turn.
      pushOrMerge('user', { type: 'tool_result', tool_use_id: m.tool_call_id, content: m.content });
    }
  }

  const res = await fetch(`${cfg.baseUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': cfg.key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: anthMessages,
      tools: ATLAS_TOOLS.map((t) => ({
        name: t.function.name,
        description: t.function.description,
        input_schema: t.function.parameters,
      })),
      tool_choice: { type: 'auto' },
    }),
  });
  if (!res.ok) throw new Error(`anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const blocks = data.content || [];
  const toolUses = blocks.filter((b) => b.type === 'tool_use');
  const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  if (toolUses.length) {
    return {
      type: 'tool_calls',
      content: text,
      toolCalls: toolUses.map((b) => ({ id: b.id, name: b.name, arguments: JSON.stringify(b.input || {}) })),
    };
  }
  return { type: 'text', content: text };
}

// ── HTTP plumbing ───────────────────────────────────────────────────────────
function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => resolve(data));
  });
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});

  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/api/health') {
    const cfg = providerConfig();
    return send(res, 200, { ok: true, provider: cfg.provider, configured: cfg.ok, model: cfg.model });
  }

  if (url.pathname === '/api/agent/tools') {
    return send(res, 200, { tools: ATLAS_TOOLS });
  }

  if (url.pathname === '/api/agent/chat' && req.method === 'POST') {
    const cfg = providerConfig();
    if (!cfg.ok) return send(res, 200, { type: 'error', reason: 'no-provider' });
    try {
      const body = safeParse(await readBody(req));
      const messages = Array.isArray(body.messages) ? body.messages : [];
      const out =
        cfg.provider === 'anthropic'
          ? await callAnthropic(cfg, messages)
          : await callOpenAI(cfg, messages);
      return send(res, 200, out);
    } catch (err) {
      console.error('[atlas] chat error:', err?.message || err);
      return send(res, 200, { type: 'error', reason: String(err?.message || err) });
    }
  }

  return send(res, 404, { error: 'not found' });
});

server.listen(PORT, () => {
  const cfg = providerConfig();
  console.log(`\n  QTR Atlas control server → http://localhost:${PORT}`);
  console.log(`  provider: ${cfg.provider}${cfg.ok ? ` (model: ${cfg.model})` : ' — not configured, client will use the local planner'}\n`);
});
