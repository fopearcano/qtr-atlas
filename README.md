<div align="center">

# ✦ QTR Atlas

### An explorable universe of knowledge

*Branches of knowledge are cosmic **filaments**. Domains are **superclusters**, fields are **galaxies**, ideas are **stars**, and works are the **planetary systems** that orbit them. The **void between** — the missing connection — is the point.*

</div>

---

QTR Atlas is a web-based **3D atlas of knowledge**: not just a visual encyclopedia that reveals cross-connections, but a **cross-concept base system** you can navigate, query, and *develop new ideas* inside — piloted by a chatty AI agent.

Two branches are developed in depth:

- **Literature & Cinema** — *the myth of today.* The stories a civilization tells itself.
- **Science & Technology** — *the god of today.* The interrogation of nature and its instruments.

Four more (Philosophy, Mathematics, Art & Music, History & Society) thread through as connective tissue, so the cross-filament links — *Frankenstein → AI ethics → Blade Runner*, *relativity → non-Euclidean geometry → modern art* — have somewhere real to reach.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173  — the atlas runs immediately
```

The atlas is fully usable with **no AI model configured** — navigation, search, path-finding, and idea-blending all work through the built-in local planner. To enable the full conversational agent:

```bash
cp server/.env.example server/.env   # then fill in ONE provider (LM Studio / vLLM / Anthropic / OpenAI)
npm run start                         # runs the web app + control server together
```

See **[docs/AGENT.md](docs/AGENT.md)** for provider setup and LibreChat integration.

## What you can do

- **Fly through the cosmos.** Click any node to descend a level; drag to orbit; scroll to zoom. The camera flies smoothly between branches, domains, fields, concepts, and works.
- **Search everything.** `⌘K` opens a command palette over the whole graph.
- **Reveal cross-connections.** Select a node to light up its links across the universe — including the surprising cross-branch ones.
- **Trace conceptual paths.** Ask how any two ideas connect and watch the route light up across filaments.
- **Develop new ideas.** Blend any two concepts into a proposed premise, mechanism, and productive tension.
- **Pilot by conversation.** The **◈ Navigator** agent drives all of the above from natural language: *"Take me to quantum mechanics and show how it connects to science fiction."*

## How it's built

Three cooperating systems — a framework-agnostic **knowledge core**, a **3D universe** (React Three Fiber + Three.js + bloom), and a provider-agnostic **AI agent** — all mutating one shared store, so a human and the agent move the universe the exact same way.

```
src/
  core/     ontology · indexed graph · deterministic 3D layout · cross-concept queries · search
  data/     filament definitions · content packs · the merge/validate loader
  three/    the instanced universe · edges · labels · camera rig · bloom
  state/    the single zustand store (UI and agent share it)
  agent/    tool executor · client loop · zero-model local planner
  ui/       top bar · breadcrumb · legend/filter · detail card · command palette · agent panel
server/     dependency-free control server (Anthropic / OpenAI-compatible proxy)
docs/       ONTOLOGY · ARCHITECTURE · AGENT · ROADMAP
```

Full design docs:

- **[docs/ONTOLOGY.md](docs/ONTOLOGY.md)** — the cosmology → knowledge mapping and the data model.
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — the three systems and how they fit together.
- **[docs/AGENT.md](docs/AGENT.md)** — the agent's tools, providers, and LibreChat.
- **[docs/ROADMAP.md](docs/ROADMAP.md)** — where this is going.

## Extending the atlas

Knowledge is data. Add a `{ nodes, edges }` content pack conforming to [`src/core/ontology.ts`](src/core/ontology.ts) and the loader merges, validates, and lays it out automatically — new branches simply appear as new threads in the cosmic web. See [docs/ONTOLOGY.md](docs/ONTOLOGY.md#adding-knowledge).

## Scripts

| command | what it does |
| --- | --- |
| `npm run dev` | web app (Vite) |
| `npm run server` | control server only |
| `npm run start` | web app + control server together |
| `npm run build` | typecheck + production build |
| `npm run data:validate` | structural report on the generated content pack |
