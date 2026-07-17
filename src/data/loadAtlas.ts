import { AtlasGraph } from '@/core/graph';
import { computeLayout, type LayoutMap } from '@/core/layout';
import { buildSearchDocs, type SearchDoc } from '@/core/search';
import type {
  KnowledgeEdge,
  KnowledgeGraph,
  KnowledgeNode,
} from '@/core/ontology';
import { isCosmoLevel } from '@/core/ontology';
import { contextGraph } from '@/data/content/context';
import generated from '@/data/content/generated.json';

export interface AtlasBundle {
  atlas: AtlasGraph;
  layout: LayoutMap;
  docs: SearchDoc[];
}

/**
 * Merge every content pack into one validated atlas:
 *  - dedupe nodes by id (context wins for shared ids, e.g. filament roots)
 *  - repair or drop nodes with a missing parent
 *  - drop dangling / self edges, dedupe, and compute `crossFilament`
 * The result is guaranteed referentially consistent before it reaches the app.
 */
export function loadAtlas(): AtlasBundle {
  const rawNodes: KnowledgeNode[] = [
    ...contextGraph.nodes,
    ...((generated as KnowledgeGraph).nodes ?? []),
  ];
  const rawEdges: KnowledgeEdge[] = [
    ...contextGraph.edges,
    ...((generated as KnowledgeGraph).edges ?? []),
  ];

  // 1. Dedupe nodes; keep the first occurrence (context precedes generated).
  const nodeById = new Map<string, KnowledgeNode>();
  for (const n of rawNodes) {
    if (!n || typeof n.id !== 'string' || !isCosmoLevel(n.level)) continue;
    if (!nodeById.has(n.id)) nodeById.set(n.id, n);
  }

  // 2. Repair parents: a non-filament node whose parent is missing is re-homed
  //    onto its filament root (if present) rather than left orphaned.
  const validIds = new Set(nodeById.keys());
  for (const n of nodeById.values()) {
    if (n.level === 'filament') continue;
    if (!n.parentId || !validIds.has(n.parentId)) {
      if (n.filamentId && validIds.has(n.filamentId)) {
        n.parentId = n.filamentId;
      }
    }
  }
  // Drop any still-orphaned non-filament node.
  for (const [id, n] of [...nodeById]) {
    if (n.level !== 'filament' && (!n.parentId || !validIds.has(n.parentId))) {
      nodeById.delete(id);
    }
  }

  const nodes = [...nodeById.values()];
  const finalIds = new Set(nodeById.keys());
  const filamentOf = new Map<string, string>(
    nodes.map((n) => [n.id, n.filamentId]),
  );

  // 3. Validate + dedupe edges; compute crossFilament.
  const edgeById = new Map<string, KnowledgeEdge>();
  const pairSeen = new Set<string>();
  for (const e of rawEdges) {
    if (!e || !finalIds.has(e.source) || !finalIds.has(e.target)) continue;
    if (e.source === e.target) continue;
    const pairKey = [e.source, e.target].sort().join('__') + '::' + e.type;
    if (pairSeen.has(pairKey)) continue;
    pairSeen.add(pairKey);
    const id = e.id ?? `e.${e.source}__${e.type}__${e.target}`;
    edgeById.set(id, {
      ...e,
      id,
      weight: typeof e.weight === 'number' ? e.weight : 0.5,
      crossFilament: filamentOf.get(e.source) !== filamentOf.get(e.target),
    });
  }

  const graph: KnowledgeGraph = {
    nodes,
    edges: [...edgeById.values()],
    meta: {
      name: 'QTR Atlas',
      version: '0.1.0',
      nodeCount: nodes.length,
      edgeCount: edgeById.size,
    },
  };

  const atlas = new AtlasGraph(graph);
  const layout = computeLayout(atlas);
  const docs = buildSearchDocs(nodes);

  return { atlas, layout, docs };
}
