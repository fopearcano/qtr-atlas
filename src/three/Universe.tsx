import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { NodesLayer } from './NodesLayer';
import { EdgesLayer } from './EdgesLayer';
import { Labels } from './Labels';
import { CameraRig } from './CameraRig';

/**
 * The universe canvas. Dark space, a deep starfield, the atlas nodes as an
 * instanced galaxy, connective threads, curated labels, smooth fly-to camera,
 * and bloom to make the bright bodies glow.
 */
export function Universe() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controls = useRef<any>(null);
  const bloom =
    typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('nobloom');

  return (
    <Canvas
      camera={{ position: [340, 300, 760], fov: 55, near: 0.1, far: 8000 }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#05060d']} />
      <ambientLight intensity={0.5} />

      <Stars radius={1600} depth={700} count={6500} factor={7} saturation={0} fade speed={0.3} />

      <NodesLayer />
      <EdgesLayer />
      <Labels />

      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        zoomSpeed={0.85}
        panSpeed={0.6}
        minDistance={6}
        maxDistance={3000}
      />
      <CameraRig controls={controls} />

      {bloom && (
        <EffectComposer>
          <Bloom mipmapBlur luminanceThreshold={0.35} luminanceSmoothing={0.9} intensity={0.95} radius={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
