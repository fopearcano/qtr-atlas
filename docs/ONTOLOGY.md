# QTR Atlas — Ontology & Cosmology

The atlas maps **all of knowledge** onto the structure of the physical universe.
This is not decoration: each cosmic scale is a well-defined *level of knowledge*,
and the cosmic web of **filaments** encodes both the branches of knowledge and
the cross-connections between them.

## The scale mapping

| Cosmic scale     | Knowledge level          | Meaning                                              | Example                                             |
| ---------------- | ------------------------ | --------------------------------------------------- | --------------------------------------------------- |
| **Universe**     | The Atlas                | Everything; the implicit root                       | —                                                   |
| **Filament**     | Branch of knowledge      | A great thread of the cosmic web                    | *Literature & Cinema*, *Science & Technology*       |
| **Supercluster** | Domain                   | A major domain within a branch                      | *The Novel*, *Physics*                              |
| **Galaxy**       | Field / movement / school| A field, movement, or school within a domain        | *Modernism*, *Quantum Mechanics*                    |
| **Star**         | Topic / concept / figure | A concept, topic, or figure within a field          | *Stream of consciousness*, *Wave–particle duality* |
| **System**       | Work / instance          | A concrete work or artifact orbiting a star         | *Ulysses*, *Schrödinger's cat*                      |

**Containment** (`parentId`) runs strictly downward:
`filament → supercluster → galaxy → star → system`.

**Cross-connections** (`KnowledgeEdge`) run *anywhere* — up, down, sideways, and
crucially **across filaments**. These edges are the whole point of the atlas as a
cross-concept engine: the thread from *Frankenstein* (Literature) to *AI ethics*
(Technology) to *Blade Runner* (Cinema) is a first-class object, not an accident.

## Why cosmology?

- **Scale-invariance mirrors knowledge.** You can zoom from a whole branch down to
  a single work without changing the interaction model — just as the universe is
  self-similar from superclusters to solar systems.
- **The cosmic web *is* a graph.** Real large-scale structure is filaments of
  matter connecting clusters across voids. Knowledge has exactly this texture:
  dense fields connected by sparse but load-bearing threads of influence.
- **Voids are meaningful.** Empty space between clusters invites the question the
  atlas is built to provoke: *what connection is missing here?*

## The two deep filaments

This build develops two branches in depth, chosen for their thematic weight:

- **Literature & Cinema — "the myth of today."** The stories a civilization tells
  itself. Where myth, once cosmic, now runs on the screen and the page.
- **Science & Technology — "the god of today."** The systematic interrogation of
  nature and the instruments that reshape the world.

The remaining filaments — *Philosophy*, *Mathematics*, *Art & Music*,
*History & Society* — are seeded as threads so the universe reads as whole and the
cross-filament connections have somewhere real to reach. Each is extensible with
its own content pack.

## Edge types

Connections are typed so the graph is queryable, not just pretty:

`influence`, `adaptation`, `shared-theme`, `analogous`, `cites`, `inspired-by`,
`contrasts`, `depicts`, `critiques`, `realizes`, `precedes`.

Every edge carries a human-readable `label` explaining *why* the connection
exists, a `weight` (0–1) for its strength, and a computed `crossFilament` flag.

## Adding knowledge

A content pack is a `{ nodes, edges }` object conforming to
[`src/core/ontology.ts`](../src/core/ontology.ts). Rules:

1. Every non-filament node has a `parentId` pointing one level up.
2. Every node carries a `filamentId` (its branch — drives color).
3. Ids are stable, dotted slugs prefixed by domain, e.g. `sci.physics.quantum.entanglement`.
4. Cross-connections reference node ids and should carry an explanatory `label`.
5. Prefer canonical, verifiable content; use `tags` liberally to enable linking.
