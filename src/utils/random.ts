/**
 * Deterministic stand-in for Math.random(): the same seed always gives the
 * same number in [0, 1), so anything built from it survives re-renders and
 * reloads. FNV-1a over the seed, then a murmur3 finaliser to spread the bits.
 */
export function seededRandom(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
