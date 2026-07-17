import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useAtlas, atlasApi } from '@/state/atlasStore';
import { FILAMENT_BY_ID } from '@/data/filaments';
import type { KnowledgeNode } from '@/core/ontology';

/**
 * Curated 3D labels. We never label the whole universe at once — only what's
 * contextually relevant: the filament roots at overview, the children of the
 * focused node once you're inside a level, plus whatever is hovered/selected.
 */
export function Labels() {
  const atlas = useAtlas((s) => s.atlas);
  const layout = useAtlas((s) => s.layout);
  const focusId = useAtlas((s) => s.focusId);
  const selectedId = useAtlas((s) => s.selectedId);
  const hoverId = useAtlas((s) => s.hoverId);

  const nodes = useMemo<KnowledgeNode[]>(() => {
    const set = new Map<string, KnowledgeNode>();
    const add = (id: string | null) => {
      if (!id) return;
      const n = atlas.get(id);
      if (n) set.set(n.id, n);
    };

    if (!focusId) {
      for (const r of atlas.roots()) set.set(r.id, r);
    } else {
      add(focusId);
      for (const c of atlas.children(focusId)) set.set(c.id, c);
      // one ancestor for orientation
      const p = atlas.parent(focusId);
      if (p) set.set(p.id, p);
    }
    add(selectedId);
    add(hoverId);
    return [...set.values()];
  }, [atlas, focusId, selectedId, hoverId]);

  return (
    <group>
      {nodes.map((n) => {
        const p = layout.get(n.id);
        if (!p) return null;
        const fil = FILAMENT_BY_ID[n.filamentId];
        const emphatic = n.id === selectedId || n.id === hoverId;
        return (
          <Html
            key={n.id}
            position={[p[0], p[1], p[2]]}
            center
            distanceFactor={n.level === 'filament' ? 380 : 150}
            zIndexRange={[20, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <button
              className={`node-label lvl-${n.level} ${emphatic ? 'emphatic' : ''}`}
              style={{
                borderColor: fil?.color ?? '#8ea2ff',
                pointerEvents: 'auto',
              }}
              onClick={(e) => {
                e.stopPropagation();
                atlasApi().focusNode(n.id);
              }}
            >
              {n.label}
            </button>
          </Html>
        );
      })}
    </group>
  );
}
