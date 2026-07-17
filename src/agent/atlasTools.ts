import { atlasApi } from '@/state/atlasStore';
import { FILAMENTS } from '@/data/filaments';
import type { KnowledgeNode } from '@/core/ontology';

/**
 * The agent's hands. Every tool mutates or reads the SAME atlas store the UI
 * uses, so when the agent calls a tool the universe moves for real. Id-taking
 * tools also accept a `query` and resolve it via search, so the model never has
 * to know exact ids.
 */

export interface ToolResult {
  ok: boolean;
  message?: string;
  [k: string]: unknown;
}

function brief(n: KnowledgeNode) {
  return {
    id: n.id,
    label: n.label,
    level: n.level,
    filament: n.filamentId,
    summary: n.summary,
  };
}

/** Resolve an explicit id or a free-text query to a node id. */
function resolve(idOrQuery?: string): string | null {
  if (!idOrQuery) return null;
  const s = atlasApi();
  if (s.atlas.has(idOrQuery)) return idOrQuery;
  const hits = s.runSearch(idOrQuery);
  return hits[0]?.node.id ?? null;
}

function resolveFilament(nameOrId?: string): string | null {
  if (!nameOrId) return null;
  const q = nameOrId.toLowerCase();
  const f =
    FILAMENTS.find((f) => f.id === nameOrId) ??
    FILAMENTS.find((f) => f.label.toLowerCase().includes(q)) ??
    FILAMENTS.find((f) => f.id.includes(q));
  return f?.id ?? null;
}

type Args = Record<string, unknown>;
const str = (a: Args, k: string) => (typeof a[k] === 'string' ? (a[k] as string) : undefined);
const num = (a: Args, k: string) => (typeof a[k] === 'number' ? (a[k] as number) : undefined);

export const TOOL_NAMES = [
  'search_atlas',
  'focus_node',
  'highlight_connections',
  'find_path',
  'filter_filament',
  'develop_idea',
  'list_children',
  'get_node',
  'reset_view',
] as const;

export function executeTool(name: string, args: Args = {}): ToolResult {
  const s = atlasApi();

  switch (name) {
    case 'search_atlas': {
      const q = str(args, 'query') ?? '';
      const results = s.runSearch(q).slice(0, num(args, 'limit') ?? 8);
      return {
        ok: true,
        count: results.length,
        results: results.map((r) => brief(r.node)),
      };
    }

    case 'focus_node': {
      const id = resolve(str(args, 'id') ?? str(args, 'query'));
      if (!id) return { ok: false, message: 'No matching node found.' };
      s.focusNode(id);
      const node = s.atlas.get(id)!;
      return {
        ok: true,
        message: `Flew to ${node.label}.`,
        node: brief(node),
        children: s.atlas.children(id).map(brief),
        connections: s.atlas.neighbors(id).map((n) => ({
          ...brief(n.node),
          via: n.edge.type,
          why: n.edge.label,
        })),
      };
    }

    case 'highlight_connections': {
      const id = resolve(str(args, 'id') ?? str(args, 'query'));
      if (!id) return { ok: false, message: 'No matching node found.' };
      s.focusNode(id, { select: true });
      const count = s.highlightConnections(id);
      const node = s.atlas.get(id)!;
      return {
        ok: true,
        message: `Highlighted ${count} connection(s) for ${node.label}.`,
        node: brief(node),
        connections: s.atlas.neighbors(id).map((n) => ({
          ...brief(n.node),
          via: n.edge.type,
          why: n.edge.label,
        })),
      };
    }

    case 'find_path': {
      const from = resolve(str(args, 'from'));
      const to = resolve(str(args, 'to'));
      if (!from || !to) return { ok: false, message: 'Could not resolve both endpoints.' };
      const steps = s.tracePath(from, to);
      if (!steps.length) return { ok: true, connected: false, message: 'No path found between them.' };
      s.focusNode(from, { select: false });
      return {
        ok: true,
        connected: true,
        length: steps.length,
        path: steps.map((st) => ({
          id: st.node.id,
          label: st.node.label,
          via: st.via?.type,
          why: st.via?.label,
        })),
      };
    }

    case 'filter_filament': {
      const mode = str(args, 'mode') ?? 'solo';
      if (mode === 'all') {
        s.soloFilament(null);
        return { ok: true, message: 'Showing all branches.' };
      }
      const fil = resolveFilament(str(args, 'filament'));
      if (!fil) return { ok: false, message: 'Unknown branch.' };
      if (mode === 'toggle') s.toggleFilament(fil);
      else s.soloFilament(fil);
      return { ok: true, message: `Filter (${mode}) applied to ${fil}.`, filament: fil };
    }

    case 'develop_idea': {
      const a = resolve(str(args, 'a'));
      const b = resolve(str(args, 'b'));
      if (!a || !b) return { ok: false, message: 'Could not resolve both concepts.' };
      const idea = s.blend(a, b);
      if (!idea) return { ok: false, message: 'Could not blend those.' };
      s.tracePath(a, b);
      return {
        ok: true,
        seedA: brief(idea.seeds[0]),
        seedB: brief(idea.seeds[1]),
        sharedThemes: idea.sharedThemes,
        premise: idea.premise,
        mechanism: idea.mechanism,
        tension: idea.tension,
      };
    }

    case 'list_children': {
      const id = resolve(str(args, 'id') ?? str(args, 'query'));
      if (!id) return { ok: false, message: 'No matching node found.' };
      return { ok: true, children: s.atlas.children(id).map(brief) };
    }

    case 'get_node': {
      const id = resolve(str(args, 'id') ?? str(args, 'query'));
      if (!id) return { ok: false, message: 'No matching node found.' };
      const n = s.atlas.get(id)!;
      return {
        ok: true,
        node: {
          ...brief(n),
          description: n.description,
          tags: n.tags,
          year: n.year,
          people: n.people,
          keyIdeas: n.keyIdeas,
        },
        breadcrumb: s.atlas.breadcrumb(id).map((x) => x.label),
        connections: s.atlas.neighbors(id).map((x) => ({
          ...brief(x.node),
          via: x.edge.type,
          why: x.edge.label,
        })),
        related: s.related(id).slice(0, 6).map((r) => ({ ...brief(r.node), sharedTags: r.sharedTags })),
      };
    }

    case 'reset_view': {
      s.resetView();
      return { ok: true, message: 'Returned to the universe overview.' };
    }

    default:
      return { ok: false, message: `Unknown tool: ${name}` };
  }
}
