import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
  type MeshStandardMaterialParameters,
} from 'three';
import { BASE_Y, type HeightMap } from './terrain';
import { seededRandom } from './random';

const SIZE = 512;
/** World units covered by one repeat of the texture. */
const TILE = 3;

/**
 * Tileable paper: the slope of the surface in red and green, its tone in blue.
 * Generated on the first use, as it would be a few hundred KB to download.
 */
function createPaperTexture(): DataTexture {
  const wrap = SIZE - 1;
  const surface = new Float32Array(SIZE * SIZE);

  // Pulp: smooth noise at a few sizes, coarse to fine.
  for (const [grid, strength] of [[16, 0.3], [64, 0.35], [128, 0.5], [256, 0.5]]) {
    const noise = Float32Array.from({ length: grid * grid }, (_, i) => seededRandom(`pulp:${grid}:${i}`) - 0.5);
    const cell = SIZE / grid;
    for (let y = 0; y < SIZE; y++) {
      const gy = Math.floor(y / cell);
      const fy = y / cell - gy;
      const sy = fy * fy * (3 - 2 * fy);
      const row0 = gy * grid;
      const row1 = ((gy + 1) % grid) * grid;
      for (let x = 0; x < SIZE; x++) {
        const gx = Math.floor(x / cell);
        const fx = x / cell - gx;
        const sx = fx * fx * (3 - 2 * fx);
        const nx = (gx + 1) % grid;
        const a = noise[row0 + gx] + (noise[row0 + nx] - noise[row0 + gx]) * sx;
        const b = noise[row1 + gx] + (noise[row1 + nx] - noise[row1 + gx]) * sx;
        surface[y * SIZE + x] += (a + (b - a) * sy) * strength;
      }
    }
  }

  // Fibres: short curved strands pressed into the pulp.
  for (let i = 0; i < 1400; i++) {
    const random = (what: string) => seededRandom(`fibre:${i}:${what}`);
    let x = random('x') * SIZE;
    let y = random('y') * SIZE;
    let angle = random('angle') * Math.PI * 2;
    const bend = (random('bend') - 0.5) * 0.09;
    const length = 14 + random('length') * 34;
    const strength = (random('strength') - 0.35) * 0.3;
    for (let s = 0; s < length; s++) {
      const fade = Math.sin((s / length) * Math.PI) * strength;
      const px = Math.floor(x);
      const py = Math.floor(y);
      const fx = x - px;
      const fy = y - py;
      surface[(py & wrap) * SIZE + (px & wrap)] += fade * (1 - fx) * (1 - fy);
      surface[(py & wrap) * SIZE + ((px + 1) & wrap)] += fade * fx * (1 - fy);
      surface[((py + 1) & wrap) * SIZE + (px & wrap)] += fade * (1 - fx) * fy;
      surface[((py + 1) & wrap) * SIZE + ((px + 1) & wrap)] += fade * fx * fy;
      x += Math.cos(angle);
      y += Math.sin(angle);
      angle += bend;
    }
  }

  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const at = (dx: number, dy: number) => surface[((y + dy) & wrap) * SIZE + ((x + dx) & wrap)];
      const i = (y * SIZE + x) * 4;
      data[i] = 127.5 + (at(1, 0) - at(-1, 0)) * 255;
      data[i + 1] = 127.5 + (at(0, 1) - at(0, -1)) * 255;
      data[i + 2] = 127.5 + at(0, 0) * 127.5;
      data[i + 3] = 255;
    }
  }

  const texture = new DataTexture(new Uint8Array(data.buffer), SIZE, SIZE);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

let paperTexture: DataTexture | undefined;

const VERTEX_PARS = /* glsl */ `
varying vec3 vPaperPosition;
varying vec3 vPaperNormal;
void main() {`;

const VERTEX = /* glsl */ `
#include <begin_vertex>
vPaperPosition = position;
vPaperNormal = normal;`;

