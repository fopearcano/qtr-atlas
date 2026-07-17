import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useAtlas } from '@/state/atlasStore';
import type { CosmoLevel } from '@/core/ontology';

const DIST: Record<CosmoLevel, number> = {
  filament: 210,
  supercluster: 118,
  galaxy: 60,
  star: 30,
  system: 15,
};
const OVERVIEW_DIST = 780;

function smootherstep(x: number) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
}

interface Tween {
  active: boolean;
  start: number;
  duration: number;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function CameraRig({ controls }: { controls: React.MutableRefObject<any> }) {
  const camera = useThree((s) => s.camera);
  const focusId = useAtlas((s) => s.focusId);
  const flyNonce = useAtlas((s) => s.flyNonce);
  const atlas = useAtlas((s) => s.atlas);
  const layout = useAtlas((s) => s.layout);

  const tween = useRef<Tween>({
    active: false,
    start: 0,
    duration: 1100,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });

  useEffect(() => {
    const ctrl = controls.current;
    if (!ctrl) return;

    // Destination target.
    const target = new THREE.Vector3(0, 0, 0);
    let distance = OVERVIEW_DIST;
    if (focusId) {
      const p = layout.get(focusId);
      const node = atlas.get(focusId);
      if (p && node) {
        target.set(p[0], p[1], p[2]);
        distance = DIST[node.level] ?? 60;
      }
    }

    // Keep current viewing direction; use a pleasant default from overview.
    const curTarget: THREE.Vector3 = ctrl.target.clone();
    let dir = camera.position.clone().sub(curTarget);
    if (dir.lengthSq() < 1e-4) dir.set(0.35, 0.55, 1);
    dir.normalize();

    const tw = tween.current;
    tw.fromPos.copy(camera.position);
    tw.fromTarget.copy(curTarget);
    tw.toTarget.copy(target);
    tw.toPos.copy(target).add(dir.multiplyScalar(distance));
    tw.start = performance.now();
    tw.duration = focusId ? 1100 : 1400;
    tw.active = true;
    ctrl.enabled = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyNonce]);

  useFrame(() => {
    const tw = tween.current;
    const ctrl = controls.current;
    if (!tw.active || !ctrl) return;
    const u = smootherstep((performance.now() - tw.start) / tw.duration);
    camera.position.lerpVectors(tw.fromPos, tw.toPos, u);
    ctrl.target.lerpVectors(tw.fromTarget, tw.toTarget, u);
    ctrl.update();
    if (u >= 1) {
      tw.active = false;
      ctrl.enabled = true;
    }
  });

  return null;
}
