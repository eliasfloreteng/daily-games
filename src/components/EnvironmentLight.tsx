import { useLoader } from '@react-three/fiber';
import { EquirectangularReflectionMapping } from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
// drei's "city" preset (Poly Haven's Potsdamer Platz, CC0) scaled from 1024 to
// 128 px wide: it only lights matte surfaces, and 1.5 MB held up the first load.
// Preloaded from index.html.
import environmentUrl from '../assets/environment.hdr?url';

export default function EnvironmentLight() {
  const texture = useLoader(HDRLoader, environmentUrl);
  return <primitive attach="environment" object={texture} mapping={EquirectangularReflectionMapping} />;
}
