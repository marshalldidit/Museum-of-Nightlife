import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { museumConfig } from '../config/museumConfig';
import { createFloorTexture, createWallTypeTexture } from './textures';

/**
 * Enclosed hallway: floor (with a faint reflection), two long walls,
 * ceiling, end walls, baseboards, a ceiling light slot and era markers.
 */
export class Hallway {
  readonly group = new THREE.Group();
  private disposables: { dispose(): void }[] = [];

  constructor(options: { reflections: boolean }) {
    const { width, height, startZ, endZ } = museumConfig.hallway;
    const length = startZ - endZ;
    const midZ = (startZ + endZ) / 2;
    const halfW = width / 2;

    // --- Floor -------------------------------------------------------------
    if (options.reflections) {
      const mirror = new Reflector(new THREE.PlaneGeometry(width, length), {
        textureWidth: 1024,
        textureHeight: 1024,
        color: 0x5a5a66,
        clipBias: 0.003,
      });
      mirror.rotation.x = -Math.PI / 2;
      mirror.position.set(0, -0.002, midZ);
      this.group.add(mirror);
      this.disposables.push(mirror as unknown as { dispose(): void });
    }

    const floorTex = createFloorTexture();
    floorTex.repeat.set(width / 3, length / 3);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.55,
      metalness: 0.0,
      transparent: options.reflections,
      opacity: options.reflections ? 0.86 : 1,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, length), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, midZ);
    this.group.add(floor);
    this.track(floor, floorTex);

    // --- Walls ---------------------------------------------------------------
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x34302f, roughness: 0.92 });
    const wallGeo = new THREE.PlaneGeometry(length, height);

    const left = new THREE.Mesh(wallGeo, wallMat);
    left.rotation.y = Math.PI / 2;
    left.position.set(-halfW, height / 2, midZ);
    const right = new THREE.Mesh(wallGeo, wallMat);
    right.rotation.y = -Math.PI / 2;
    right.position.set(halfW, height / 2, midZ);
    this.group.add(left, right);

    const endWallGeo = new THREE.PlaneGeometry(width, height);
    const farWall = new THREE.Mesh(endWallGeo, wallMat);
    farWall.position.set(0, height / 2, endZ);
    const entranceWall = new THREE.Mesh(endWallGeo, wallMat);
    entranceWall.rotation.y = Math.PI;
    entranceWall.position.set(0, height / 2, startZ);
    this.group.add(farWall, entranceWall);
    this.track(left, null);
    this.track(farWall, null);

    // --- Ceiling ----------------------------------------------------------
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x111014, roughness: 1 });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, length), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, height, midZ);
    this.group.add(ceiling);
    this.track(ceiling, null);

    // Recessed light slot running down the centre of the ceiling.
    const slotMat = new THREE.MeshBasicMaterial({ color: 0x6e655a });
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.04, length - 2), slotMat);
    slot.rotation.x = Math.PI / 2;
    slot.position.set(0, height - 0.005, midZ);
    this.group.add(slot);
    this.track(slot, null);

    // --- Baseboards (thin dark strips) --------------------------------------
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x0c0b0d, roughness: 0.6 });
    const baseGeo = new THREE.BoxGeometry(0.03, 0.12, length);
    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(baseGeo, baseMat);
      b.position.set(side * (halfW - 0.015), 0.06, midZ);
      this.group.add(b);
    }
    this.track(new THREE.Mesh(baseGeo, baseMat), null);

    // --- Wall type: title at the far wall, entrance plaque behind start ----
    this.addWallType('After Dark', 'Phase 0 · Proof of concept', new THREE.Vector3(0, 2.4, endZ + 0.01), 0, 3.6);
    this.addWallType('NYC Nightlife', 'Museum · prototype', new THREE.Vector3(0, 2.4, startZ - 0.01), Math.PI, 3.6);
  }

  /** Large faint era markers painted on the wall ahead of each exhibit. */
  addEraMarker(text: string, sub: string, side: 'left' | 'right', z: number): void {
    const halfW = museumConfig.hallway.width / 2;
    const x = side === 'left' ? -halfW + 0.01 : halfW - 0.01;
    const rotY = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
    this.addWallType(text, sub, new THREE.Vector3(x, 3.3, z), rotY, 2.4, 'rgba(236,232,223,0.38)');
  }

  private addWallType(
    text: string,
    sub: string | null,
    position: THREE.Vector3,
    rotY: number,
    widthM: number,
    color?: string,
  ): void {
    const tex = createWallTypeTexture(text, sub, color);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(widthM, widthM / 2), mat);
    mesh.position.copy(position);
    mesh.rotation.y = rotY;
    this.group.add(mesh);
    this.track(mesh, tex);
  }

  private track(mesh: THREE.Mesh, tex: THREE.Texture | null): void {
    this.disposables.push(mesh.geometry);
    const m = mesh.material;
    if (Array.isArray(m)) m.forEach((x) => this.disposables.push(x));
    else this.disposables.push(m);
    if (tex) this.disposables.push(tex);
  }

  dispose(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
