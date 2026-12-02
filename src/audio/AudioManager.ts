import * as Tone from 'tone';
import { audioConfig } from '../config/audioConfig';
import type { Exhibit } from '../data/types';
import { ExhibitAudio } from './ExhibitAudio';

/**
 * Owns the single Tone.js audio graph:
 *   [exhibit chains] → master Gain (headroom × volume × mute) → Limiter → Destination
 * plus the shared Listener. This is the only audio engine in the app.
 */
export class AudioManager {
  readonly sources = new Map<string, ExhibitAudio>();
  private master!: Tone.Gain;
  private limiter!: Tone.Limiter;
  private volume: number = audioConfig.master.defaultVolume;
  private muted = false;
  private initialized = false;
  private buffers = new Map<string, Promise<Tone.ToneAudioBuffer | null>>();

  /**
   * Fetch and decode audio while the visitor reads the entrance screen.
   * Decoding works on a suspended context, so no user gesture is needed.
   * A missing or undecodable file resolves to null (that exhibit stays silent).
   */
  prepare(exhibits: Exhibit[]): Promise<void> {
    for (const ex of exhibits) {
      const url = ex.audio.audioUrl;
      if (this.buffers.has(url)) continue;
      const buf = new Tone.ToneAudioBuffer();
      this.buffers.set(
        url,
        buf.load(url).catch((err) => {
          console.warn(`[audio] Could not load ${url}; "${ex.venueName}" will be silent.`, err);
          return null;
        }),
      );
    }
    return Promise.all(this.buffers.values()).then(() => undefined);
  }

  /** Must be called from a user gesture (the Enter Museum click). */
  async init(exhibits: { exhibit: Exhibit; position: { x: number; y: number; z: number } }[]): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    await Tone.start();

    this.limiter = new Tone.Limiter(audioConfig.master.limiterThresholdDb).toDestination();
    this.master = new Tone.Gain(0).connect(this.limiter);

    for (const { exhibit, position } of exhibits) {
      const src = new ExhibitAudio(exhibit, position, this.master);
      this.sources.set(exhibit.id, src);
    }

    await this.prepare(exhibits.map((e) => e.exhibit));
    for (const src of this.sources.values()) {
      src.setBuffer((await this.buffers.get(src.exhibit.audio.audioUrl)) ?? null);
    }

    // Start all loops together, slightly in the future, so they never restart.
    const t = Tone.now() + 0.1;
    this.sources.forEach((s) => s.start(t));

    // Fade the whole museum in rather than popping on.
    this.applyMaster(1.5);

    document.addEventListener('visibilitychange', this.onVisibility);
  }

  get context(): Tone.BaseContext {
    return Tone.getContext();
  }

  get contextState(): string {
    return this.initialized ? Tone.getContext().state : 'not started';
  }

  get isInitialized(): boolean {
    return this.initialized;
  }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    this.applyMaster(0.08);
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.applyMaster(audioConfig.master.muteRampSec);
  }

  /** Effective linear master gain (headroom × perceptual volume curve × mute). */
  private masterTarget(): number {
    if (this.muted) return 0;
    return Tone.dbToGain(audioConfig.master.headroomDb) * this.volume * this.volume;
  }

  private applyMaster(rampSec: number): void {
    if (!this.master) return;
    const now = Tone.now();
    this.master.gain.cancelAndHoldAtTime(now);
    this.master.gain.linearRampToValueAtTime(this.masterTarget(), now + rampSec);
  }

  /** Suspend the context while the tab is hidden; loops resume where they left off. */
  private onVisibility = (): void => {
    const raw = Tone.getContext().rawContext as AudioContext;
    if (document.hidden) {
      raw.suspend?.().catch(() => {});
    } else {
      raw.resume?.().catch(() => {});
    }
  };

  dispose(): void {
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.sources.forEach((s) => s.dispose());
    this.master?.dispose();
    this.limiter?.dispose();
  }
}
