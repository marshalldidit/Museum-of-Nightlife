import * as THREE from 'three';
import { audioConfig } from '../config/audioConfig';
import { museumConfig } from '../config/museumConfig';
import { AudioManager } from '../audio/AudioManager';
import { SpatialAudioController } from '../audio/SpatialAudioController';
import { exhibits, exhibitsById } from '../data/exhibits';
import { navigationNodes } from '../data/navigationNodes';
import { CameraController } from '../navigation/CameraController';
import { InputController, type InputAction } from '../navigation/InputController';
import { NavigationController } from '../navigation/NavigationController';
import { MuseumScene } from '../scene/MuseumScene';
import { AudioControls } from '../ui/AudioControls';
import { DebugPanel } from '../ui/DebugPanel';
import { EntranceScreen } from '../ui/EntranceScreen';
import { ExhibitDetail } from '../ui/ExhibitDetail';
import { NavigationHints } from '../ui/NavigationHints';
import { ExperienceState } from './ExperienceState';

/**
 * Wires everything together around one shared ExperienceState.
 * Frame loop: camera tween → state.setFrame → scene + audio read state → render.
 */
export class Experience {
  readonly state: ExperienceState;
  private scene: MuseumScene;
  private cameraCtl: CameraController;
  private nav: NavigationController;
  private input: InputController;
  private audio = new AudioManager();
  private spatial: SpatialAudioController;
  private entrance: EntranceScreen;
  private detail: ExhibitDetail;
  private controls: AudioControls;
  private hints: NavigationHints;
  private debug: DebugPanel;
  private lastTime = performance.now();
  private hasWalked = false;

  constructor(root: HTMLElement) {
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
    this.scene = new MuseumScene(stage, exhibits);
    this.cameraCtl = new CameraController(this.scene.camera, start.z, 0, reducedMotion);
    this.nav = new NavigationController(navigationNodes, this.cameraCtl, this.state, (which) =>
      this.hints.flash(which === 'end' ? 'End of the hallway — more exhibits in Phase 1' : 'The entrance is behind you'),
    );

    // --- Audio ------------------------------------------------------------------
    const positions = new Map<string, THREE.Vector3>();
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

    // Pre-render placeholder loops while the visitor reads the entrance screen.
    this.audio
      .prepare(exhibits)
      .catch(() => {})
      .finally(() => this.entrance.setReady());

    if (import.meta.env.DEV || debugFromUrl) {
      (window as unknown as Record<string, unknown>).__museum = this;
    }

    requestAnimationFrame(this.frame);
  }

  private async enter(): Promise<void> {
    try {
      const sources = exhibits.map((exhibit) => ({
        exhibit,
        position: this.scene.exhibitViews.get(exhibit.id)!.artifactWorldPosition,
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
    (document.activeElement as HTMLElement | null)?.blur?.();
  }

  private onAction(action: InputAction): void {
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
        if (s.openExhibitId) this.closeDetail();
        else this.hints.hideLegend();
        return;
      case 'inspect':
        return this.inspect();
    }
    if (s.openExhibitId) return; // no walking while inspecting
    this.hints.hideLegend();
    if (action === 'forward' || action === 'back') this.hasWalked = true;
    this.nav.command(action);
  }

  private inspect(): void {
    const s = this.state.get();
    if (s.openExhibitId) return;
    if (!s.focusedExhibitId) {
      const { left, right } = this.nav.exhibitsAtNode();
      this.hints.flash(left || right ? `Turn ${left ? 'left ←' : 'right →'} to face the exhibit first` : 'Face an exhibit to inspect it');
      return;
    }
    const ex = exhibitsById.get(s.focusedExhibitId);
    if (!ex) return;
    this.detail.open(ex);
    this.state.set({ openExhibitId: ex.id, mode: 'immersion' });
  }

  private closeDetail(): void {
    if (!this.state.get().openExhibitId) return;
    this.detail.close();
    this.state.set({ openExhibitId: null, mode: this.state.get().focusedExhibitId ? 'observation' : 'exploration' });
  }

  private toggleMute(): void {
    const muted = !this.state.get().muted;
    this.state.set({ muted });
    this.audio.setMuted(muted);
    this.controls.setMuted(muted);
    this.hints.flash(muted ? 'Muted' : 'Sound on', 900);
  }

  private onStateChange(s: Readonly<import('./ExperienceState').ExperienceStateData>, changed: ReadonlySet<string>): void {
    if (changed.has('focusedExhibitId')) {
      this.scene.exhibitViews.forEach((v, id) => v.setHighlighted(id === s.focusedExhibitId));
    }
    if (s.mode !== 'entrance' && s.mode !== 'immersion') {
      const mode = s.focusedExhibitId && !s.isRotating ? 'observation' : 'exploration';
      if (mode !== s.mode) this.state.set({ mode });
    }
    this.updateCaption();
  }

  private updateCaption(): void {
    const s = this.state.get();
    if (s.mode === 'entrance' || s.openExhibitId) return this.hints.setCaption(null);
    if (s.isMoving) return this.hints.setCaption(null);

    if (s.focusedExhibitId && !s.isRotating) {
      const ex = exhibitsById.get(s.focusedExhibitId)!;
      return this.hints.setCaption(
        `<span class="caption__tag">${ex.label}</span><strong>${ex.venueName}</strong> <span class="caption__era">${ex.era}</span><span class="caption__act"><kbd>Enter</kbd> inspect</span>`,
      );
    }
    if (s.orientation === 'forward' && !s.isRotating) {
      const { left, right } = this.nav.exhibitsAtNode();
      const id = left ?? right;
      if (id) {
        const ex = exhibitsById.get(id)!;
        const arrow = left ? '<kbd>←</kbd>' : '<kbd>→</kbd>';
        return this.hints.setCaption(`<strong>${ex.venueName}</strong> on your ${left ? 'left' : 'right'} ${arrow}`);
      }
      if (!this.hasWalked) return this.hints.setCaption('<kbd>↑</kbd> walk toward the music');
    }
    this.hints.setCaption(null);
  }

  private frame = (now: number): void => {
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
