# QTR Atlas — The AI Agent ("The Navigator")

The atlas ships with a chatty AI agent that can **navigate and control the entire
universe** through natural language, and act as a research/idea-development
partner over the knowledge graph.

## What it can do

The agent is given a toolset that maps onto the atlas store. When it calls a tool,
the universe responds:

| Tool                    | Effect                                                                 |
| ----------------------- | ---------------------------------------------------------------------- |
| `search`                | Fuzzy-search the graph; returns candidate nodes                        |
| `navigate` / `focus`    | Fly the camera to a node and enter its level                           |
| `highlight_connections` | Light up a node's cross-connections                                    |
| `find_path`             | Trace the conceptual path between two ideas across filaments           |
| `filter_filament`       | Isolate / dim branches of knowledge                                    |
| `develop_idea`          | Blend two concepts into a proposed *new* idea (the "developer")        |
| `explain`               | Return a grounded explanation of a node using graph context           |
| `reset_view`            | Return to the universe overview                                        |

So the user can say things like:

> "Take me to quantum mechanics and show how it connects to science fiction."
> "What links Frankenstein to modern AI?"
> "Blend film noir with information theory and pitch me a new idea."

…and the agent drives the camera, lights the edges, and narrates.

## Providers — bring your own model

The browser never holds an API key. It calls the local **control server**
(`server/index.mjs`), which is provider-agnostic. Configure with env vars
(`server/.env`, see `server/.env.example`):

### Option A — Local model via LM Studio or vLLM (OpenAI-compatible)

```bash
# server/.env
ATLAS_PROVIDER=openai
OPENAI_BASE_URL=http://localhost:1234/v1     # LM Studio default
# OPENAI_BASE_URL=http://localhost:8000/v1   # vLLM default
OPENAI_API_KEY=lm-studio                      # any non-empty string for LM Studio
ATLAS_MODEL=your-local-model-id
```

Start LM Studio's local server (or `vllm serve <model> --port 8000`), then
`npm run start`.

### Option B — Anthropic API

```bash
# server/.env
ATLAS_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ATLAS_MODEL=claude-sonnet-5
```

### Option C — OpenAI API

```bash
# server/.env
ATLAS_PROVIDER=openai
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=sk-...
ATLAS_MODEL=gpt-4o
```

If no provider is configured, the agent falls back to a **built-in local planner**
that still executes atlas commands from natural language using the graph itself —
so navigation and idea-blending work with zero model configured. You get the full
LLM experience once you point it at a model.

## Using LibreChat with the atlas

The built-in **Navigator** panel is the ready-to-use control surface: it already
speaks to LM Studio, vLLM, Anthropic, and OpenAI through the control server, and
executes tool calls directly against the live atlas. It's the fastest path and
needs no extra services.

[LibreChat](https://www.librechat.ai/) is worth wiring in when you want its
conversation management, presets, and multi-model routing *around* the atlas. The
integration points are:

- **The tool contract is public.** `GET /api/agent/tools` returns the exact
  OpenAI-style function spec the Navigator uses. Register it as LibreChat
  "actions" so your LibreChat model can emit the same `focus_node`,
  `find_path`, `develop_idea`, … calls.
- **Execution happens in the browser.** Atlas tools move the camera and mutate
  the store, so they must run in the page — the control server is deliberately a
  stateless model proxy and does not execute tools. To let a LibreChat model
  drive the universe, forward its tool-call output to the open atlas tab over a
  browser bridge (a WebSocket from the page to the control server that calls
  `executeTool`). That bridge is a small, well-defined addition — see
  [ROADMAP](./ROADMAP.md) (Phase 3, "agent as external control surface").

Until that bridge is added, point LibreChat at your model for open-ended chat and
use the Navigator panel to actually pilot the atlas — both can target the same
LM Studio / vLLM / Anthropic / OpenAI backend.

## Safety & grounding

- The agent is **grounded in the graph**: `explain` and `develop_idea` are handed
  the actual node/edge context so answers cite real atlas content.
- Tool calls only ever mutate *view* state (camera, highlights, filters) or append
  *proposed* nodes clearly tagged as agent-generated — it cannot silently rewrite
  the curated knowledge base.
