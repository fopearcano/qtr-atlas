# QTR Atlas — Roadmap

The atlas is designed to grow from an explorable encyclopedia into a full
cross-concept knowledge engine. Phases are cumulative; this build delivers Phase 0
and most of Phase 1.

## Phase 0 — Foundation ✅ (this build)

- [x] Ontology & cosmology mapping (`filament → supercluster → galaxy → star → system`)
- [x] Knowledge core: indexed graph, deterministic 3D layout, cross-concept queries, fuzzy search
- [x] 3D universe: instanced LOD rendering, filament threads, bloom, fly-to camera
- [x] Two deep filaments seeded & fact-checked: **Literature & Cinema**, **Science & Technology**
- [x] Four thread filaments seeded for a complete sky: Philosophy, Mathematics, Art & Music, History & Society
- [x] Navigation: command palette, breadcrumb + level HUD, filament filters, detail card, deep-link by URL
- [x] AI agent: provider-agnostic control server (Anthropic / OpenAI-compatible / LM Studio / vLLM), tool-calling to drive the atlas, local-planner fallback

## Phase 1 — Depth & polish

- [ ] Expand every filament to full depth; add remaining branches (Medicine, Law, Economics, Religion, Linguistics)
- [ ] Rich node pages (images, timelines, embedded media) on deep focus
- [ ] Edge bundling for cleaner cross-filament threads at scale
- [ ] Guided "constellations": curated tours across the graph (e.g. *The Prometheus Thread*)
- [ ] Persistence: user-created nodes/edges saved to a backing store

## Phase 2 — The cross-concept engine

- [ ] Vector embeddings per node → semantic neighbors & "surprising connection" discovery
- [ ] Automatic cross-link suggestion with human-in-the-loop confirmation
- [ ] Concept-blending ("developer") with structured output: problem, mechanism, precedent, risk
- [ ] Graph analytics: centrality, bridges, thematic communities, "missing link" detection over voids

## Phase 3 — Collaborative & generative

- [ ] Multi-user shared universe with presence
- [ ] Agent as external control surface: a browser bridge (page ↔ control-server WebSocket) so LibreChat or other external agents can execute atlas tools and pilot the universe
- [ ] Agent-authored expansions reviewed and merged like pull requests
- [ ] Import pipelines (Wikipedia, Wikidata, arXiv, OpenLibrary) with provenance
- [ ] Export a "constellation" as an essay, syllabus, or research brief

## Design principles

1. **One way to move the universe.** Humans and the agent mutate the same store.
2. **Cross-connections are first-class.** The void between clusters is the product.
3. **Grounded generation.** Every generated idea cites real atlas content.
4. **Provider-agnostic AI.** Local or hosted models, swappable by config.
5. **Deterministic & shareable.** The same seed yields the same universe; any view is a URL.
