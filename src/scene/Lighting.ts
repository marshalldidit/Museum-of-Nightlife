import * as THREE from 'three';
import { museumConfig } from '../config/museumConfig';

/** Low ambient gallery light plus a few soft ceiling pools along the hallway. */
export class Lighting {
  readonly group = new THREE.Group();

  constructor() {
    const { height, startZ, endZ } = museumConfig.hallway;

    this.group.add(new THREE.AmbientLight(0xb8b0c8, 0.35));
    this.group.add(new THREE.HemisphereLight(0x8a8296, 0x0b0a0c, 0.6));

    // Soft overhead pools between exhibits, so the walk has rhythm.
    for (let z = startZ - 3; z > endZ + 1; z -= 6) {
      const p = new THREE.PointLight(0xffe7c7, 6, 8, 1.5);
      p.position.set(0, height - 0.25, z);
      this.group.add(p);
    }
  }
}
