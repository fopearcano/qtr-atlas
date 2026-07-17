# QTR Atlas — Architecture

The atlas is three cooperating systems: a **knowledge core**, a **3D universe**,
and an **AI agent** that can drive both.

```
                          ┌─────────────────────────────────────────────┐
                          │                  BROWSER                     │
                          │                                              │
   ┌───────────────┐      │   ┌──────────────┐      ┌────────────────┐   │
   │ content packs │─────▶│   │ knowledge    │◀────▶│  3D universe   │   │
   │ (JSON / TS)   │      │   │ core (graph, │      │  (r3f + three) │   │
   └───────────────┘      │   │ layout,      │      └────────────────┘   │
                          │   │ queries)     │              ▲            │
                          │   └──────┬───────┘              │            │
                          │          │                      │            │
                          │          ▼                      │            │
                          │   ┌──────────────┐      ┌────────────────┐   │
                          │   │ atlas store  │◀────▶│  navigation +  │   │
                          │   │  (zustand)   │      │  HUD + search  │   │
                          │   └──────┬───────┘      └────────────────┘   │
                          │          │                      ▲            │
                          │          ▼                      │            │
                          │   ┌──────────────┐              │            │
                          │   │  AI agent    │──────────────┘            │
                          │   │  (tools →    │   controls the atlas      │
                          │   │  atlas ops)  │                           │
                          │   └──────┬───────┘                           │
                          └──────────┼──────────────────────────────────┘
                                     │  /api/agent/chat
                                     ▼
                          ┌───────────────────────┐
                          │  control server        │   keys stay here
                          │  (Node, provider-       │──▶ Anthropic API
                          │   agnostic proxy)       │──▶ OpenAI-compatible
                          └───────────────────────┘     (LM Studio / vLLM)
```

## Layers

### 1. Knowledge core — `src/core/`

Framework-agnostic TypeScript. No React, no Three.js. This is the brain.

- **`ontology.ts`** — the type system and cosmology mapping (the contract).
- **`graph.ts`** — `AtlasGraph`: indexed store over nodes & edges. Children,
  ancestors, neighbors, adjacency, filament rollups — all O(1)/O(deg) lookups.
- **`layout.ts`** — deterministic 3D placement. Filaments are laid out as threads
  radiating through the volume; descendants are packed into nested spherical
  shells around their parent (the "enclosed levels"). Deterministic seeding means
  the universe is stable across reloads and shareable by URL.
- **`queries.ts`** — the cross-concept engine: `connectionsBetween`, conceptual
  `path` (BFS over edges), `sharedThemes`, `relatedByTag`, and `developIdea`
  (local conceptual blending of two nodes into a proposed new idea).
- **`search.ts`** — fast fuzzy search over labels, tags, and summaries.

### 2. 3D universe — `src/three/`

[`@react-three/fiber`](https://r3f.docs.pmnd.rs) + `three` +
`@react-three/postprocessing` (bloom).

- **Level-of-detail rendering.** Only the *active shell* renders as interactive
  meshes; deeper levels are instanced point-clouds until you zoom in. This keeps
  hundreds–thousands of nodes at 60fps.
- **`Universe.tsx`** — the canvas, camera rig, starfield, bloom.
- **`Nodes.tsx`** — instanced node rendering with per-level sizing & filament color.
- **`Filaments.tsx`** — the connective lines (containment + cross-links).
- **`CameraRig.tsx`** — smooth fly-to / focus transitions driven by the store.

### 3. Navigation & UI — `src/ui/`

- Command palette search (`⌘K`), breadcrumb + level HUD, filament legend/filters,
  a detail card for the focused node, and the agent chat panel.

### 4. AI agent — `src/agent/` + `server/`

- **Provider-agnostic.** The browser talks only to `/api/agent/chat`. The Node
  **control server** (`server/index.mjs`) fans out to Anthropic *or* any
  OpenAI-compatible endpoint (LM Studio, vLLM, OpenAI) based on env config, so API
  keys never touch the client.
- **Tool calling drives the atlas.** The agent is given a toolset
  (`navigate`, `search`, `focus`, `highlight_connections`, `filter_filament`,
  `find_path`, `develop_idea`, `explain`, `reset_view`). Tool calls are executed
  against the atlas store, so the agent *controls* the universe — the user can say
  "take me to the quantum galaxy and show how it connects to science fiction" and
  the camera flies there with the links lit up.
- **LibreChat compatible.** The same tool schema is exposed as an OpenAI-style
  function spec, so LibreChat (pointed at LM Studio/vLLM/Anthropic) can be wired in
  as an external control surface — see [AGENT.md](./AGENT.md).

## State flow

`zustand` (`src/state/atlasStore.ts`) is the single source of truth for view
state: `focusId`, `activeLevel`, `filamentFilter`, `highlightedEdges`, `selection`,
camera target. Both the UI and the AI agent mutate the atlas through the same
store actions — there is exactly one way to move the universe, and both a human
and the agent use it.

## Data pipeline

Content packs live in `src/data/content/`. Hand-authored context (the four thread
filaments) is a typed TS module; the two deep filaments are generated & fact-checked
offline and stored as JSON. `src/data/loadAtlas.ts` merges every pack, validates
referential integrity (drops dangling edges, repairs parents), computes
`crossFilament`, and hands a single `AtlasGraph` to the app.
