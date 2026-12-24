import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera, ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import EnvironmentLight from './EnvironmentLight';
import Scene from './Scene';
import type { Island } from '../data/islands';

function CameraController({ island, initialName, controlsRef }: { island: Island; initialName: string; controlsRef: React.RefObject<any> }) {
  // Tracked by name: indexes shift when experimental islands are toggled.
  const prevName = useRef(initialName);
  // Travel left to the selected island.
  const remaining = useRef(new THREE.Vector3());
  const step = useRef(new THREE.Vector3());

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (prevName.current !== island.name) {
      prevName.current = island.name;
      remaining.current.set(island.offset[0], -1, island.offset[2]).sub(controls.target);
    }

    if (remaining.current.lengthSq() === 0) return;

    step.current.copy(remaining.current);
    if (remaining.current.length() > 0.01) step.current.multiplyScalar(0.08);
    remaining.current.sub(step.current);

    // Shift camera and target equally, on top of wherever the user has moved
    // them, so rotating and panning keep working during the animation.
    controls.target.add(step.current);
    controls.object.position.add(step.current);
    controls.update();
  });

  return null;
}

interface Props {
  islands: Island[];
  selected: Island;
  onSelect: (name: string) => void;
}

/** Everything that needs three.js, in its own chunk so the UI can show first. */
export default function World({ islands, selected, onSelect }: Props) {
  const controlsRef = useRef<any>(null);

  return (
    <Canvas shadows style={{ touchAction: 'none' }}>
      <Suspense fallback={null}>
        <OrthographicCamera makeDefault position={[15, 15, 15]} zoom={85} near={-100} far={100} />
        <ambientLight intensity={0.6} />
        <directionalLight
          castShadow
          position={[10, 20, 5]}
          intensity={1.2}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
        />
        <EnvironmentLight />
        <group position={[0, -1, 0]}>
          <Scene islands={islands} selectedName={selected.name} onSelect={onSelect} />
          <ContactShadows position={[0, -0.49, 0]} opacity={0.4} scale={40} blur={2.5} far={4} color="#000000" />
        </group>
        <OrbitControls
          ref={controlsRef}
          enableZoom={true}
          enablePan={true}
          maxPolarAngle={Math.PI / 2 - 0.1}
          minPolarAngle={0}
        />
        {/* The camera starts at the first island; another may be picked before this loads. */}
        <CameraController island={selected} initialName={islands[0].name} controlsRef={controlsRef} />
      </Suspense>
    </Canvas>
  );
}
