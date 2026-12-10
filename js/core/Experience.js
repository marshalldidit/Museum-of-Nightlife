import * as THREE from 'three';
import { audioConfig } from '../config/audioConfig.js';
import { museumConfig } from '../config/museumConfig.js';
import { AudioManager } from '../audio/AudioManager.js';
import { SpatialAudioController } from '../audio/SpatialAudioController.js';
import { exhibits as exhibitList } from '../data/exhibits.js';
import { buildLayout } from '../data/layout.js';
import { CameraController } from '../navigation/CameraController.js';
import { InputController } from '../navigation/InputController.js';
import { NavigationController } from '../navigation/NavigationController.js';
import { MuseumScene } from '../scene/MuseumScene.js';
import { AudioControls } from '../ui/AudioControls.js';
import { DebugPanel } from '../ui/DebugPanel.js';
import { EntranceScreen } from '../ui/EntranceScreen.js';
import { ExhibitDetail } from '../ui/ExhibitDetail.js';
import { NavigationHints } from '../ui/NavigationHints.js';
import { ExperienceState } from './ExperienceState.js';

// Place the exhibits along the hallway once, at startup.
const { exhibits, navigationNodes, hallwayEndZ } = buildLayout(exhibitList);
const exhibitsById = new Map(exhibits.map((e) => [e.id, e]));

/**
 * Wires everything together around one shared ExperienceState.
 * Frame loop: camera tween → state.setFrame → scene + audio read state → render.
 */
export class Experience {
  state;
  scene;
  cameraCtl;
  nav;
  input;
  audio = new AudioManager();
  spatial;
  entrance;
  detail;
  controls;
  hints;
  debug;
  lastTime = performance.now();
  hasWalked = false;

  constructor(root) {
    const reducedMotion =
      museumConfig.motion.respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const debugFromUrl = new URLSearchParams(location.search).has('debug');
    const start = navigationNodes[0];

    this.state = new ExperienceState({
      currentNodeId: start.id,
      targetNodeId: start.id,
      cameraPosition: { x: 0, y: museumConfig.camera.eyeHeight, z: start.z },
      cameraYaw: 0,
      orientation: 'forward',
      targetOrientation: 'forward',
      isMoving: false,
      isRotating: false,
      focusedExhibitId: null,
      openExhibitId: null,
      mode: 'entrance',
      audioStatus: 'preparing',
      masterVolume: audioConfig.master.defaultVolume,
      muted: false,
      reducedMotion,
      debugVisible: debugFromUrl,
    });

    // --- Visuals ---------------------------------------------------------------
    const stage = document.createElement('div');
    stage.className = 'stage';
    root.appendChild(stage);
    this.scene = new MuseumScene(stage, exhibits, hallwayEndZ);
    this.cameraCtl = new CameraController(this.scene.camera, start.z, 0, reducedMotion);
    this.nav = new NavigationController(navigationNodes, this.cameraCtl, this.state, (which) =>
      this.hints.flash(which === 'end' ? 'End of the hallway — more clubs coming soon' : 'The entrance is behind you'),
    );

    // --- Audio ------------------------------------------------------------------
    const positions = new Map();
    this.scene.exhibitViews.forEach((v, id) => positions.set(id, v.artifactWorldPosition.clone()));
    this.spatial = new SpatialAudioController(this.audio, positions);

    // --- UI --------------------------------------------------------------------
    const hud = document.createElement('div');
    hud.className = 'hud';
    root.appendChild(hud);
    this.hints = new NavigationHints(hud);
    this.controls = new AudioControls(hud, audioConfig.master.defaultVolume, {
      onMute: () => this.toggleMute(),
      onVolume: (v) => {
        this.state.set({ masterVolume: v });
        this.audio.setVolume(v);
      },
      onHelp: () => this.hints.toggleLegend(),
    });
    this.detail = new ExhibitDetail(root, () => this.closeDetail());
    this.debug = new DebugPanel(root);
    this.debug.setVisible(debugFromUrl);
    this.entrance = new EntranceScreen(root, () => this.enter());

    this.input = new InputController((a) => this.onAction(a));
    this.state.subscribe((s, changed) => this.onStateChange(s, changed));

    // Load the music while the visitor reads the entrance screen.
    this.audio
      .prepare(exhibits)
      .catch(() => {})
      .finally(() => this.entrance.setReady());

    // With ?debug in the URL, expose the experience for poking at in the browser console.
    if (debugFromUrl) window.__museum = this;

    requestAnimationFrame(this.frame);
  }

