import type { KnowledgeNode } from './ontology';

/**
 * Lightweight fuzzy search over the atlas. No dependencies — scores exact,
 * prefix, token, tag, and substring matches over labels, tags, and summaries.
 */

export interface SearchDoc {
  node: KnowledgeNode;
  label: string;
  tags: string;
  summary: string;
  people: string;
}

export interface SearchResult {
  node: KnowledgeNode;
  score: number;
}

export function buildSearchDocs(nodes: KnowledgeNode[]): SearchDoc[] {
  return nodes.map((node) => ({
    node,
    label: node.label.toLowerCase(),
    tags: (node.tags ?? []).join(' ').toLowerCase(),
    summary: (node.summary ?? '').toLowerCase(),
    people: (node.people ?? []).join(' ').toLowerCase(),
  }));
}

export function searchDocs(
  docs: SearchDoc[],
  query: string,
  limit = 20,
): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);

  const results: SearchResult[] = [];
  for (const doc of docs) {
    let score = 0;

    if (doc.label === q) score += 100;
    else if (doc.label.startsWith(q)) score += 60;
    else if (doc.label.includes(q)) score += 35;

    for (const term of terms) {
      if (doc.label.includes(term)) score += 12;
      if (doc.tags.includes(term)) score += 8;
      if (doc.people.includes(term)) score += 7;
      if (doc.summary.includes(term)) score += 3;
    }

    // Prefer higher-level (bigger) nodes on ties, so a whole galaxy outranks a
    // single work when both merely contain the term.
    if (score > 0) {
      const levelBoost =
        { filament: 5, supercluster: 4, galaxy: 3, star: 2, system: 1 }[
          doc.node.level
        ] ?? 0;
      results.push({ node: doc.node, score: score + levelBoost * 0.5 });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