const FRAGMENT_PARS = /* glsl */ `
uniform sampler2D paperMap;
uniform mat3 normalMatrix;
varying vec3 vPaperPosition;
varying vec3 vPaperNormal;
#ifdef PAPER_OCCLUSION
  uniform sampler2D heightMap;
  uniform vec2 heightOrigin;
  uniform vec2 heightSize;
#endif
void main() {`;

// The paper is laid on along whichever axis the surface faces the most, so
// nothing needs texture coordinates and the grain has the same size everywhere.
const FRAGMENT_COLOR = /* glsl */ `
#include <map_fragment>
vec3 paperAxis = abs(vPaperNormal);
bool paperFacesX = paperAxis.x > paperAxis.y && paperAxis.x > paperAxis.z;
bool paperFacesY = !paperFacesX && paperAxis.y > paperAxis.z;
vec2 paperUv = (paperFacesX ? vPaperPosition.zy : paperFacesY ? vPaperPosition.xz : vPaperPosition.xy) / ${TILE.toFixed(1)};
vec3 paper = texture2D(paperMap, paperUv).xyz * 2.0 - 1.0;
// A second, larger and turned copy hides the repeats.
float paperCloud = texture2D(paperMap, vec2(paperUv.y, -paperUv.x) * 0.19).z * 2.0 - 1.0;
#ifdef USE_MAP
  // Ink never gets fully black on paper.
  diffuseColor.rgb = diffuseColor.rgb * 0.94 + 0.022;
#endif
diffuseColor.rgb *= 1.0 + paper.z * 0.1 + paperCloud * 0.06;
// Folding breaks the fibres, which leaves the crease a little paler.
float paperCrease = smoothstep(0.02, 0.2, 1.0 - max(paperAxis.x, max(paperAxis.y, paperAxis.z)));
diffuseColor.rgb += (1.0 - diffuseColor.rgb) * paperCrease * 0.25;
#ifdef PAPER_OCCLUSION
  // Look a little outwards, so that walls see what stands in front of them.
  vec2 heightUv = (vPaperPosition.xz + vPaperNormal.xz * 0.35 - heightOrigin) / heightSize;
  float buried = texture2D(heightMap, heightUv).r - (vPaperPosition.y - ${BASE_Y.toFixed(1)});
  // Light bounces between sheets of paper, so the corners stay warm.
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.47, 0.45), 1.0 - exp(-2.2 * max(buried, 0.0)));
#endif`;

const FRAGMENT_NORMAL = /* glsl */ `
#include <normal_fragment_maps>
// The light rakes across the sides, which shows their grain more.
vec2 paperSlope = paper.xy * PAPER_RELIEF * (paperFacesY ? 1.0 : 0.35);
vec3 paperBump = paperFacesX ? vec3(0.0, paperSlope.y, paperSlope.x)
  : paperFacesY ? vec3(paperSlope.x, 0.0, paperSlope.y)
  : vec3(paperSlope, 0.0);
normal = normalize(normal - normalMatrix * paperBump);`;

interface PaperOptions extends MeshStandardMaterialParameters {
  /** How deep the grain is. */
  relief?: number;
  /** Darkens the corners between blocks. Needs a mesh in the scene's own coordinates. */
  heightMap?: HeightMap;
}

export function createPaperMaterial({ relief = 0.45, heightMap, ...parameters }: PaperOptions): MeshStandardMaterial {
  paperTexture ??= createPaperTexture();
  const material = new MeshStandardMaterial({ roughness: 0.95, metalness: 0, ...parameters });
  material.defines.PAPER_RELIEF = relief.toFixed(2);
  if (heightMap) material.defines.PAPER_OCCLUSION = '';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.paperMap = { value: paperTexture };
    if (heightMap) {
      shader.uniforms.heightMap = { value: heightMap.texture };
      shader.uniforms.heightOrigin = { value: heightMap.origin };
      shader.uniforms.heightSize = { value: heightMap.size };
    }
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', VERTEX_PARS)
      .replace('#include <begin_vertex>', VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', FRAGMENT_PARS)
      .replace('#include <map_fragment>', FRAGMENT_COLOR)
      .replace('#include <normal_fragment_maps>', FRAGMENT_NORMAL);
  };
  return material;
}
