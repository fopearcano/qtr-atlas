import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useAtlas, atlasApi } from '@/state/atlasStore';
import { NODE_SIZE } from '@/core/layout';
import type { CosmoLevel } from '@/core/ontology';
import { nodeColor } from './colors';

interface Item {
  id: string;
  level: CosmoLevel;
  filamentId: string;
  pos: THREE.Vector3;
  baseColor: THREE.Color;
  baseScale: number;
}

const dummy = new THREE.Object3D();
const scratch = new THREE.Color();

/**
 * All node bodies, drawn in a single instanced mesh for performance. Hover,
 * selection, highlight, filament-filtering, and idle twinkle are animated
 * per-instance in useFrame by reading the store non-reactively — so moving the
 * mouse never triggers a React re-render of hundreds of components.
 */
export function NodesLayer() {
  const atlas = useAtlas((s) => s.atlas);
  const layout = useAtlas((s) => s.layout);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const items = useMemo<Item[]>(() => {
    return atlas.nodes.map((n) => {
      const p = layout.get(n.id) ?? [0, 0, 0];
      return {
        id: n.id,
        level: n.level,
        filamentId: n.filamentId,
        pos: new THREE.Vector3(p[0], p[1], p[2]),
        baseColor: nodeColor(n.filamentId, n.level),
        baseScale: NODE_SIZE[n.level],
      };
    });
  }, [atlas, layout]);

  const curScale = useMemo(() => new Float32Array(items.length), [items]);
  const phase = useMemo(() => {
    const a = new Float32Array(items.length);
    for (let i = 0; i < items.length; i++) a[i] = (i * 0.61803) % (Math.PI * 2);
    return a;
  }, [items]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      curScale[i] = it.baseScale;
      dummy.position.copy(it.pos);
      dummy.scale.setScalar(it.baseScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, it.baseColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items, curScale]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const s = atlasApi();
    const { hoverId, selectedId, highlightNodes, filamentFilter } = s;
    const t = performance.now() * 0.001;
    const hasHighlight = highlightNodes.size > 0;
    const hasFilter = filamentFilter.size > 0;
    const k = 1 - Math.pow(0.0025, delta); // frame-rate independent lerp

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      let targetScale = it.baseScale;
      let factor = 1;

      if (hasFilter && !filamentFilter.has(it.filamentId)) {
        targetScale = 0;
      } else {
        if (hasHighlight) {
          if (highlightNodes.has(it.id)) {
            factor = 1.7;
            targetScale = it.baseScale * 1.3;
          } else {
            factor = 0.22;
            targetScale = it.baseScale * 0.75;
          }
        }
        // idle twinkle for the small bright bodies
        if (it.level === 'star' || it.level === 'system') {
          factor *= 0.85 + 0.15 * Math.sin(t * 2.4 + phase[i]);
        }
        if (it.id === hoverId) {
          factor = Math.max(factor, 2);
          targetScale = it.baseScale * 1.7;
        }
        if (it.id === selectedId) {
          factor = Math.max(factor, 1.9 + Math.sin(t * 4) * 0.3);
          targetScale = it.baseScale * (1.9 + Math.sin(t * 4) * 0.12);
        }
      }

      curScale[i] += (targetScale - curScale[i]) * k;
      dummy.position.copy(it.pos);
      dummy.scale.setScalar(Math.max(curScale[i], 0.0001));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      scratch.copy(it.baseColor).multiplyScalar(factor);
      mesh.setColorAt(i, scratch);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const i = e.instanceId;
    if (i == null) return;
    const id = items[i]?.id ?? null;
    if (id !== atlasApi().hoverId) {
      atlasApi().setHover(id);
      document.body.style.cursor = 'pointer';
    }
  };
  const onOut = () => {
    atlasApi().setHover(null);
    document.body.style.cursor = 'auto';
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const i = e.instanceId;
    if (i == null) return;
    const id = items[i]?.id;
    if (id) atlasApi().focusNode(id);
  };

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, items.length]}
      frustumCulled={false}
      onPointerMove={onMove}
      onPointerOut={onOut}
      onClick={onClick}
    >
      <sphereGeometry args={[1, 16, 16]} />
      {/* No `vertexColors`: the per-instance color comes from InstancedMesh.instanceColor
          (USE_INSTANCING_COLOR). Enabling vertexColors without a geometry color attribute
          would zero the color to black. */}
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
