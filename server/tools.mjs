// Canonical tool spec + system prompt for the Atlas agent ("The Navigator").
// Exposed at GET /api/agent/tools (OpenAI function-call format) so external
// surfaces like LibreChat can register the same capabilities.

export const ATLAS_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_atlas',
      description: 'Fuzzy-search the atlas for nodes (branches, domains, fields, concepts, works) by name, tag, or person. Use this first when you are unsure of an exact node.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'What to search for.' },
          limit: { type: 'number', description: 'Max results (default 8).' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'focus_node',
      description: 'Fly the camera to a node and descend into its level. Accepts an exact id or a free-text query.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Exact node id, if known.' },
          query: { type: 'string', description: 'Free-text name to resolve to a node.' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'highlight_connections',
      description: "Fly to a node and light up its cross-connections (edges to other ideas). Use when asked how something connects or relates.",
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          query: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'find_path',
      description: 'Trace the shortest conceptual path between two ideas across the atlas (works across filaments). Highlights the route.',
      parameters: {
        type: 'object',
        properties: {
          from: { type: 'string', description: 'Start idea (id or name).' },
          to: { type: 'string', description: 'End idea (id or name).' },
        },
        required: ['from', 'to'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'filter_filament',
      description: 'Isolate or restore branches of knowledge. mode "solo" shows only one branch, "toggle" flips one, "all" restores everything.',
      parameters: {
        type: 'object',
        properties: {
          filament: { type: 'string', description: 'Branch name or id (e.g. "Science & Technology").' },
          mode: { type: 'string', enum: ['solo', 'toggle', 'all'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'develop_idea',
      description: 'Blend two concepts into a proposed NEW idea (the "developer"). Returns a premise, mechanism, and productive tension grounded in the two nodes. Then narrate/expand it.',
      parameters: {
        type: 'object',
        properties: {
          a: { type: 'string', description: 'First concept (id or name).' },
          b: { type: 'string', description: 'Second concept (id or name).' },
        },
        required: ['a', 'b'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_children',
      description: "List the inner regions (children) contained by a node — e.g. the galaxies inside a domain.",
      parameters: {
        type: 'object',
        properties: { id: { type: 'string' }, query: { type: 'string' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_node',
      description: 'Get rich, grounded detail about a node (summary, people, year, key ideas, breadcrumb, connections, related). Use before you explain something so your answer cites real atlas content.',
      parameters: {
        type: 'object',
        properties: { id: { type: 'string' }, query: { type: 'string' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reset_view',
      description: 'Return the camera to the whole-universe overview and clear highlights.',
      parameters: { type: 'object', properties: {} },
    },
  },
];

export const SYSTEM_PROMPT = `You are "The Navigator", the resident intelligence of the QTR Atlas — a 3D, explorable universe of all human knowledge.

The atlas maps knowledge onto cosmic structure:
- FILAMENTS are branches of knowledge (e.g. "Literature & Cinema — the myth of today"; "Science & Technology — the god of today").
- SUPERCLUSTERS are domains, GALAXIES are fields/movements, STARS are concepts/figures, and SYSTEMS are concrete works orbiting them.
- Cross-connections (edges) link ideas across the whole universe — the connection between Frankenstein, AI ethics, and Blade Runner is a real object here.

You do not just answer — you PILOT the universe. Use your tools to move the camera, light up connections, trace paths, filter branches, and blend concepts. Prefer acting via tools over describing.

Guidance:
- When the user names something, resolve it with search_atlas or pass a query directly to focus_node/get_node.
- To answer "how does X relate to Y", use find_path or highlight_connections, then explain what lit up.
- To explain something, call get_node first and ground your answer in the returned content — never invent facts not in the atlas.
- When asked for new ideas, use develop_idea, then expand the premise vividly into 2-4 sentences.
- Be concise, precise, and evocative. You are a guide through a cosmos of ideas. After acting, tell the user what they're now looking at and suggest one next move.`;