  async enter() {
    try {
      const sources = exhibits.map((exhibit) => ({
        exhibit,
        position: this.scene.exhibitViews.get(exhibit.id).artifactWorldPosition,
      }));
      await this.audio.init(sources);
      this.audio.setVolume(this.state.get().masterVolume);
      this.state.set({ audioStatus: 'running' });
    } catch (err) {
      // The museum still works visually if audio fails.
      console.error('[audio] init failed', err);
      this.state.set({ audioStatus: 'error' });
      this.hints.flash('Audio could not start in this browser — continuing without sound', 4000);
    }
    this.state.set({ mode: 'exploration' });
    this.entrance.hide();
    this.controls.show();
    this.input.setEnabled(true);
    this.hints.showLegend(9000);
    document.activeElement?.blur?.();
  }

  onAction(action) {
    const s = this.state.get();
    switch (action) {
      case 'toggleMute':
        return this.toggleMute();
      case 'toggleDebug':
        this.state.set({ debugVisible: !s.debugVisible });
        return this.debug.setVisible(!s.debugVisible);
      case 'toggleHelp':
        return this.hints.toggleLegend();
      case 'close':
        if (s.openExhibitId) {
          if (!this.detail.handleEscape()) this.closeDetail();
        } else this.hints.hideLegend();
        return;
      case 'inspect':
        return this.inspect();
    }
    if (s.openExhibitId) return; // no walking while inspecting
    this.hints.hideLegend();
    if (action === 'forward' || action === 'back') this.hasWalked = true;
    this.nav.command(action);
  }

  inspect() {
    const s = this.state.get();
    if (s.openExhibitId) return;
    if (!s.focusedExhibitId) {
      const { left, right } = this.nav.exhibitsAtNode();
      this.hints.flash(
        left || right
          ? `Turn ${left ? 'left ←' : 'right →'} to face the exhibit first`
          : 'Face an exhibit to inspect it',
      );
      return;
    }
    const ex = exhibitsById.get(s.focusedExhibitId);
    if (!ex) return;
    this.detail.open(ex);
    this.state.set({ openExhibitId: ex.id, mode: 'immersion' });
  }

  closeDetail() {
    if (!this.state.get().openExhibitId) return;
    this.detail.close();
    this.state.set({ openExhibitId: null, mode: this.state.get().focusedExhibitId ? 'observation' : 'exploration' });
  }

  toggleMute() {
    const muted = !this.state.get().muted;
    this.state.set({ muted });
    this.audio.setMuted(muted);
    this.controls.setMuted(muted);
    this.hints.flash(muted ? 'Muted' : 'Sound on', 900);
  }

  onStateChange(s, changed) {
    if (changed.has('focusedExhibitId')) {
      this.scene.exhibitViews.forEach((v, id) => v.setHighlighted(id === s.focusedExhibitId));
    }
    if (s.mode !== 'entrance' && s.mode !== 'immersion') {
      const mode = s.focusedExhibitId && !s.isRotating ? 'observation' : 'exploration';
      if (mode !== s.mode) this.state.set({ mode });
    }
    this.updateCaption();
  }

  updateCaption() {
    const s = this.state.get();
    if (s.mode === 'entrance' || s.openExhibitId) return this.hints.setCaption(null);
    if (s.isMoving) return this.hints.setCaption(null);

    if (s.focusedExhibitId && !s.isRotating) {
      const ex = exhibitsById.get(s.focusedExhibitId);
      return this.hints.setCaption(
        `<span class="caption__tag">${ex.label}</span><strong>${ex.venueName}</strong> <span class="caption__era">${ex.years}</span><span class="caption__act"><kbd>Enter</kbd> inspect</span>`,
      );
    }
    if (s.orientation === 'forward' && !s.isRotating) {
      const { left, right } = this.nav.exhibitsAtNode();
      const id = left ?? right;
      if (id) {
        const ex = exhibitsById.get(id);
        const arrow = left ? '<kbd>←</kbd>' : '<kbd>→</kbd>';
        return this.hints.setCaption(`<strong>${ex.venueName}</strong> on your ${left ? 'left' : 'right'} ${arrow}`);
      }
      if (!this.hasWalked) return this.hints.setCaption('<kbd>↑</kbd> walk toward the music');
    }
    this.hints.setCaption(null);
  }

  frame = (now) => {
    const dt = Math.min(0.1, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.cameraCtl.update(now);
    const cam = this.scene.camera;
    this.state.setFrame(cam.position, this.cameraCtl.currentYaw);

    const s = this.state.get();
    this.scene.update(dt);
    this.spatial.update(cam, s);
    this.debug.update(now, s, this.audio.contextState, this.spatial.diagnostics);
    this.scene.render();

    requestAnimationFrame(this.frame);
  };
}
