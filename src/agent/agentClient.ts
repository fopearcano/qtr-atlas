import { atlasApi } from '@/state/atlasStore';
import { executeTool } from './atlasTools';
import { runLocalPlanner } from './localPlanner';

/**
 * The client-side agent loop.
 *
 * The browser owns tool execution (tools move the camera / mutate the store),
 * while the control server is a stateless provider proxy. The loop:
 *   1. send the conversation to /api/agent/chat
 *   2. if the model returns tool calls, execute them here against the atlas,
 *      append the results, and continue
 *   3. otherwise show the final assistant text
 * If no provider is configured or the server errors, we fall back to the local
 * planner so the agent always does *something* useful.
 */

interface ProviderMessage {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tool_calls?: any[];
  tool_call_id?: string;
  name?: string;
}

// Persistent conversation (provider-neutral, OpenAI-ish). System prompt lives
// on the server so it can inject tool guidance.
const convo: ProviderMessage[] = [];
const MAX_STEPS = 6;

export function agentStatus(): 'unknown' | 'llm' | 'local' {
  return status;
}
let status: 'unknown' | 'llm' | 'local' = 'unknown';

async function callServer(messages: ProviderMessage[]): Promise<
  | { type: 'text'; content: string }
  | { type: 'tool_calls'; content?: string; toolCalls: { id: string; name: string; arguments: string }[] }
  | { type: 'error'; reason: string }
> {
  const res = await fetch('/api/agent/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) return { type: 'error', reason: `server ${res.status}` };
  return res.json();
}

export async function sendUserTurn(text: string): Promise<void> {
  const store = atlasApi();
  store.pushMessage({ role: 'user', content: text });
  store.setAgentBusy(true);
  convo.push({ role: 'user', content: text });

  const actions: string[] = [];

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const data = await callServer(convo);

      if (data.type === 'error') {
        if (step === 0) throw new Error(data.reason);
        break;
      }

      status = 'llm';

      if (data.type === 'tool_calls') {
        convo.push({ role: 'assistant', content: data.content ?? '', tool_calls: data.toolCalls });
        for (const tc of data.toolCalls) {
          let parsed: Record<string, unknown> = {};
          try {
            parsed = typeof tc.arguments === 'string' ? JSON.parse(tc.arguments || '{}') : tc.arguments;
          } catch {
            /* keep empty */
          }
          const result = executeTool(tc.name, parsed);
          actions.push(tc.name);
          convo.push({
            role: 'tool',
            tool_call_id: tc.id,
            name: tc.name,
            content: JSON.stringify(result),
          });
        }
        continue;
      }

      // Final text.
      convo.push({ role: 'assistant', content: data.content });
      store.pushMessage({ role: 'assistant', content: data.content, actions });
      store.setAgentBusy(false);
      return;
    }

    store.pushMessage({
      role: 'assistant',
      content: 'I took several steps — check the universe. Ask me to continue if you need more.',
      actions,
    });
    store.setAgentBusy(false);
  } catch {
    // Fallback: local planner drives the atlas with no model.
    status = 'local';
    // Drop the last user message from convo history since the LLM path failed;
    // keep the display message.
    const plan = runLocalPlanner(text);
    store.pushMessage({ role: 'assistant', content: plan.text, actions: plan.actions });
    store.setAgentBusy(false);
  }
}
