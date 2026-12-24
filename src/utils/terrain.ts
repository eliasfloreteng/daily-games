import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  HalfFloatType,
  DataUtils,
  LinearFilter,
  RedFormat,
  ShapeUtils,
  Vector2,
} from 'three';
import type { Island } from '../data/islands';
import { seededRandom } from './random';

/** Underside of every island, and the table they stand on. */
export const BASE_Y = -0.5;

// Radius of the corners seen from above, and of the pressed edges.
const CORNER_RADIUS = 0.1;
const EDGE_RADIUS = 0.025;
// Heights are built up from sheets of at most this thickness.
const SHEET_THICKNESS = 0.25;
const CORNER_SEGMENTS = 5;
const EDGE_SEGMENTS = 3;

export interface Cell {
  x: number;
  z: number;
  height: number;
}

const cellCache = new Map<string, Cell[]>();

/** The ground of an island. Never depends on which games are visible. */
export function getCells({ name, gridSize, cubePositions }: Island): Cell[] {
  const cached = cellCache.get(name);
  if (cached) return cached;

  const cells: Cell[] = [];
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
      cells.push({ x, z, height });
    }
  }
  cellCache.set(name, cells);
  return cells;
}

interface OutlinePoint {
  x: number;
  z: number;
  /** Outward normal. */
  nx: number;
  nz: number;
}

/** Closed loops around a set of cells, solid on the left. Holes run the other way. */
function traceCorners(cells: Cell[]): Vector2[][] {
  const key = (x: number, z: number) => `${x},${z}`;
  const solid = new Set(cells.map(c => key(c.x, c.z)));
  const edges = new Map<string, { from: Vector2; dir: Vector2 }[]>();

  const addEdge = (x: number, z: number, dx: number, dz: number) => {
    const list = edges.get(key(x, z)) ?? [];
    list.push({ from: new Vector2(x, z), dir: new Vector2(dx, dz) });
    edges.set(key(x, z), list);
  };
  for (const { x, z } of cells) {
    if (!solid.has(key(x, z - 1))) addEdge(x - 0.5, z - 0.5, 1, 0);
    if (!solid.has(key(x + 1, z))) addEdge(x + 0.5, z - 0.5, 0, 1);
    if (!solid.has(key(x, z + 1))) addEdge(x + 0.5, z + 0.5, -1, 0);
    if (!solid.has(key(x - 1, z))) addEdge(x - 0.5, z + 0.5, 0, -1);
  }

  const loops: Vector2[][] = [];
  for (const list of edges.values()) {
    while (list.length) {
      const first = list.pop()!;
      const path = [first];
      let last = first;
      for (;;) {
        const x = last.from.x + last.dir.x;
        const z = last.from.y + last.dir.y;
        if (x === first.from.x && z === first.from.y) break;
        const next = edges.get(key(x, z))!;
        // Cells that only touch at a corner stay separate: turn left there.
        const left = next.findIndex(e => last.dir.cross(e.dir) > 0);
        last = next.splice(Math.max(left, 0), 1)[0];
        path.push(last);
      }
      // Only the points where the direction changes.
      loops.push(
        path
          .filter((e, i) => e.dir.dot(path[(i + path.length - 1) % path.length].dir) === 0)
          .map(e => e.from)
      );
    }
  }
  return loops;
}

function roundCorners(corners: Vector2[]): OutlinePoint[] {
  const points: OutlinePoint[] = [];
  corners.forEach((corner, i) => {
    const before = corners[(i + corners.length - 1) % corners.length];
    const after = corners[(i + 1) % corners.length];
    const d0 = corner.clone().sub(before).normalize();
    const d1 = after.clone().sub(corner).normalize();
    const cx = corner.x + (d1.x - d0.x) * CORNER_RADIUS;
    const cz = corner.y + (d1.y - d0.y) * CORNER_RADIUS;
    const side = d0.cross(d1) > 0 ? CORNER_RADIUS : -CORNER_RADIUS;
    for (let s = 0; s <= CORNER_SEGMENTS; s++) {
      const a = (s / CORNER_SEGMENTS) * (Math.PI / 2);
      const nx = d0.y * Math.cos(a) + d1.y * Math.sin(a);
      const nz = -d0.x * Math.cos(a) - d1.x * Math.sin(a);
      points.push({ x: cx + nx * side, z: cz + nz * side, nx, nz });
    }
  });
  return points;
}

