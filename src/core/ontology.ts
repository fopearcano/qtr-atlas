/**
 * QTR Atlas — Ontology
 * =====================
 *
 * The atlas models all of knowledge as an explorable universe. The cosmological
 * structure is not decoration: each cosmic scale maps to a level of knowledge,
 * and the "cosmic web" of filaments encodes the branches of knowledge and the
 * cross-connections between them.
 *
 *   UNIVERSE      the whole atlas (implicit root)
 *   FILAMENT      a branch of knowledge — a great thread of the cosmic web
 *                 e.g. "Literature & Cinema", "Science & Technology"
 *   SUPERCLUSTER  a major domain within a branch
 *                 e.g. "The Novel", "Physics"
 *   GALAXY        a field / movement / school within a domain
 *                 e.g. "Modernism", "Quantum Mechanics"
 *   STAR          a topic / concept / figure within a field
 *                 e.g. "Stream of consciousness", "Wave–particle duality"
 *   SYSTEM        a concrete work / instance / artifact orbiting a star
 *                 e.g. "Ulysses", "Schrödinger's cat"
 *
 * Containment (`parentId`) runs filament → supercluster → galaxy → star → system.
 * Cross-connections (`KnowledgeEdge`) run *anywhere* — including across filaments —
 * and are the heart of the atlas as a cross-concept base.
 */

export const COSMO_LEVELS = [
  'filament',
  'supercluster',
  'galaxy',
  'star',
  'system',
] as const;

export type CosmoLevel = (typeof COSMO_LEVELS)[number];

/** Depth index of a level (filament = 0 … system = 4). */
export const LEVEL_DEPTH: Record<CosmoLevel, number> = {
  filament: 0,
  supercluster: 1,
  galaxy: 2,
  star: 3,
  system: 4,
};

/** The level enclosed by a given level, if any. */
export const CHILD_LEVEL: Record<CosmoLevel, CosmoLevel | null> = {
  filament: 'supercluster',
  supercluster: 'galaxy',
  galaxy: 'star',
  star: 'system',
  system: null,
};

export const PARENT_LEVEL: Record<CosmoLevel, CosmoLevel | null> = {
  filament: null,
  supercluster: 'filament',
  galaxy: 'supercluster',
  star: 'galaxy',
  system: 'star',
};

/**
 * Relationship types for cross-connections. These are semantic, human-meaningful
 * links — the "why" of a connection lives in `KnowledgeEdge.label`.
 */
export const EDGE_TYPES = [
  'influence', //  A shaped / influenced B
  'adaptation', //  B adapts A (novel → film, myth → work)
  'shared-theme', //  A and B explore the same idea/theme
  'analogous', //  A is structurally analogous to B (often cross-filament)
  'cites', //  A references / cites B
  'inspired-by', //  A was inspired by B
  'contrasts', //  A stands in deliberate opposition to B
  'depicts', //  A depicts / dramatizes B (fiction depicting science, etc.)
  'critiques', //  A critiques / responds to B
  'realizes', //  A realizes / instantiates the idea B (tech realizing a concept)
  'precedes', //  A is a historical precursor to B
] as const;

export type EdgeType = (typeof EDGE_TYPES)[number];

export interface ExternalRefs {
  wikipedia?: string;
  url?: string;
  [key: string]: string | undefined;
}

export interface KnowledgeNode {
  /** Stable, unique slug id, e.g. "sci.physics.quantum.wave-particle". */
  id: string;
  /** Display name. */
  label: string;
  level: CosmoLevel;
  /** Containment parent id (a filament has parentId === null). */
  parentId: string | null;
  /** The branch (filament id) this node ultimately belongs to — drives color. */
  filamentId: string;
  /** One-line description shown in tooltips / cards. */
  summary: string;
  /** Optional longer description. */
  description?: string;
  /** Freeform tags for search & cross-linking. */
  tags?: string[];
  /** Year or era for works / figures (number or descriptive string). */
  year?: number | string;
  /** Associated people (authors, directors, scientists…). */
  people?: string[];
  /** A few crystallized "key ideas" this node carries. */
  keyIdeas?: string[];
  /** External references. */
  external?: ExternalRefs;
  /** Escape hatch for level-specific metadata. */
  meta?: Record<string, unknown>;
}

export interface KnowledgeEdge {
  /** Stable unique id, e.g. "e.frankenstein--ai-ethics". */
  id: string;
  /** Source node id. */
  source: string;
  /** Target node id. */
  target: string;
  type: EdgeType;
  /** Human-readable explanation of the connection. */
  label?: string;
  /** Strength 0..1 (drives line opacity / thickness). */
  weight?: number;
  /** Computed: true when source & target live in different filaments. */
  crossFilament?: boolean;
}

export interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  /** Optional metadata about the dataset. */
  meta?: {
    name?: string;
    version?: string;
    generatedAt?: string;
    [key: string]: unknown;
  };
}

/** A filament definition: the branch, its identity and its signature color. */
export interface FilamentDef {
  id: string;
  label: string;
  /** The evocative subtitle, e.g. "the myth of today". */
  epithet?: string;
  summary: string;
  /** Base hue color as hex, used for all descendants (with level shading). */
  color: string;
  /** Accent color for highlights / connections. */
  accent?: string;
}

/** Type guard. */
export function isCosmoLevel(x: unknown): x is CosmoLevel {
  return typeof x === 'string' && (COSMO_LEVELS as readonly string[]).includes(x);
}
