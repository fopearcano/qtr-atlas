import type { AtlasGraph } from './graph';
import type { CosmoLevel, KnowledgeNode } from './ontology';

export type Vec3 = [number, number, number];

/**
 * Deterministic 3D layout of the atlas.
 *
 * The universe is built top-down: each filament root is planted in its own
 * region of space (an even distribution over a sphere), and every node's
 * children are packed onto a spherical shell around it — the "enclosed levels"
 * of the cosmology. Placement is seeded from node ids, so the same content
 * always yields the same universe (shareable by URL, stable across reloads).
 */

const FILAMENT_BASE_RADIUS = 320;

// Radius of the shell a level's children occupy around their parent.
const SHELL_RADIUS: Record<CosmoLevel, number> = {
  filament: 0,
  supercluster: 78, // superclusters around the filament root
  galaxy: 38, // galaxies around a supercluster
  star: 18, // stars around a galaxy
  system: 8, // systems around a star
};

// Base visual size per level (world units).
export const NODE_SIZE: Record<CosmoLevel, number> = {
  filament: 9,
  supercluster: 5.4,
  galaxy: 3.2,
  star: 1.7,
  system: 0.9,
};

// ── deterministic pseudo-randomness ────────────────────────────────────────
function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── vector helpers ─────────────────────────────────────────────────────────
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const len = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
function normalize(a: Vec3): Vec3 {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Even directions over a sphere (Fibonacci lattice). */
function fibonacciDir(i: number, n: number): Vec3 {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = n <= 1 ? 0 : 1 - (i / (n - 1)) * 2; // 1 → -1
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = golden * i;
  return [Math.cos(theta) * r, y, Math.sin(theta) * r];
}

/**
 * Place `count` children on a shell of `radius` around `center`, biased toward
 * `bias` so branches fan outward into their own thread. Deterministic per id.
 */
function shellPositions(
  center: Vec3,
  radius: number,
  count: number,
  bias: Vec3 | null,
  seed: number,
): Vec3[] {
  const rand = mulberry32(seed);
  const out: Vec3[] = [];
  const biasN = bias ? normalize(bias) : null;
  for (let i = 0; i < count; i++) {
    let dir = fibonacciDir(i, count);
    // rotate the lattice a little per-parent so siblings don't line up globally
    const jitter: Vec3 = [rand() - 0.5, rand() - 0.5, rand() - 0.5];
    dir = normalize(add(dir, scale(jitter, 0.35)));
    if (biasN) dir = normalize(add(dir, scale(biasN, 0.55)));
    const r = radius * (0.72 + rand() * 0.4);
    out.push(add(center, scale(dir, r)));
  }
  return out;
}

export type LayoutMap = Map<string, Vec3>;

export function computeLayout(graph: AtlasGraph): LayoutMap {
  const pos: LayoutMap = new Map();
  const roots = graph.roots();

  // 1. Plant filament roots evenly through the volume.
  roots.forEach((root, i) => {
    const dir = fibonacciDir(i, roots.length);
    pos.set(root.id, scale(dir, FILAMENT_BASE_RADIUS));
  });

  // 2. BFS downward, placing each node's children on a shell around it.
  const queue: KnowledgeNode[] = [...roots];
  let guard = 0;
  while (queue.length && guard++ < 500000) {
    const parent = queue.shift()!;
    const parentPos = pos.get(parent.id)!;
    const kids = graph.children(parent.id);
    if (!kids.length) continue;

    const childLevel = kids[0].level;
    const radius = SHELL_RADIUS[childLevel] ?? 12;

    // Bias children outward: superclusters fan away from the origin; deeper
    // levels fan away from the grandparent (continuing the thread).
    let bias: Vec3 | null = null;
    if (parent.level === 'filament') {
      bias = normalize(parentPos);
    } else {
      const gp = parent.parentId ? pos.get(parent.parentId) : undefined;
      bias = gp ? normalize(sub(parentPos, gp)) : normalize(parentPos);
    }

    const seed = hashString(parent.id);
    const placed = shellPositions(parentPos, radius, kids.length, bias, seed);
    kids.forEach((kid, idx) => {
      pos.set(kid.id, placed[idx]);
      queue.push(kid);
    });
  }

  // 3. Safety net: any node without a position (orphan) gets a deterministic spot.
  for (const n of graph.nodes) {
    if (!pos.has(n.id)) {
      const dir = fibonacciDir(hashString(n.id) % 997, 997);
      pos.set(n.id, scale(dir, FILAMENT_BASE_RADIUS * 1.4));
    }
  }

  return pos;
}
