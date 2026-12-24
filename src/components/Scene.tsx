import { Suspense } from 'react';
import LandscapeBlock from './LandscapeBlock';
import InteractiveCube from './InteractiveCube';
import type { Island as IslandData } from '../data/islands';
import { seededRandom } from '../utils/random';

const BLOCK_SIZE = 1;

function Island({ name, gridSize, cubePositions, games, offset }: IslandData) {
  const blocks = [];
  const cubes = [];
  const [ox, oy, oz] = offset;
  const half = Math.floor(gridSize / 2);
  const isSmall = gridSize < 10;

  for (let x = -half; x <= half; x++) {
    for (let z = -half; z <= half; z++) {
      const dist = Math.sqrt(x * x + z * z);
      // Seeded per cell, so the terrain never depends on renders or settings.
      const isLow = seededRandom(`${name}:${x}:${z}:low`) > 0.7;
      // Reserved cells keep their block even while their game is hidden.
      const isReserved = cubePositions.some(p => p[0] === x && p[1] === z);
      const isDropped = !isReserved && seededRandom(`${name}:${x}:${z}:drop`) > 0.5;

      let height: number;
      if (isSmall) {
        height = 0.4;
        if (dist < 1.5) height = 1.2;
        else if (dist < 2.5) height = 0.8;
        if (dist >= 2.5 && isLow) height = 0.2;
        if (dist >= 3.2 && isDropped) continue;
      } else {
        height = 0.5;
        if (dist < 2.5) height = 1.5;
        else if (dist < 4.5) height = 1.0;
        if (dist >= 4.5 && isLow) height = 0.25;
        if (dist >= 5.5 && isDropped) continue;
      }

      const yPos = height / 2 - 0.5;

      blocks.push(
        <LandscapeBlock
          key={`block-${x}-${z}`}
          position={[ox + x * BLOCK_SIZE, yPos + oy, oz + z * BLOCK_SIZE]}
          height={height}
        />
      );

      const game = games.find(g => g.cell[0] === x && g.cell[1] === z);
      if (game) {
        cubes.push(
          // Own boundary: a cube loading its icon must not blank the whole scene.
          <Suspense key={`cube-${x}-${z}`} fallback={null}>
            <InteractiveCube
              position={[ox + x * BLOCK_SIZE, height - 0.5 + 0.4 + oy, oz + z * BLOCK_SIZE]}
              name={game.name}
              link={game.url}
              icon={game.icon}
            />
          </Suspense>
        );
      }
    }
  }

  return (
    <>
      {blocks}
      {cubes}
    </>
  );
}

export default function Scene({ islands }: { islands: IslandData[] }) {
  return (
    <group>
      {islands.map((island) => (
        <Island key={island.name} {...island} />
      ))}
    </group>
  );
}
