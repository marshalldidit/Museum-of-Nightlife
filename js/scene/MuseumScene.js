import * as THREE from 'three';
import { museumConfig } from '../config/museumConfig.js';
import { ExhibitView } from './Exhibit.js';
import { Hallway } from './Hallway.js';
import { Lighting } from './Lighting.js';

/** Owns the renderer, scene graph and camera. Knows nothing about audio. */
export class MuseumScene {
  renderer;
  scene = new THREE.Scene();
  camera;
  exhibitViews = new Map();
  hallway;

  /** exhibits and hallwayEndZ come from buildLayout() in js/data/layout.js. */
  constructor(container, exhibits, hallwayEndZ) {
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

    this.hallway = new Hallway({ reflections: true, endZ: hallwayEndZ });
    this.scene.add(this.hallway.group, new Lighting(hallwayEndZ).group);

    const decadesMarked = new Set();
    for (const ex of exhibits) {
      const view = new ExhibitView(ex);
      this.exhibitViews.set(ex.id, view);
      this.scene.add(view.group);
      // Decade marker on the wall a little before the first club of each decade.
      if (!decadesMarked.has(ex.decade)) {
        decadesMarked.add(ex.decade);
        this.hallway.addEraMarker(ex.decade, ex.genre, ex.wallSide, ex.hallwayZ + 3.2);
      }
    }

    window.addEventListener('resize', this.onResize);
  }

  update(dt) {
    for (const v of this.exhibitViews.values()) v.update(dt);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  dispose() {
    window.removeEventListener('resize', this.onResize);
    this.hallway.dispose();
    this.exhibitViews.forEach((v) => v.dispose());
    this.renderer.dispose();
  }
}
