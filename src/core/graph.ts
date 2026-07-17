import type {
  CosmoLevel,
  KnowledgeEdge,
  KnowledgeGraph,
  KnowledgeNode,
} from './ontology';
import { LEVEL_DEPTH } from './ontology';

/**
 * AtlasGraph — an indexed, read-optimized view over a KnowledgeGraph.
 *
 * All lookups (children, parent, ancestors, neighbors, adjacency) are O(1) or
 * O(degree). This is the substrate the layout, queries, search, 3D scene, and
 * AI agent all read from.
 */
export class AtlasGraph {
  readonly nodes: KnowledgeNode[];
  readonly edges: KnowledgeEdge[];

  private readonly byId = new Map<string, KnowledgeNode>();
  private readonly childrenOf = new Map<string, KnowledgeNode[]>();
  private readonly incidentEdges = new Map<string, KnowledgeEdge[]>();
  private readonly byLevel = new Map<CosmoLevel, KnowledgeNode[]>();

  constructor(graph: KnowledgeGraph) {
    this.nodes = graph.nodes;
    this.edges = graph.edges;

    for (const n of this.nodes) {
      this.byId.set(n.id, n);
      const bucket = this.byLevel.get(n.level);
      if (bucket) bucket.push(n);
      else this.byLevel.set(n.level, [n]);
    }
    for (const n of this.nodes) {
      if (n.parentId) {
        const arr = this.childrenOf.get(n.parentId);
        if (arr) arr.push(n);
        else this.childrenOf.set(n.parentId, [n]);
      }
    }
    for (const e of this.edges) {
      const a = this.incidentEdges.get(e.source);
      if (a) a.push(e);
      else this.incidentEdges.set(e.source, [e]);
      const b = this.incidentEdges.get(e.target);
      if (b) b.push(e);
      else this.incidentEdges.set(e.target, [e]);
    }
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  get(id: string): KnowledgeNode | undefined {
    return this.byId.get(id);
  }

  /** All filament (branch) roots. */
  roots(): KnowledgeNode[] {
    return this.byLevel.get('filament') ?? [];
  }

  byLevelOf(level: CosmoLevel): KnowledgeNode[] {
    return this.byLevel.get(level) ?? [];
  }

  children(id: string): KnowledgeNode[] {
    return this.childrenOf.get(id) ?? [];
  }

  parent(id: string): KnowledgeNode | undefined {
    const n = this.byId.get(id);
    if (!n || !n.parentId) return undefined;
    return this.byId.get(n.parentId);
  }

  /** From the node up to (and including) its filament root, nearest first. */
  ancestors(id: string): KnowledgeNode[] {
    const out: KnowledgeNode[] = [];
    let cur = this.parent(id);
    let guard = 0;
    while (cur && guard++ < 16) {
      out.push(cur);
      cur = cur.parentId ? this.byId.get(cur.parentId) : undefined;
    }
    return out;
  }

  /** Root-first path of ancestors including the node itself (breadcrumb order). */
  breadcrumb(id: string): KnowledgeNode[] {
    const node = this.byId.get(id);
    if (!node) return [];
    return [...this.ancestors(id).reverse(), node];
  }

  /** All transitive descendants of a node. */
  descendants(id: string): KnowledgeNode[] {
    const out: KnowledgeNode[] = [];
    const stack = [...this.children(id)];
    let guard = 0;
    while (stack.length && guard++ < 100000) {
      const n = stack.pop()!;
      out.push(n);
      const kids = this.childrenOf.get(n.id);
      if (kids) stack.push(...kids);
    }
    return out;
  }

  /** Cross-connection edges touching this node (excludes containment). */
  edgesOf(id: string): KnowledgeEdge[] {
    return this.incidentEdges.get(id) ?? [];
  }

  /** Nodes connected to `id` by a cross-connection edge. */
  neighbors(id: string): { node: KnowledgeNode; edge: KnowledgeEdge }[] {
    const out: { node: KnowledgeNode; edge: KnowledgeEdge }[] = [];
    for (const e of this.edgesOf(id)) {
      const otherId = e.source === id ? e.target : e.source;
      const node = this.byId.get(otherId);
      if (node) out.push({ node, edge: e });
    }
    return out;
  }

  /** The filament id a node belongs to. */
  filamentOf(id: string): string | undefined {
    return this.byId.get(id)?.filamentId;
  }

  depthOf(id: string): number {
    const n = this.byId.get(id);
    return n ? LEVEL_DEPTH[n.level] : 0;
  }

  get size(): number {
    return this.nodes.length;
  }
}
