import { useRef, useState, useMemo, useEffect, useLayoutEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture, Html } from '@react-three/drei';
import { BoxGeometry, MathUtils, MeshStandardMaterial, SRGBColorSpace, Vector3, Object3D, InstancedMesh, Group, MeshBasicMaterial, PlaneGeometry, CanvasTexture } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createPaperMaterial } from '../utils/paper';

export const CUBE_SIZE = 0.8;

// Shared by all cubes.
const cubeGeometry = new RoundedBoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, 2, 0.02);
const particleGeometry = new RoundedBoxGeometry(0.26, 0.26, 0.26, 1, 0.008);
const plainCubeGeometry = new BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
const plainParticleGeometry = new BoxGeometry(0.26, 0.26, 0.26);
const contactGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

const CONTACT_OPACITY = 0.5;

/** The dark rim where a cube meets the ground; too fine for the shadow map. */
function createContactTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = Math.abs((x + 0.5) / size - 0.5);
      const v = Math.abs((y + 0.5) / size - 0.5);
      // Distance outside the cube, as part of the way to the edge of its cell.
      const outside = Math.hypot(Math.max(u - 0.36, 0), Math.max(v - 0.36, 0)) / 0.14;
      image.data[(y * size + x) * 4 + 3] = 255 * Math.max(1 - outside, 0) ** 2;
    }
  }
  context.putImageData(image, 0, 0);
  return new CanvasTexture(canvas);
}
const contactTexture = createContactTexture();

interface Props {
  position: [number, number, number];
  name: string;
  link: string;
  icon?: string;
  paper: boolean;
}

const PARTICLE_COUNT = 27;

const iconModules = import.meta.glob('../assets/icons/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const iconMap: Record<string, string> = Object.fromEntries(
  Object.entries(iconModules).map(([path, url]) => {
    const filename = path.split('/').pop() ?? '';
    const key = filename.replace(/\.[^.]+$/, '');
    return [key, url];
  })
);