function isInside(point: Vector2, polygon: Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * One mesh for a whole island: a stack of card sheets, each cut along the
 * outline of the cells reaching it, with rounded corners and edges.
 */
export function buildIslandGeometry(island: Island): BufferGeometry {
  const cells = getCells(island);
  const [ox, oy, oz] = island.offset;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  const addVertex = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    positions.push(ox + x, oy + BASE_Y + y, oz + z);
    normals.push(nx, ny, nz);
    return positions.length / 3 - 1;
  };

  const levels = [...new Set(cells.map(c => c.height))].sort((a, b) => a - b);
  const sheets = levels.flatMap((level, i) => {
    const from = i === 0 ? 0 : levels[i - 1];
    const count = Math.ceil((level - from) / SHEET_THICKNESS - 1e-6);
    const thickness = (level - from) / count;
    return Array.from({ length: count }, (_, s) => ({ bottom: from + s * thickness, top: from + (s + 1) * thickness, level }));
  });
  for (const { bottom, top, level } of sheets) {
    const loops = traceCorners(cells.filter(c => c.height >= level));
    const caps: { points: Vector2[]; isHole: boolean }[] = [];

    // How far in, how high, and which way the surface faces up the side.
    const profile: { inset: number; y: number; out: number; up: number }[] = [];
    for (let s = 0; s <= EDGE_SEGMENTS; s++) {
      const a = (1 - s / EDGE_SEGMENTS) * (Math.PI / 2);
      const [out, up] = [Math.cos(a), Math.sin(a)];
      profile.push({ inset: (1 - out) * EDGE_RADIUS, y: bottom + (1 - up) * EDGE_RADIUS, out, up: -up });
    }
    for (let s = 0; s < EDGE_SEGMENTS; s++) {
      const a = (s / EDGE_SEGMENTS) * (Math.PI / 2);
      const [out, up] = [Math.cos(a), Math.sin(a)];
      profile.push({ inset: (1 - out) * EDGE_RADIUS, y: top - (1 - up) * EDGE_RADIUS, out, up });
    }
    // Exact, as any rounding here leaves cracks around the flat top.
    profile.push({ inset: EDGE_RADIUS, y: top, out: 0, up: 1 });

    for (const loop of loops) {
      const outline = roundCorners(loop);
      const start = positions.length / 3;
      for (const { inset, y, out, up } of profile) {
        for (const p of outline) {
          addVertex(p.x - p.nx * inset, y, p.z - p.nz * inset, p.nx * out, up, p.nz * out);
        }
      }
      for (let row = 0; row < profile.length - 1; row++) {
        for (let i = 0; i < outline.length; i++) {
          const a = start + row * outline.length + i;
          const b = start + row * outline.length + ((i + 1) % outline.length);
          indices.push(a, a + outline.length, b, b, a + outline.length, b + outline.length);
        }
      }
      caps.push({
        points: outline.map(p => new Vector2(p.x - p.nx * EDGE_RADIUS, p.z - p.nz * EDGE_RADIUS)),
        isHole: ShapeUtils.area(loop) < 0,
      });
    }

    const holes = caps.filter(c => c.isHole);
    for (const { points } of caps.filter(c => !c.isHole)) {
      const ownHoles = holes.filter(h => isInside(h.points[0], points)).map(h => h.points);
      const all = [points, ...ownHoles].flat();
      const start = positions.length / 3;
      for (const p of all) addVertex(p.x, top, p.y, 0, 1, 0);
      for (const [a, b, c] of ShapeUtils.triangulateShape(points, ownHoles)) {
        const facesUp = ShapeUtils.area([all[a], all[b], all[c]]) < 0;
        indices.push(start + a, start + (facesUp ? b : c), start + (facesUp ? c : b));
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export interface HeightMap {
  texture: DataTexture;
  origin: Vector2;
  size: Vector2;
}

const TEXELS_PER_CELL = 8;
const BLUR_RADIUS = 2;
const BLUR_PASSES = 2;
const MARGIN = 2;

/**
 * Blurred heights of everything on the table. A point lying below the blurred
 * height has taller neighbours, which is all the shader needs for soft
 * occlusion in the corners: one texture read instead of a screen-space pass.
 */
export function buildHeightMap(islands: Island[]): HeightMap {
  const cells = islands.flatMap(island =>
    getCells(island).map(c => ({ x: c.x + island.offset[0], z: c.z + island.offset[2], height: c.height + island.offset[1] }))
  );
  const xs = cells.map(c => c.x);
  const zs = cells.map(c => c.z);
  const minX = Math.min(...xs) - MARGIN;
  const minZ = Math.min(...zs) - MARGIN;
  const columns = Math.max(...xs) + MARGIN - minX + 1;
  const rows = Math.max(...zs) + MARGIN - minZ + 1;
  const width = columns * TEXELS_PER_CELL;
  const height = rows * TEXELS_PER_CELL;

  let data = new Float32Array(width * height);
  for (const cell of cells) {
    const left = (cell.x - minX) * TEXELS_PER_CELL;
    const top = (cell.z - minZ) * TEXELS_PER_CELL;
    for (let row = top; row < top + TEXELS_PER_CELL; row++) {
      data.fill(cell.height, row * width + left, row * width + left + TEXELS_PER_CELL);
    }
  }
  for (let pass = 0; pass < BLUR_PASSES; pass++) {
    for (const step of [1, width]) {
      const blurred = new Float32Array(data.length);
      for (let i = 0; i < data.length; i++) {
        let sum = 0;
        for (let k = -BLUR_RADIUS; k <= BLUR_RADIUS; k++) sum += data[i + k * step] ?? 0;
        blurred[i] = sum / (2 * BLUR_RADIUS + 1);
      }
      data = blurred;
    }
  }

  // Half floats: unlike full floats, these can be filtered on every phone.
  const texture = new DataTexture(Uint16Array.from(data, DataUtils.toHalfFloat), width, height, RedFormat, HalfFloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, origin: new Vector2(minX - 0.5, minZ - 0.5), size: new Vector2(columns, rows) };
}
