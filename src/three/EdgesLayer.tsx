import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAtlas } from '@/state/atlasStore';
import { filamentAccent, filamentBaseColor } from './colors';

function vec(layout: Map<string, [number, number, number]>, id: string) {
  const p = layout.get(id);
  return p ? new THREE.Vector3(p[0], p[1], p[2]) : null;
}

/** Faint containment threads: every node tethered to its parent. */
function ContainmentLines() {
  const atlas = useAtlas((s) => s.atlas);
  const layout = useAtlas((s) => s.layout);

  const { positions, colors } = useMemo(() => {
    const pos: number[] = [];
    const col: number[] = [];
    for (const n of atlas.nodes) {
      if (!n.parentId) continue;
      const a = vec(layout, n.id);
      const b = vec(layout, n.parentId);
      if (!a || !b) continue;
      const c = filamentBaseColor(n.filamentId).clone().multiplyScalar(0.5);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    return {
      positions: new Float32Array(pos),
      colors: new Float32Array(col),
    };
  }, [atlas, layout]);

  return (
    <lineSegments frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={0.16}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}

/** The cross-connections. Cross-filament links glow with a blended accent. */
function CrossLines() {
  const atlas = useAtlas((s) => s.atlas);
  const layout = useAtlas((s) => s.layout);

  const { positions, colors } = useMemo(() => {
    const pos: number[] = [];
    const col: number[] = [];
    for (const e of atlas.edges) {
      const a = vec(layout, e.source);
      const b = vec(layout, e.target);
      if (!a || !b) continue;
      let c: THREE.Color;
      if (e.crossFilament) {
        c = filamentAccent(atlas.filamentOf(e.source) ?? '')
          .clone()
          .lerp(filamentAccent(atlas.filamentOf(e.target) ?? ''), 0.5)
          .multiplyScalar(0.9);
      } else {
        c = filamentBaseColor(atlas.filamentOf(e.source) ?? '').clone().multiplyScalar(0.7);
      }
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    return {
      positions: new Float32Array(pos),
      colors: new Float32Array(col),
    };
  }, [atlas, layout]);

  return (
    <lineSegments frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={0.2}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}

/** Bright, pulsing lines for the currently highlighted / traced connections. */
function HighlightLines() {
  const atlas = useAtlas((s) => s.atlas);
  const layout = useAtlas((s) => s.layout);
  const highlightEdges = useAtlas((s) => s.highlightEdges);
  const matRef = useRef<THREE.LineBasicMaterial>(null);

  const positions = useMemo(() => {
    const pos: number[] = [];
    if (highlightEdges.size === 0) return new Float32Array(0);
    for (const e of atlas.edges) {
      if (!highlightEdges.has(e.id)) continue;
      const a = vec(layout, e.source);
      const b = vec(layout, e.target);
      if (!a || !b) continue;
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    return new Float32Array(pos);
  }, [atlas, layout, highlightEdges]);

  useFrame(() => {
    if (matRef.current) {
      matRef.current.opacity = 0.65 + Math.sin(performance.now() * 0.004) * 0.25;
    }
  });

  if (positions.length === 0) return null;

  return (
    <lineSegments frustumCulled={false} renderOrder={2}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        ref={matRef}
        color={'#ffffff'}
        toneMapped={false}
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}

export function EdgesLayer() {
  return (
    <group>
      <ContainmentLines />
      <CrossLines />
      <HighlightLines />
    </group>
  );
}
