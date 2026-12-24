import { Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { MeshStandardMaterial, PlaneGeometry, type Material } from 'three';
import InteractiveCube, { CUBE_SIZE } from './InteractiveCube';
import type { Island as IslandData } from '../data/islands';
import { createPaperMaterial } from '../utils/paper';
import { BASE_Y, buildHeightMap, buildIslandGeometry, getCells } from '../utils/terrain';

// Pixels the pointer may travel before a click counts as dragging the camera.
const MAX_CLICK_TRAVEL = 5;

// Large enough to reach past the screen at the lowest camera angle.
const tableGeometry = new PlaneGeometry(600, 600).rotateX(-Math.PI / 2).translate(0, BASE_Y, 0);

interface IslandProps {
  island: IslandData;
  paper: boolean;
  material: Material;
  selected: boolean;
  onSelect: (name: string) => void;
}

function Island({ island, paper, material, selected, onSelect }: IslandProps) {
  const { name, games, offset: [ox, oy, oz] } = island;
  // The ground is the same whichever games are shown.
  const geometry = useMemo(() => buildIslandGeometry(island, paper), [name, paper]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <>
      <mesh
        geometry={geometry}
        material={material}
        castShadow
        receiveShadow
        // Stopping propagation makes the ground solid: cubes hidden behind it
        // react to neither hover nor click.
        onPointerOver={(e) => {
          e.stopPropagation();
          if (!selected) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (selected || e.delta > MAX_CLICK_TRAVEL) return;
          document.body.style.cursor = 'auto';
          onSelect(name);
        }}
      />
      {games.map(({ cell: [x, z], name: gameName, url, icon }) => {
        const height = getCells(island).find(c => c.x === x && c.z === z)?.height;
        if (height === undefined) return null;
        return (
          // Own boundary: a cube loading its icon must not blank the whole scene.
          <Suspense key={`cube-${x}-${z}`} fallback={null}>
            <InteractiveCube
              position={[ox + x, oy + BASE_Y + height + CUBE_SIZE / 2, oz + z]}
              name={gameName}
              link={url}
              icon={icon}
              paper={paper}
            />
          </Suspense>
        );
      })}
    </>
  );
}

export default function Scene({ islands, paper, selectedName, onSelect }: {
  islands: IslandData[];
  paper: boolean;
  selectedName: string;
  onSelect: (name: string) => void;
}) {
  const gl = useThree(state => state.gl);
  const invalidate = useThree(state => state.invalidate);

  const { heightMap, ground, table } = useMemo(() => {
    if (!paper) return { ground: new MeshStandardMaterial({ color: '#fdfbf7', roughness: 1 }) };
    const heightMap = buildHeightMap(islands);
    return {
      heightMap,
      ground: createPaperMaterial({ color: '#f6f0e4', heightMap }),
      table: createPaperMaterial({ color: '#b9c9d6', heightMap }),
    };
  }, [islands, paper]);
  useEffect(() => () => {
    heightMap?.texture.dispose();
    ground.dispose();
    table?.dispose();
  }, [heightMap, ground, table]);

  useLayoutEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [islands, paper, gl, invalidate]);

  return (
    <group>
      {table && <mesh geometry={tableGeometry} material={table} receiveShadow />}
      {islands.map((island) => (
        <Island
          key={island.name}
          island={island}
          paper={paper}
          material={ground}
          selected={island.name === selectedName}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}
