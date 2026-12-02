import type { OrientationName } from '../config/museumConfig';

export type InteractionMode = 'entrance' | 'exploration' | 'observation' | 'immersion';
export type AudioStatus = 'idle' | 'preparing' | 'ready' | 'running' | 'suspended' | 'error';

/**
 * Single shared source of truth that both Three.js (visuals) and
 * Tone.js (audio) read from. Camera values are the *interpolated*
 * values for the current frame, not just navigation targets.
 */
export interface ExperienceStateData {
  currentNodeId: string;
  targetNodeId: string;
  /** Interpolated camera position this frame. */
  cameraPosition: { x: number; y: number; z: number };
  /** Interpolated camera yaw (radians). */
  cameraYaw: number;
  orientation: OrientationName;
  targetOrientation: OrientationName;
  isMoving: boolean;
  isRotating: boolean;
  /** Exhibit the visitor is facing (or turning toward). */
  focusedExhibitId: string | null;
  /** Exhibit whose detail overlay is open. */
  openExhibitId: string | null;
  mode: InteractionMode;
  audioStatus: AudioStatus;
  masterVolume: number;
  muted: boolean;
  reducedMotion: boolean;
  debugVisible: boolean;
}

type Listener = (state: Readonly<ExperienceStateData>, changed: ReadonlySet<keyof ExperienceStateData>) => void;

export class ExperienceState {
  private data: ExperienceStateData;
  private listeners = new Set<Listener>();

  constructor(initial: ExperienceStateData) {
    this.data = initial;
  }

  get(): Readonly<ExperienceStateData> {
    return this.data;
  }

  /**
   * Shallow-merge a patch and notify subscribers of discrete changes.
   * High-frequency fields (camera position/yaw) are written with
   * `setFrame` to avoid notifying UI every frame.
   */
  set(patch: Partial<ExperienceStateData>): void {
    const changed = new Set<keyof ExperienceStateData>();
    for (const key of Object.keys(patch) as (keyof ExperienceStateData)[]) {
      if (this.data[key] !== patch[key]) changed.add(key);
    }
    if (changed.size === 0) return;
    this.data = { ...this.data, ...patch };
    for (const l of this.listeners) l(this.data, changed);
  }

  /** Per-frame camera write. Does not notify listeners. */
  setFrame(position: { x: number; y: number; z: number }, yaw: number): void {
    const p = this.data.cameraPosition;
    p.x = position.x;
    p.y = position.y;
    p.z = position.z;
    this.data.cameraYaw = yaw;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
