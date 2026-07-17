import { useEffect, useRef, useState } from 'react';
import { useAtlas } from '@/state/atlasStore';
import { sendUserTurn } from '@/agent/agentClient';
import { MarkdownLite } from './markdownLite';

const SUGGESTIONS = [
  'Take me to quantum mechanics',
  'How does Frankenstein connect to AI?',
  'Trace a path from relativity to science fiction',
  'Blend film noir and information theory',
  'Show only Science & Technology',
];

export function AgentPanel() {
  const open = useAtlas((s) => s.agentOpen);
  const setOpen = useAtlas((s) => s.setAgentOpen);
  const messages = useAtlas((s) => s.messages);
  const busy = useAtlas((s) => s.agentBusy);
  const reset = useAtlas((s) => s.resetConversation);

  const [text, setText] = useState('');
  const [provider, setProvider] = useState<{ configured: boolean; provider: string; model?: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setProvider(d))
      .catch(() => setProvider({ configured: false, provider: 'none' }));
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  if (!open) return null;

  const submit = (value: string) => {
    const v = value.trim();
    if (!v || busy) return;
    setText('');
    void sendUserTurn(v);
  };

  return (
    <aside className="agent-panel">
      <div className="agent-head">
        <div className="agent-title">
          <span className="agent-mark">◈</span> The Navigator
          <span className="agent-status">
            {provider?.configured ? `${provider.provider} · ${provider.model}` : 'local planner'}
          </span>
        </div>
        <div className="agent-head-actions">
          <button className="icon-btn" title="Clear conversation" onClick={reset}>
            ⌫
          </button>
          <button className="icon-btn" title="Close" onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>
      </div>

      <div className="agent-scroll" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="agent-intro">
            <p>
              I pilot the atlas. Ask me to fly you somewhere, reveal how ideas connect, trace a path across
              branches, or blend two concepts into something new.
            </p>
            {!provider?.configured && (
              <p className="agent-note">
                No model is configured, so I'm running the built-in local planner — navigation and
                idea-blending still work. Wire up LM Studio / vLLM / Anthropic in <code>server/.env</code> for
                full conversation.
              </p>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`msg msg-${m.role}`}>
            <div className="msg-body">
              {m.role === 'assistant' ? <MarkdownLite text={m.content} /> : <p>{m.content}</p>}
            </div>
            {m.actions && m.actions.length > 0 && (
              <div className="msg-actions">
                {m.actions.map((a, j) => (
                  <span key={j} className="action-pill">
                    {a}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {busy && (
          <div className="msg msg-assistant">
            <div className="msg-body typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>

      {messages.length === 0 && (
        <div className="agent-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion" onClick={() => submit(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="agent-input-row"
        onSubmit={(e) => {
          e.preventDefault();
          submit(text);
        }}
      >
        <input
          className="agent-input"
          placeholder="Ask the Navigator…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
        />
        <button className="btn btn-accent" type="submit" disabled={busy || !text.trim()}>
          Send
        </button>
      </form>
    </aside>
  );
}
