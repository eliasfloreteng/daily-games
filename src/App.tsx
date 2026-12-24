import { Suspense, useState, useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrthographicCamera, Environment, ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import Scene from './components/Scene';
import { getVisibleIslands, resolveIslandName, type Island } from './data/islands';
import { loadShowExperimental, saveShowExperimental } from './utils/experimentalSetting';

function CameraController({ island, controlsRef }: { island: Island; controlsRef: React.RefObject<any> }) {
  // Tracked by name: indexes shift when experimental islands are toggled.
  const prevName = useRef(island.name);
  const animating = useRef(false);
  const offsetSnapshot = useRef(new THREE.Vector3());

  useFrame(() => {
    if (prevName.current !== island.name) {
      prevName.current = island.name;
      animating.current = true;
      const controls = controlsRef.current;
      if (controls) {
        offsetSnapshot.current.copy(controls.object.position).sub(controls.target);
      }
    }

    if (!animating.current) return;

    const controls = controlsRef.current;
    if (!controls) return;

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

export default function App() {
  const [showExperimental, setShowExperimental] = useState(loadShowExperimental);
  const islands = useMemo(() => getVisibleIslands(showExperimental), [showExperimental]);
  const [islandName, setIslandName] = useState(islands[0].name);
  const islandIndex = islands.findIndex(island => island.name === islandName);
  const controlsRef = useRef<any>(null);

  const goBy = (step: number) =>
    setIslandName(islands[(islandIndex + step + islands.length) % islands.length].name);

  const toggleExperimental = () => {
    const next = !showExperimental;
    setShowExperimental(next);
    saveShowExperimental(next);
    // The current island may be about to disappear.
    setIslandName(resolveIslandName(islandName, getVisibleIslands(next)));
  };

  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPickerOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen]);

  return (
    <div className="w-full h-screen bg-[#e2e8f0] relative overflow-hidden select-none" onDragStart={e => e.preventDefault()}>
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
          <Environment preset="city" />
          <group position={[0, -1, 0]}>
            <Scene islands={islands} selectedName={islandName} onSelect={setIslandName} />
            <ContactShadows position={[0, -0.49, 0]} opacity={0.4} scale={40} blur={2.5} far={4} color="#000000" />
          </group>
          <OrbitControls
            ref={controlsRef}
            enableZoom={true}
            enablePan={true}
            maxPolarAngle={Math.PI / 2 - 0.1}
            minPolarAngle={0}
          />
          <CameraController island={islands[islandIndex]} controlsRef={controlsRef} />
        </Suspense>
      </Canvas>
      <div className="absolute top-8 left-8 pointer-events-none z-10">
        <h1 className="text-4xl font-bold text-slate-800 tracking-tight drop-shadow-sm">Daily Games</h1>
        <p className="text-slate-600 mt-2 font-medium">Hover to interact, click to explore.</p>
        <button
          type="button"
          role="switch"
          aria-checked={showExperimental}
          onClick={toggleExperimental}
          className="pointer-events-auto mt-4 pl-2 pr-4 py-2 rounded-full bg-white/80 backdrop-blur shadow-md text-sm font-semibold text-slate-700 hover:bg-white transition-all cursor-pointer flex items-center gap-2.5"
        >
          <span
            aria-hidden="true"
            className={`w-9 h-5 p-0.5 rounded-full transition-colors ${showExperimental ? 'bg-slate-800' : 'bg-slate-400'}`}
          >
            <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${showExperimental ? 'translate-x-4' : ''}`} />
          </span>
          Experimental games
        </button>
      </div>
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3">
        <button
          onClick={() => goBy(-1)}
          className="w-10 h-10 rounded-full bg-white/80 backdrop-blur shadow-md flex items-center justify-center text-slate-700 hover:bg-white hover:scale-110 transition-all cursor-pointer"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 5L7 10L12 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <div ref={pickerRef} className="relative">
          <button
            onClick={() => setPickerOpen(o => !o)}
            aria-haspopup="listbox"
            aria-expanded={pickerOpen}
            className="px-4 py-2 rounded-full bg-white/80 backdrop-blur shadow-md text-sm font-semibold text-slate-700 select-none hover:bg-white transition-all cursor-pointer flex items-center gap-1.5"
          >
            {islandName}
            <svg width="12" height="12" viewBox="0 0 20 20" fill="none" className={`transition-transform ${pickerOpen ? 'rotate-180' : ''}`}><path d="M5 12L10 7L15 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          {pickerOpen && (
            <ul
              role="listbox"
              className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 min-w-40 p-1.5 rounded-2xl bg-white/90 backdrop-blur shadow-lg"
            >
              {islands.map((island, i) => (
                <li key={island.name}>
                  <button
                    role="option"
                    aria-selected={i === islandIndex}
                    onClick={() => { setIslandName(island.name); setPickerOpen(false); }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      i === islandIndex ? 'bg-slate-800 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {island.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          onClick={() => goBy(1)}
          className="w-10 h-10 rounded-full bg-white/80 backdrop-blur shadow-md flex items-center justify-center text-slate-700 hover:bg-white hover:scale-110 transition-all cursor-pointer"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M8 5L13 10L8 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
      </div>
    </div>
  );
}
