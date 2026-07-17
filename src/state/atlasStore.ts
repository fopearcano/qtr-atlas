import { create } from 'zustand';
import type { AtlasGraph } from '@/core/graph';
import type { LayoutMap } from '@/core/layout';
import type { SearchDoc, SearchResult } from '@/core/search';
import { searchDocs } from '@/core/search';
import {
  developIdea,
  findPath,
  relatedByTag,
  type DevelopedIdea,
  type PathStep,
} from '@/core/queries';
import { loadAtlas } from '@/data/loadAtlas';
import { FILAMENTS } from '@/data/filaments';
import type { FilamentDef } from '@/core/ontology';

const bundle = loadAtlas();

export interface AgentMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  /** Names of atlas tools invoked while producing this message. */
  actions?: string[];
}

interface AtlasState {
  // Immutable data (set once).
  atlas: AtlasGraph;
  layout: LayoutMap;
  docs: SearchDoc[];
  filaments: FilamentDef[];

  // View state — the one source of truth for what the universe is showing.
  focusId: string | null;
  selectedId: string | null;
  hoverId: string | null;
  flyNonce: number;

  highlightEdges: Set<string>;
  highlightNodes: Set<string>;
  pathIds: string[];

  filamentFilter: Set<string>; // empty ⇒ all filaments visible

  // UI panels.
  searchOpen: boolean;
  agentOpen: boolean;

  // Agent.
  messages: AgentMessage[];
  agentBusy: boolean;

  // ── actions ──────────────────────────────────────────────────────────────
  setHover: (id: string | null) => void;
  focusNode: (id: string | null, opts?: { select?: boolean }) => void;
  selectNode: (id: string | null) => void;
  goUp: () => void;
  resetView: () => void;

  highlightConnections: (id: string) => number;
  clearHighlights: () => void;
  tracePath: (fromId: string, toId: string) => PathStep[];

  toggleFilament: (id: string) => void;
  soloFilament: (id: string | null) => void;
  isFilamentVisible: (id: string) => boolean;

  runSearch: (query: string) => SearchResult[];
  related: (id: string) => ReturnType<typeof relatedByTag>;
  blend: (a: string, b: string) => DevelopedIdea | null;

  setSearchOpen: (open: boolean) => void;
  setAgentOpen: (open: boolean) => void;

  pushMessage: (m: AgentMessage) => void;
  setAgentBusy: (busy: boolean) => void;
  resetConversation: () => void;
}

export const useAtlas = create<AtlasState>((set, get) => ({
  atlas: bundle.atlas,
  layout: bundle.layout,
  docs: bundle.docs,
  filaments: FILAMENTS,

  focusId: null,
  selectedId: null,
  hoverId: null,
  flyNonce: 0,

  highlightEdges: new Set(),
  highlightNodes: new Set(),
  pathIds: [],

  filamentFilter: new Set(),

  searchOpen: false,
  agentOpen: false,

  messages: [],
  agentBusy: false,

  setHover: (id) => set({ hoverId: id }),

  focusNode: (id, opts = { select: true }) => {
    const { atlas, flyNonce } = get();
    if (id && !atlas.has(id)) return;
    set({
      focusId: id,
      selectedId: opts.select === false ? get().selectedId : id,
      flyNonce: flyNonce + 1,
      pathIds: [],
    });
  },

  selectNode: (id) => set({ selectedId: id }),

  goUp: () => {
    const { atlas, focusId } = get();
    if (!focusId) return;
    const parent = atlas.parent(focusId);
    get().focusNode(parent ? parent.id : null);
  },

  resetView: () =>
    set((s) => ({
      focusId: null,
      selectedId: null,
      highlightEdges: new Set(),
      highlightNodes: new Set(),
      pathIds: [],
      flyNonce: s.flyNonce + 1,
    })),

  highlightConnections: (id) => {
    const { atlas } = get();
    const edges = atlas.edgesOf(id);
    const edgeIds = new Set(edges.map((e) => e.id));
    const nodeIds = new Set<string>([id]);
    for (const { node } of atlas.neighbors(id)) nodeIds.add(node.id);
    set({ highlightEdges: edgeIds, highlightNodes: nodeIds });
    return edges.length;
  },

  clearHighlights: () =>
    set({ highlightEdges: new Set(), highlightNodes: new Set(), pathIds: [] }),

  tracePath: (fromId, toId) => {
    const { atlas } = get();
    const steps = findPath(atlas, fromId, toId);
    const ids = steps.map((s) => s.node.id);
    const edgeIds = new Set<string>();
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1].node.id;
      const b = steps[i].node.id;
      const link = atlas
        .edgesOf(a)
        .find((e) => e.source === b || e.target === b);
      if (link) edgeIds.add(link.id);
    }
    set({
      pathIds: ids,
      highlightNodes: new Set(ids),
      highlightEdges: edgeIds,
    });
    return steps;
  },

  toggleFilament: (id) =>
    set((s) => {
      const next = new Set(s.filamentFilter);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { filamentFilter: next };
    }),

  soloFilament: (id) =>
    set({ filamentFilter: id ? new Set([id]) : new Set() }),

  isFilamentVisible: (id) => {
    const f = get().filamentFilter;
    return f.size === 0 || f.has(id);
  },

  runSearch: (query) => searchDocs(get().docs, query, 24),

  related: (id) => relatedByTag(get().atlas, id, 14),

  blend: (a, b) => developIdea(get().atlas, a, b),

  setSearchOpen: (open) => set({ searchOpen: open }),
  setAgentOpen: (open) => set({ agentOpen: open }),

  pushMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
  setAgentBusy: (busy) => set({ agentBusy: busy }),
  resetConversation: () => set({ messages: [] }),
}));

/** Non-reactive accessor for modules (e.g. the agent tool executor). */
export const atlasApi = () => useAtlas.getState();
