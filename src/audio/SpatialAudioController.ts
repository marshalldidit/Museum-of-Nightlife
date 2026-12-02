import * as THREE from 'three';
import * as Tone from 'tone';
import { audioConfig } from '../config/audioConfig';
import type { ExperienceStateData } from '../core/ExperienceState';
import type { AudioManager } from './AudioManager';

export interface SourceDiagnostics {
  id: string;
  distance: number;
  /** Gain the Panner3D's inverse-distance model applies at this distance. */
  distanceGainDb: number;
  /** Focus/detail gain we schedule on top of the panner (dB). */
  focusGainDb: number;
  cutoffHz: number;
  kind: string;
  playing: boolean;
}

/**
 * Per-frame bridge from the shared experience state to the audio graph.
 *
 * Division of labour (to avoid double attenuation):
 * - Panner3D  → direction (HRTF) + distance volume (inverse model).
 * - Filter    → distance "clarity" (low-pass opens as you approach).
 * - Gain      → creative focus / detail-mode emphasis only.
 */
export class SpatialAudioController {
  private forward = new THREE.Vector3();
  private lastListener = new Float32Array(6).fill(NaN);
  readonly diagnostics: SourceDiagnostics[] = [];
  private sourcePositions = new Map<string, THREE.Vector3>();

  constructor(
    private audio: AudioManager,
    positions: Map<string, THREE.Vector3>,
  ) {
    this.sourcePositions = positions;
  }

  update(camera: THREE.Camera, state: Readonly<ExperienceStateData>): void {
    if (!this.audio.isInitialized) return;
    this.updateListener(camera);
    this.updateSources(camera.position, state);
  }

  private updateListener(camera: THREE.Camera): void {
    const listener = Tone.getListener();
    const p = camera.position;
    camera.getWorldDirection(this.forward);
    const vals = [p.x, p.y, p.z, this.forward.x, this.forward.y, this.forward.z];
    const params = [
      listener.positionX,
      listener.positionY,
      listener.positionZ,
      listener.forwardX,
      listener.forwardY,
      listener.forwardZ,
    ];
    const now = Tone.now();
    const tau = audioConfig.listener.smoothingSec;
    for (let i = 0; i < 6; i++) {
      // Only schedule when something actually changed — keeps the automation timeline small.
      if (Math.abs(vals[i] - this.lastListener[i]) > 1e-4 || Number.isNaN(this.lastListener[i])) {
        params[i].setTargetAtTime(vals[i], now, tau);
        this.lastListener[i] = vals[i];
      }
    }
  }

  private updateSources(listenerPos: THREE.Vector3, state: Readonly<ExperienceStateData>): void {
    const f = audioConfig.filter;
    const focus = audioConfig.focus;
    const s = audioConfig.spatial;
    this.diagnostics.length = 0;

    for (const [id, src] of this.audio.sources) {
      const pos = this.sourcePositions.get(id);
      if (!pos) continue;
      const a = src.exhibit.audio;
      const d = listenerPos.distanceTo(pos);

      // --- Distance → low-pass cutoff (log-frequency interpolation) -------
      const minF = a.minimumFilterFrequency ?? f.minimumFrequency;
      const maxF = a.maximumFilterFrequency ?? f.maximumFrequency;
      const t = THREE.MathUtils.clamp((d - f.clearDistance) / (f.muffledDistance - f.clearDistance), 0, 1);
      const clarity = Math.pow(1 - t, f.curve);
      const cutoff = minF * Math.pow(maxF / minF, clarity);
      src.setCutoff(cutoff, f.smoothingSec);

      // --- Focus / detail emphasis ----------------------------------------
      let db = 0;
      if (state.openExhibitId) {
        db = state.openExhibitId === id ? focus.detailFocusedDb : focus.detailCompetingDb;
      } else if (state.focusedExhibitId && state.focusedExhibitId !== id) {
        db = focus.unfocusedDb;
      }
      src.setFocusGainDb(db, focus.transitionSec);

      // --- Diagnostics (mirrors the Web Audio inverse-distance formula) ---
      const ref = a.referenceDistance ?? s.referenceDistance;
      const roll = a.rolloffFactor ?? s.rolloffFactor;
      const distGain = ref / (ref + roll * (Math.max(d, ref) - ref));
      this.diagnostics.push({
        id,
        distance: d,
        distanceGainDb: Tone.gainToDb(distGain),
        focusGainDb: src.targetGainDb + Tone.gainToDb(a.defaultGain),
        cutoffHz: Number(src.filter.frequency.value),
        kind: src.sourceKind,
        playing: src.isPlaying,
      });
    }
  }
}
