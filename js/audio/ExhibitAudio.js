import Tone from 'tone';
import { audioConfig } from '../config/audioConfig.js';

/**
 * Independent signal chain for one exhibit (PRD §9.5):
 *   Player → Low-pass Filter → Gain → Panner3D → (master)
 * Nodes are created once and reused; per-frame updates only automate params.
 */
export class ExhibitAudio {
  exhibit;
  player;
  filter;
  gain;
  panner;
  sourceKind = 'pending';

  /** Last values scheduled — read by the debug panel and used to skip redundant automation. */
  targetGainDb = 0;
  targetCutoff;
  started = false;

  constructor(exhibit, position, output) {
    this.exhibit = exhibit;
    const a = exhibit.audio;
    const f = audioConfig.filter;
    const s = audioConfig.spatial;

    this.targetCutoff = a.minimumFilterFrequency ?? f.minimumFrequency;

    this.player = new Tone.Player({ loop: a.loop ?? true, fadeIn: 0.05, fadeOut: 0.05 });
    this.filter = new Tone.Filter({ type: 'lowpass', frequency: this.targetCutoff, Q: f.Q, rolloff: -12 });
    this.gain = new Tone.Gain(a.defaultGain);
    this.panner = new Tone.Panner3D({
      positionX: position.x,
      positionY: position.y,
      positionZ: position.z,
      panningModel: s.panningModel,
      distanceModel: s.distanceModel,
      refDistance: a.referenceDistance ?? s.referenceDistance,
      maxDistance: a.maximumDistance ?? s.maximumDistance,
      rolloffFactor: a.rolloffFactor ?? s.rolloffFactor,
    });

    this.player.chain(this.filter, this.gain, this.panner, output);
  }

  /** Attach a decoded buffer, or mark the source silent if loading failed. Never throws. */
  setBuffer(buffer) {
    if (buffer) {
      this.player.buffer = buffer;
      this.sourceKind = 'loaded';
    } else {
      this.sourceKind = 'missing';
    }
  }

  /** Start once. Calling again never restarts playback. */
  start(time) {
    if (this.started || !this.player.loaded) return;
    this.started = true;
    this.player.start(time);
  }

  get isPlaying() {
    return this.player.state === 'started';
  }

  /** Smoothly move toward a focus gain (dB relative to defaultGain). */
  setFocusGainDb(db, transitionSec) {
    if (Math.abs(db - this.targetGainDb) < 0.01) return;
    this.targetGainDb = db;
    const linear = this.exhibit.audio.defaultGain * Tone.dbToGain(db);
    // setTargetAtTime approaches exponentially: ~95% after 3 time constants.
    this.gain.gain.setTargetAtTime(linear, Tone.now(), transitionSec / 3);
  }

  setCutoff(hz, smoothingSec) {
    if (Math.abs(hz - this.targetCutoff) / this.targetCutoff < 0.005) return;
    this.targetCutoff = hz;
    this.filter.frequency.setTargetAtTime(hz, Tone.now(), smoothingSec);
  }

  dispose() {
    this.player.dispose();
    this.filter.dispose();
    this.gain.dispose();
    this.panner.dispose();
  }
}
