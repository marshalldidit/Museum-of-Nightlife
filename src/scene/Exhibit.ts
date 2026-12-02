import * as THREE from 'three';
import { museumConfig } from '../config/museumConfig';
import type { Exhibit } from '../data/types';
import { createMissingArtifactTexture, createWallLabelTexture } from './textures';

const textureLoader = new THREE.TextureLoader();

/**
 * One wall exhibit: framed artifact, wall label, spotlight and a coloured wash.
 * Local space: +Z faces into the hallway, +X is the visitor's right when facing it.
 */
export class ExhibitView {
  readonly group = new THREE.Group();
  readonly data: Exhibit;
  /** World-space centre of the artifact surface — also the audio source position. */
  readonly artifactWorldPosition = new THREE.Vector3();

  private artifactMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private frameGroup = new THREE.Group();
  private spot: THREE.SpotLight;
  private wash: THREE.PointLight;
  private baseSpotIntensity: number;
  private highlight = 0;
  private highlightTarget = 0;
  private disposables: { dispose(): void }[] = [];

  constructor(data: Exhibit) {
    this.data = data;
    const cfg = museumConfig.exhibit;
    const halfW = museumConfig.hallway.width / 2;
    const side = data.wallSide === 'left' ? -1 : 1;

    this.group.position.set(side * (halfW - cfg.wallOffset), 0, data.hallwayZ);
    this.group.rotation.y = data.wallSide === 'left' ? Math.PI / 2 : -Math.PI / 2;
    this.group.name = `exhibit:${data.id}`;

    // --- Artifact (start at 2:3, resized once the image loads) -------------
    const h = cfg.artifactHeight;
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 });
    this.artifactMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.artifactMesh.position.set(0, cfg.centreHeight, cfg.frameDepth + 0.002);
    this.group.add(this.artifactMesh, this.frameGroup);
    this.setArtifactSize((h * 2) / 3, h);
    this.disposables.push(this.artifactMesh.geometry, mat);

    // --- Wall label ----------------------------------------------------------
    const labelTex = createWallLabelTexture({
      tag: data.label,
      title: data.venueName,
      lines: [data.era, data.genres.join(' · ')],
      footnote: data.artifact.isPlaceholder ? 'Placeholder exhibit' : undefined,
      accent: data.lightingConfiguration.washColor,
    });
    const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.9 });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.333), labelMat);
    label.position.set(1.2, 1.4, 0.012);
    this.group.add(label);
    this.disposables.push(label.geometry, labelMat, labelTex);

    // --- Lighting ------------------------------------------------------------
    const lc = data.lightingConfiguration;
    this.baseSpotIntensity = lc.spotIntensity;
    this.spot = new THREE.SpotLight(lc.spotColor, lc.spotIntensity, 9, THREE.MathUtils.degToRad(19), 0.55, 1.6);
    this.spot.position.set(0, museumConfig.hallway.height - 0.15, 2.1);
    this.spot.target.position.set(0, cfg.centreHeight - 0.1, 0);
    this.group.add(this.spot, this.spot.target);

    this.wash = new THREE.PointLight(lc.washColor, lc.washIntensity, 4.5, 1.8);
    this.wash.position.set(0, 0.35, 0.5);
    this.group.add(this.wash);

    // Ceiling fixture (small dark can) so the spotlight has a visible source.
    const canMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.4, metalness: 0.6 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.18, 20), canMat);
    can.position.copy(this.spot.position).add(new THREE.Vector3(0, 0.06, 0));
    this.group.add(can);
    this.disposables.push(can.geometry, canMat);

    if (lc.frameStyle === 'iron') this.addGothicArch();

    this.group.updateMatrixWorld(true);
    this.artifactMesh.getWorldPosition(this.artifactWorldPosition);

    this.loadArtifact();
  }

  /** 0 → 1: brighten the spotlight while the visitor faces this exhibit. */
  setHighlighted(on: boolean): void {
    this.highlightTarget = on ? 1 : 0;
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-dt * 5);
    this.highlight += (this.highlightTarget - this.highlight) * k;
    this.spot.intensity = this.baseSpotIntensity * (1 + 0.35 * this.highlight);
    this.wash.intensity = this.data.lightingConfiguration.washIntensity * (1 + 0.6 * this.highlight);
  }

  private loadArtifact(): void {
    const { artifact } = this.data;
    textureLoader.load(
      artifact.imageUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        const img = tex.image as { width: number; height: number };
        const aspect = img.width && img.height ? img.width / img.height : 2 / 3;
        this.applyTexture(tex, aspect);
      },
      undefined,
      () => {
        console.warn(`[exhibit] Could not load artifact image: ${artifact.imageUrl}`);
        this.applyTexture(createMissingArtifactTexture(this.data.venueName), 2 / 3);
      },
    );
  }

  private applyTexture(tex: THREE.Texture, aspect: number): void {
    const mat = this.artifactMesh.material;
    mat.map = tex;
    mat.needsUpdate = true;
    this.disposables.push(tex);
    const h = museumConfig.exhibit.artifactHeight;
    this.setArtifactSize(h * aspect, h);
  }

  /** Size the artifact to its true aspect ratio and rebuild the frame around it. */
  private setArtifactSize(w: number, h: number): void {
    this.artifactMesh.scale.set(w, h, 1);
    this.frameGroup.clear();

    const { frameBorder: b, frameDepth: d, centreHeight: cy } = museumConfig.exhibit;
    const gilded = this.data.lightingConfiguration.frameStyle === 'gilded';
    const frameMat = new THREE.MeshStandardMaterial(
      gilded
        ? { color: 0xc9a24a, metalness: 0.95, roughness: 0.28 }
        : { color: 0x1a1a1c, metalness: 0.7, roughness: 0.55 },
    );
    const backMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, d), backMat);
    back.position.set(0, cy, d / 2);
    this.frameGroup.add(back);

    const bars: [number, number, number, number][] = [
      [w + 2 * b, b, 0, h / 2 + b / 2],
      [w + 2 * b, b, 0, -h / 2 - b / 2],
      [b, h, -w / 2 - b / 2, 0],
      [b, h, w / 2 + b / 2, 0],
    ];
    for (const [bw, bh, x, y] of bars) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, d + 0.03), frameMat);
      bar.position.set(x, cy + y, (d + 0.03) / 2);
      this.frameGroup.add(bar);
      this.disposables.push(bar.geometry);
    }
    this.disposables.push(back.geometry, frameMat, backMat);
  }

  /** Thin pointed-arch outline above the Limelight frame — a visual cue only. */
  private addGothicArch(): void {
    const cy = museumConfig.exhibit.centreHeight;
    const h = museumConfig.exhibit.artifactHeight;
    const halfW = 0.85;
    const baseY = cy - h / 2 - 0.25;
    const springY = cy + h / 2 - 0.1;
    const apexY = springY + 0.95;

    const pts: THREE.Vector3[] = [];
    pts.push(new THREE.Vector3(-halfW, baseY, 0.01));
    pts.push(new THREE.Vector3(-halfW, springY, 0.01));
    const curveL = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-halfW, springY, 0.01),
      new THREE.Vector3(-halfW, apexY - 0.25, 0.01),
      new THREE.Vector3(0, apexY, 0.01),
    );
    const curveR = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, apexY, 0.01),
      new THREE.Vector3(halfW, apexY - 0.25, 0.01),
      new THREE.Vector3(halfW, springY, 0.01),
    );
    pts.push(...curveL.getPoints(20).slice(1), ...curveR.getPoints(20).slice(1));
    pts.push(new THREE.Vector3(halfW, baseY, 0.01));

    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0x7a1424 });
    const line = new THREE.Line(geo, mat);
    this.group.add(line);
    this.disposables.push(geo, mat);
  }

  dispose(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];
  }
}
