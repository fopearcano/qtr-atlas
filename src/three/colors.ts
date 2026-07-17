import * as THREE from 'three';
import type { CosmoLevel } from '@/core/ontology';
import { FILAMENT_BY_ID } from '@/data/filaments';

const cache = new Map<string, THREE.Color>();

export function filamentBaseColor(filamentId: string): THREE.Color {
  let c = cache.get(filamentId);
  if (!c) {
    c = new THREE.Color(FILAMENT_BY_ID[filamentId]?.color ?? '#8ea2ff');
    cache.set(filamentId, c);
  }
  return c;
}

export function filamentAccent(filamentId: string): THREE.Color {
  const hex = FILAMENT_BY_ID[filamentId]?.accent ?? '#ffffff';
  return new THREE.Color(hex);
}

/**
 * Emissive-ish intensity multiplier per level. Nodes use an unlit (basic)
 * material with `toneMapped=false`, so colors above 1.0 bloom. Stars and
 * filament cores glow the hardest.
 */
export const LEVEL_INTENSITY: Record<CosmoLevel, number> = {
  filament: 1.9,
  supercluster: 1.5,
  galaxy: 1.3,
  star: 1.75,
  system: 1.15,
};

/** Final node color (base × level intensity), reused into a scratch color. */
export function nodeColor(filamentId: string, level: CosmoLevel): THREE.Color {
  return filamentBaseColor(filamentId)
    .clone()
    .multiplyScalar(LEVEL_INTENSITY[level]);
}

export const DIM = new THREE.Color('#11131f');
