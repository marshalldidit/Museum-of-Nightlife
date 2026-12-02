import * as THREE from 'three';
import { museumConfig } from '../config/museumConfig';
import type { Exhibit } from '../data/types';
import { ExhibitView } from './Exhibit';
import { Hallway } from './Hallway';
import { Lighting } from './Lighting';

/** Owns the renderer, scene graph and camera. Knows nothing about audio. */
export class MuseumScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly exhibitViews = new Map<string, ExhibitView>();
  private hallway: Hallway;

  constructor(container: HTMLElement, exhibits: Exhibit[]) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, museumConfig.render.maxPixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = museumConfig.render.toneMappingExposure;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(0x060507);
    this.scene.fog = new THREE.FogExp2(0x060507, museumConfig.render.fogDensity);

    const c = museumConfig.camera;
    this.camera = new THREE.PerspectiveCamera(c.fov, window.innerWidth / window.innerHeight, c.near, c.far);
    this.camera.rotation.order = 'YXZ';

    this.hallway = new Hallway({ reflections: true });
    this.scene.add(this.hallway.group, new Lighting().group);

    for (const ex of exhibits) {
      const view = new ExhibitView(ex);
      this.exhibitViews.set(ex.id, view);
      this.scene.add(view.group);
      // Era marker on the same wall, a little before the exhibit.
      this.hallway.addEraMarker(ex.era, ex.genres.join(' · '), ex.wallSide, ex.hallwayZ + 3.2);
    }

    window.addEventListener('resize', this.onResize);
  }

  update(dt: number): void {
    for (const v of this.exhibitViews.values()) v.update(dt);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.hallway.dispose();
    this.exhibitViews.forEach((v) => v.dispose());
    this.renderer.dispose();
  }
}
