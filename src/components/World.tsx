import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrthographicCamera, ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import EnvironmentLight from './EnvironmentLight';
import Scene from './Scene';
import type { Island } from '../data/islands';

function CameraController({ island, initialName, controlsRef }: { island: Island; initialName: string; controlsRef: React.RefObject<any> }) {
  // Tracked by name: indexes shift when experimental islands are toggled.
  const prevName = useRef(initialName);
  const animating = useRef(false);
  const offsetSnapshot = useRef(new THREE.Vector3());

  const invalidate = useThree(state => state.invalidate);
  useEffect(() => invalidate(), [island, invalidate]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (prevName.current !== island.name) {
      prevName.current = island.name;
      animating.current = true;
      offsetSnapshot.current.copy(controls.object.position).sub(controls.target);
    }

    if (!animating.current) return;
    invalidate();

    const tx = island.offset[0], ty = -1, tz = island.offset[2];

    controls.target.x += (tx - controls.target.x) * 0.08;
    controls.target.y += (ty - controls.target.y) * 0.08;
    controls.target.z += (tz - controls.target.z) * 0.08;

    const goalPos = new THREE.Vector3(tx, ty, tz).add(offsetSnapshot.current);
    controls.object.position.x += (goalPos.x - controls.object.position.x) * 0.08;
    controls.object.position.y += (goalPos.y - controls.object.position.y) * 0.08;
    controls.object.position.z += (goalPos.z - controls.object.position.z) * 0.08;

    controls.update();

    const dist = Math.abs(controls.target.x - tx) + Math.abs(controls.target.y - ty) + Math.abs(controls.target.z - tz);
    if (dist < 0.01) {
      controls.target.set(tx, ty, tz);
      controls.update();
      animating.current = false;
    }
  });

  return null;
}

const SHADOW_PROPS = {
  castShadow: true,
  'shadow-mapSize': [2048, 2048],
  'shadow-camera-left': -22,
  'shadow-camera-right': 22,
  'shadow-camera-top': 22,
  'shadow-camera-bottom': -22,
  'shadow-camera-near': 1,
  'shadow-camera-far': 60,
  'shadow-radius': 5,
  'shadow-blurSamples': 12,
  'shadow-bias': -0.0005,
} as const;

function Lighting({ paper }: { paper: boolean }) {
  const { gl, scene, invalidate } = useThree();

  useLayoutEffect(() => {
    gl.toneMapping = paper ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
    scene.environmentIntensity = paper ? 0.4 : 1;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [paper, gl, scene, invalidate]);

  if (!paper) {
    return (
      <>
        <ambientLight intensity={0.6} />
        <directionalLight key="plain" {...SHADOW_PROPS} position={[10, 20, 5]} intensity={1.2} />
      </>
    );
  }
  return (
    <>
      {/* Low and from the side, to rake across the grain like light from a window. */}
      <directionalLight key="paper" {...SHADOW_PROPS} color="#fff0dc" position={[-12, 18, 9]} intensity={2.1} />
      {/* Light bounced back by the table and the paper itself. */}
      <hemisphereLight args={['#f4f6ff', '#f3e3d0', 0.7]} />
    </>
  );
}

interface Props {
  islands: Island[];
  paper: boolean;
  selected: Island;
  onSelect: (name: string) => void;
}

/** Everything that needs three.js, in its own chunk so the UI can show first. */
export default function World({ islands, paper, selected, onSelect }: Props) {
  const controlsRef = useRef<any>(null);

  return (
    <Canvas
      // Nothing is drawn while nothing changes: frames are only
      // drawn when something asks for one with invalidate(), and the shadows only
      // when something that casts one has moved.
      frameloop="demand"
      shadows="variance"
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
      }}
      style={{ touchAction: 'none' }}
    >
      <Suspense fallback={null}>
        <OrthographicCamera makeDefault position={[15, 15, 15]} zoom={85} near={-300} far={300} />
        <Lighting paper={paper} />
        <EnvironmentLight />
        <group position={[0, -1, 0]}>
          <Scene islands={islands} paper={paper} selectedName={selected.name} onSelect={onSelect} />
          {!paper && <ContactShadows position={[0, -0.49, 0]} opacity={0.4} scale={40} blur={2.5} far={4} color="#000000" />}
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