const FALLBACK_ICON =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export default function InteractiveCube({ position, name, link, icon, paper }: Props) {
  const groupRef = useRef<Group>(null);
  const instancedMeshRef = useRef<InstancedMesh>(null);
  
  const [hovered, setHovered] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [visible, setVisible] = useState(true);

  const hostname = useMemo(() => {
    try {
      return new URL(link).hostname;
    } catch (e) {
      return 'example.com';
    }
  }, [link]);
  
  const textureUrl = iconMap[icon ?? hostname] ?? FALLBACK_ICON;
  const texture = useTexture(textureUrl, (loaded) => {
    // Only set automatically for materials written as JSX.
    loaded.colorSpace = SRGBColorSpace;
    loaded.needsUpdate = true;
  });

  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);
  const material = useMemo(
    () => paper
      ? createPaperMaterial({ map: texture, roughness: 0.8, relief: 0.35 })
      : new MeshStandardMaterial({ map: texture, roughness: 0.2, metalness: 0.1 }),
    [texture, paper]
  );
  const contactMaterial = useMemo(
    () => new MeshBasicMaterial({ map: contactTexture, color: '#2a211c', transparent: true, depthWrite: false, opacity: CONTACT_OPACITY }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => contactMaterial.dispose(), [contactMaterial]);

  // Frames and shadows are only drawn on request; see World.
  useLayoutEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [hovered, exploded, visible, gl, invalidate]);

  const dummy = useMemo(() => new Object3D(), []);
  const particlesData = useMemo(() => {
    const data = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const dir = new Vector3(x, y, z);
          if (dir.lengthSq() === 0) dir.set(0, 1, 0);
          dir.normalize();
          data.push({
            position: new Vector3(x * 0.26, y * 0.26, z * 0.26),
            velocity: dir.multiplyScalar(Math.random() * 0.06 + 0.02),
            rotationAxis: new Vector3(Math.random(), Math.random(), Math.random()).normalize(),
            rotationSpeed: Math.random() * 0.2,
            scale: 1,
          });
        }
      }
    }
    return data;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;

    if (!exploded) {
      // Target Y position based on hover state
      const targetY = hovered ? position[1] + 0.6 : position[1];
      
      // Smoothly interpolate to target Y
      groupRef.current.position.y = MathUtils.lerp(groupRef.current.position.y, targetY, 0.1);

      // Add bobbing effect when hovered
      if (hovered) {
        groupRef.current.position.y += Math.sin(state.clock.elapsedTime * 4) * 0.03;
        groupRef.current.rotation.y += 0.015;
        groupRef.current.rotation.x = MathUtils.lerp(groupRef.current.rotation.x, 0.2, 0.05);
        groupRef.current.rotation.z = MathUtils.lerp(groupRef.current.rotation.z, 0.1, 0.05);
      } else {
        // Smoothly return rotation to 0
        groupRef.current.rotation.y = MathUtils.lerp(groupRef.current.rotation.y, 0, 0.1);
        groupRef.current.rotation.x = MathUtils.lerp(groupRef.current.rotation.x, 0, 0.1);
        groupRef.current.rotation.z = MathUtils.lerp(groupRef.current.rotation.z, 0, 0.1);
      }

      const { position: current, rotation } = groupRef.current;
      const lift = current.y - position[1];
      const tilt = Math.max(Math.abs(rotation.x), Math.abs(rotation.y), Math.abs(rotation.z));
      const atRest = !hovered && Math.abs(lift) < 0.001 && tilt < 0.001;
      if (atRest) {
        current.y = position[1];
        rotation.set(0, 0, 0);
      }
      contactMaterial.opacity = CONTACT_OPACITY * Math.max(1 - Math.max(lift, 0) / 0.4, 0);
      if (!atRest) {
        state.gl.shadowMap.needsUpdate = true;
        state.invalidate();
      }
    } else if (instancedMeshRef.current && visible) {
      let allDead = true;
      particlesData.forEach((p, i) => {
        if (p.scale > 0) {
          allDead = false;
          p.position.add(p.velocity);
          p.velocity.y -= 0.002; // slight gravity
          p.scale -= 0.03; // Shrink faster
          if (p.scale < 0) p.scale = 0;
          
          dummy.position.copy(p.position);
          dummy.scale.set(p.scale, p.scale, p.scale);
          dummy.rotateOnAxis(p.rotationAxis, p.rotationSpeed);
          dummy.updateMatrix();
          instancedMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      });
      instancedMeshRef.current.instanceMatrix.needsUpdate = true;
      state.gl.shadowMap.needsUpdate = true;
      state.invalidate();
      if (allDead) {
        setVisible(false);
      }
    }
  });

  if (!visible) return null;

  return (
    <>
    {paper && !exploded && (
      <mesh
        geometry={contactGeometry}
        material={contactMaterial}
        position={[position[0], position[1] - CUBE_SIZE / 2 + 0.003, position[2]]}
        raycast={() => null}
      />
    )}
    <group ref={groupRef} position={position}>
      {!exploded && (
        <mesh
          geometry={paper ? cubeGeometry : plainCubeGeometry}
          material={material}
          castShadow
          receiveShadow
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
          onClick={(e) => {
            e.stopPropagation();
            setExploded(true);
            setHovered(false);
            document.body.style.cursor = 'auto';
            window.open(link, '_blank');
          }}
        >
          {hovered && (
            <Html position={[0, 0.8, 0]} center zIndexRange={[100, 0]}>
              <div className="bg-slate-900/90 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-md shadow-xl whitespace-nowrap pointer-events-none transform -translate-y-2 transition-transform">
                {name}
              </div>
            </Html>
          )}
        </mesh>
      )}
      
      {exploded && (
        <instancedMesh ref={instancedMeshRef} args={[paper ? particleGeometry : plainParticleGeometry, material, PARTICLE_COUNT]} castShadow />
      )}
    </group>
    </>
  );
}
