import type { AtlasGraph } from './graph';
import type { KnowledgeEdge, KnowledgeNode } from './ontology';

/**
 * The cross-concept engine.
 *
 * These functions turn the atlas from an encyclopedia into a *base system*:
 * they surface the connections between ideas, trace conceptual paths across
 * filaments, and blend two concepts into a proposed new idea.
 */

/** Direct cross-connections linking two nodes. */
export function connectionsBetween(
  graph: AtlasGraph,
  a: string,
  b: string,
): KnowledgeEdge[] {
  return graph
    .edgesOf(a)
    .filter((e) => e.source === b || e.target === b);
}

export interface PathStep {
  node: KnowledgeNode;
  /** How we arrived here from the previous step. */
  via?: { type: string; label?: string };
}

/**
 * Shortest conceptual path between two ideas, traversing both cross-connections
 * and containment (parent/child). BFS — returns [] if disconnected.
 */
export function findPath(
  graph: AtlasGraph,
  from: string,
  to: string,
): PathStep[] {
  if (!graph.has(from) || !graph.has(to)) return [];
  if (from === to) {
    const n = graph.get(from);
    return n ? [{ node: n }] : [];
  }

  const prev = new Map<string, { id: string; type: string; label?: string }>();
  const seen = new Set<string>([from]);
  const queue: string[] = [from];

  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;

    // Neighbors via cross-connections.
    for (const { node, edge } of graph.neighbors(cur)) {
      if (!seen.has(node.id)) {
        seen.add(node.id);
        prev.set(node.id, { id: cur, type: edge.type, label: edge.label });
        queue.push(node.id);
      }
    }
    // Neighbors via containment (both directions).
    const parent = graph.parent(cur);
    const kids = graph.children(cur);
    const containment = [
      ...(parent ? [parent] : []),
      ...kids,
    ];
    for (const node of containment) {
      if (!seen.has(node.id)) {
        seen.add(node.id);
        prev.set(node.id, { id: cur, type: 'contains', label: undefined });
        queue.push(node.id);
      }
    }
  }

  if (!seen.has(to)) return [];

  // Reconstruct.
  const chain: string[] = [];
  let cur: string | undefined = to;
  let guard = 0;
  while (cur && guard++ < 1000) {
    chain.push(cur);
    cur = prev.get(cur)?.id;
    if (cur === from) {
      chain.push(from);
      break;
    }
  }
  chain.reverse();

  return chain.map((id, i) => {
    const node = graph.get(id)!;
    if (i === 0) return { node };
    const p = prev.get(id);
    return { node, via: p ? { type: p.type, label: p.label } : undefined };
  });
}

/** Tags two nodes share. */
export function sharedThemes(
  graph: AtlasGraph,
  a: string,
  b: string,
): string[] {
  const na = graph.get(a);
  const nb = graph.get(b);
  if (!na || !nb) return [];
  const setB = new Set((nb.tags ?? []).map((t) => t.toLowerCase()));
  return (na.tags ?? []).filter((t) => setB.has(t.toLowerCase()));
}

export interface Related {
  node: KnowledgeNode;
  score: number;
  sharedTags: string[];
}

/** Nodes thematically related to `id` by shared tags (excludes descendants/ancestors of the same field to favor cross-links). */
export function relatedByTag(
  graph: AtlasGraph,
  id: string,
  limit = 12,
): Related[] {
  const node = graph.get(id);
  if (!node) return [];
  const tags = new Set((node.tags ?? []).map((t) => t.toLowerCase()));
  if (!tags.size) return [];

  const scored: Related[] = [];
  for (const other of graph.nodes) {
    if (other.id === id) continue;
    const otherTags = (other.tags ?? []).map((t) => t.toLowerCase());
    const shared = otherTags.filter((t) => tags.has(t));
    if (!shared.length) continue;
    // Reward cross-filament relations and shared-tag count.
    const crossBonus = other.filamentId !== node.filamentId ? 1.6 : 1;
    scored.push({
      node: other,
      score: shared.length * crossBonus,
      sharedTags: shared,
    });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

export interface DevelopedIdea {
  title: string;
  premise: string;
  mechanism: string;
  tension: string;
  sharedThemes: string[];
  seeds: [KnowledgeNode, KnowledgeNode];
}

/**
 * The "developer": blend two concepts into a proposed new idea, locally and
 * deterministically. This is the zero-model fallback; the AI agent produces a
 * richer version, but this always works and is grounded in real node content.
 */
export function developIdea(
  graph: AtlasGraph,
  aId: string,
  bId: string,
): DevelopedIdea | null {
  const a = graph.get(aId);
  const b = graph.get(bId);
  if (!a || !b) return null;

  const themes = sharedThemes(graph, aId, bId);
  const aKey = a.keyIdeas?.[0] ?? a.label;
  const bKey = b.keyIdeas?.[0] ?? b.label;
  const bridge = themes[0];

  const title = `${a.label} × ${b.label}`;
  const premise = bridge
    ? `Both ${a.label} and ${b.label} turn on the idea of "${bridge}". What if that shared thread were the seed of a single work or research program?`
    : `Force a collision between ${a.label} (${a.summary}) and ${b.label} (${b.summary}) and see what survives the impact.`;
  const mechanism = `Take the mechanism of ${a.label} — ${aKey} — and re-express it through ${b.label} — ${bKey}. The structure of one becomes the content of the other.`;
  const tension = `The productive friction: ${a.filamentId === b.filamentId ? 'these sit in the same branch but at different scales' : `one belongs to "${a.filamentId}", the other to "${b.filamentId}" — a genuine cross-filament leap`}. Resolve that tension and you have something new.`;

  return {
    title,
    premise,
    mechanism,
    tension,
    sharedThemes: themes,
    seeds: [a, b],
  };
}

/** Every cross-filament edge in the atlas (the "surprising" connections). */
export function crossFilamentEdges(graph: AtlasGraph): KnowledgeEdge[] {
  return graph.edges.filter((e) => e.crossFilament);
}
