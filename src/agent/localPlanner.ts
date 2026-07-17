import { executeTool, type ToolResult } from './atlasTools';
import { FILAMENTS } from '@/data/filaments';

/**
 * A zero-dependency, zero-model natural-language planner. It parses intent and
 * drives the same atlas tools the LLM uses, so navigation, path-finding, and
 * idea-blending all work even with no model configured. When a provider is
 * wired up (see docs/AGENT.md) the LLM takes over for richer conversation.
 */

export interface PlanResult {
  text: string;
  actions: string[];
}

function clean(s: string): string {
  return s
    .trim()
    .replace(/^["'`]|["'`]$/g, '')
    .replace(/[.?!,;:]+$/g, '')
    .replace(/^\s*(the|a|an|please|me)\s+/i, '')
    .replace(/\s+please$/i, '')
    .trim();
}

function matchFilament(t: string): string | null {
  if (/\b(literature|cinema|film|movie|novel|poetry|story|myth)\b/.test(t)) return 'lit-cinema';
  if (/\b(science|tech|technology|physics|biology|comput|engineering)\b/.test(t)) return 'science-tech';
  if (/\bphilosoph/.test(t)) return 'philosophy';
  if (/\b(math|mathematic|geometry|logic)\b/.test(t)) return 'mathematics';
  if (/\b(art|music|painting|visual)\b/.test(t)) return 'arts-music';
  if (/\b(history|society|social|economic|civilization)\b/.test(t)) return 'history-society';
  for (const f of FILAMENTS) if (t.includes(f.label.toLowerCase())) return f.id;
  return null;
}

function extractPair(t: string, re: RegExp): [string, string] | null {
  const m = t.match(re);
  if (!m || !m[1] || !m[2]) return null;
  return [clean(m[1]), clean(m[2])];
}

// ── result formatters ───────────────────────────────────────────────────────
function fmtFocus(r: ToolResult): string {
  if (!r.ok) return String(r.message ?? 'Nothing found.');
  const n = r.node as { label: string; summary: string };
  const kids = (r.children as unknown[]) ?? [];
  const conns = (r.connections as { label: string; via: string }[]) ?? [];
  let out = `**${n.label}** — ${n.summary}`;
  if (kids.length) out += `\n\nIt contains ${kids.length} inner region(s). Click in to descend a level.`;
  if (conns.length) {
    out += `\n\nCross-connections: ${conns.slice(0, 4).map((c) => `${c.label} (${c.via})`).join(', ')}${conns.length > 4 ? '…' : ''}`;
  }
  return out;
}

function fmtConnections(r: ToolResult): string {
  if (!r.ok) return String(r.message ?? 'Nothing found.');
  const n = r.node as { label: string };
  const conns = (r.connections as { label: string; via: string; why?: string }[]) ?? [];
  if (!conns.length) return `**${n.label}** has no cross-connections yet — a void worth filling.`;
  const lines = conns.slice(0, 8).map((c) => `• **${c.label}** — ${c.why ?? c.via}`);
  return `Lit up ${conns.length} connection(s) from **${n.label}**:\n\n${lines.join('\n')}`;
}

function fmtPath(r: ToolResult): string {
  if (!r.ok) return String(r.message ?? 'No path.');
  if (r.connected === false) return String(r.message ?? 'They are not connected.');
  const path = (r.path as { label: string; via?: string; why?: string }[]) ?? [];
  const lines = path.map((s, i) =>
    i === 0 ? `**${s.label}**` : `  → (${s.via}) **${s.label}**${s.why ? ` — ${s.why}` : ''}`,
  );
  return `Traced a ${path.length}-step path:\n\n${lines.join('\n')}`;
}

function fmtIdea(r: ToolResult): string {
  if (!r.ok) return String(r.message ?? 'Could not blend.');
  const a = r.seedA as { label: string };
  const b = r.seedB as { label: string };
  const themes = (r.sharedThemes as string[]) ?? [];
  return [
    `### ${a.label} × ${b.label}`,
    themes.length ? `_Shared threads: ${themes.join(', ')}_` : '',
    ``,
    `**Premise.** ${r.premise}`,
    `**Mechanism.** ${r.mechanism}`,
    `**Tension.** ${r.tension}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function fmtExplain(r: ToolResult): string {
  if (!r.ok) return String(r.message ?? 'Nothing found.');
  const n = r.node as {
    label: string;
    summary: string;
    description?: string;
    people?: string[];
    year?: string | number;
    keyIdeas?: string[];
  };
  const crumb = (r.breadcrumb as string[]) ?? [];
  const conns = (r.connections as { label: string; why?: string }[]) ?? [];
  const parts = [`**${n.label}** — ${n.summary}`];
  if (n.description) parts.push(n.description);
  const meta: string[] = [];
  if (n.year) meta.push(`_${n.year}_`);
  if (n.people?.length) meta.push(n.people.join(', '));
  if (meta.length) parts.push(meta.join(' · '));
  if (n.keyIdeas?.length) parts.push(`Key ideas: ${n.keyIdeas.join('; ')}.`);
  if (crumb.length > 1) parts.push(`_Location: ${crumb.join(' › ')}_`);
  if (conns.length) parts.push(`Connects to: ${conns.slice(0, 5).map((c) => c.label).join(', ')}.`);
  return parts.join('\n\n');
}

export function runLocalPlanner(text: string): PlanResult {
  const t = text.toLowerCase().trim();
  const actions: string[] = [];
  const done = (name: string, textOut: string): PlanResult => {
    actions.push(name);
    return { text: textOut, actions };
  };

  if (/\b(reset|home|overview|zoom out|whole universe|start over|the map)\b/.test(t)) {
    executeTool('reset_view');
    return done('reset_view', 'Returned to the full universe.');
  }
  if (/\ball (branches|filaments)\b/.test(t) || /\bshow everything\b/.test(t)) {
    executeTool('filter_filament', { mode: 'all' });
    return done('filter_filament', 'Showing all branches of knowledge.');
  }

  const fil = matchFilament(t);
  if (/\b(only|just|solo|isolate|show only)\b/.test(t) && fil) {
    executeTool('filter_filament', { mode: 'solo', filament: fil });
    return done('filter_filament', `Isolated the **${fil}** branch. Ask for "all branches" to restore.`);
  }

  const blend =
    extractPair(t, /(?:blend|combine|mix|cross|fuse|merge)\s+(.+?)\s+(?:and|with|x|×)\s+(.+)/);
  if (blend) return done('develop_idea', fmtIdea(executeTool('develop_idea', { a: blend[0], b: blend[1] })));

  const pair =
    extractPair(t, /between\s+(.+?)\s+and\s+(.+)/) ||
    extractPair(t, /(?:path|route|connect|link)\s+(?:from\s+)?(.+?)\s+(?:to|and|with|→)\s+(.+)/);
  if (pair && /\b(path|connect|link|between|route|relationship|how.*(connect|relate|link))\b/.test(t)) {
    return done('find_path', fmtPath(executeTool('find_path', { from: pair[0], to: pair[1] })));
  }

  const conn =
    t.match(/(?:connections?|links?|related|neighbou?rs?)\s+(?:of|for|to|around)\s+(.+)/) ||
    t.match(/how does (.+?) connect/) ||
    t.match(/what connects to (.+)/);
  if (conn) return done('highlight_connections', fmtConnections(executeTool('highlight_connections', { query: clean(conn[1]) })));

  const nav = t.match(/(?:take me to|go to|navigate to|show me|open|jump to|fly to|explore|visit)\s+(.+)/);
  if (nav) return done('focus_node', fmtFocus(executeTool('focus_node', { query: clean(nav[1]) })));

  const expl = t.match(/(?:explain|what(?:'s| is| are)?|tell me about|describe|who (?:is|was))\s+(.+)/);
  if (expl) return done('get_node', fmtExplain(executeTool('get_node', { query: clean(expl[1]) })));

  // Default: treat the whole message as a search + fly-to.
  const r = executeTool('focus_node', { query: t });
  if (r.ok) return done('focus_node', fmtFocus(r));
  return {
    text:
      "I couldn't find that in the atlas. Try a topic (\"quantum mechanics\", \"Blade Runner\"), or ask me to \"connect Frankenstein to AI\" or \"blend film noir and information theory\".",
    actions: [],
  };
}
