import * as THREE from 'three';
import Tone from 'tone';
import { audioConfig } from '../config/audioConfig.js';

/**
 * Per-frame bridge from the shared experience state to the audio graph.
 *
 * Division of labour (to avoid double attenuation):
 * - Panner3D  → direction (HRTF) + distance volume (inverse model).
 * - Filter    → distance "clarity" (low-pass opens as you approach).
 * - Gain      → creative focus / detail-mode emphasis only.
 */
export class SpatialAudioController {
  forward = new THREE.Vector3();
  lastListener = new Float32Array(6).fill(NaN);
  diagnostics = [];
  sourcePositions = new Map();

  audio;

  constructor(audio, positions) {
    this.audio = audio;
    this.sourcePositions = positions;
  }

  update(camera, state) {
    if (!this.audio.isInitialized) return;
    this.updateListener(camera);
    this.updateSources(camera.position, state);
  }

  updateListener(camera) {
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

  updateSources(listenerPos, state) {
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
