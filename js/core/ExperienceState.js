/**
 * Single shared source of truth that both Three.js (visuals) and
 * Tone.js (audio) read from. Camera values are the *interpolated*
 * values for the current frame, not just navigation targets.
 */

export class ExperienceState {
  data;
  listeners = new Set();

  constructor(initial) {
    this.data = initial;
  }

  get() {
    return this.data;
  }

  /**
   * Shallow-merge a patch and notify subscribers of discrete changes.
   * High-frequency fields (camera position/yaw) are written with
   * `setFrame` to avoid notifying UI every frame.
   */
  set(patch) {
    const changed = new Set();
    for (const key of Object.keys(patch)) {
      if (this.data[key] !== patch[key]) changed.add(key);
    }
    if (changed.size === 0) return;
    this.data = { ...this.data, ...patch };
    for (const l of this.listeners) l(this.data, changed);
  }

  /** Per-frame camera write. Does not notify listeners. */
  setFrame(position, yaw) {
    const p = this.data.cameraPosition;
    p.x = position.x;
    p.y = position.y;
    p.z = position.z;
    this.data.cameraYaw = yaw;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
