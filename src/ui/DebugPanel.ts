import * as THREE from 'three';
import type { SourceDiagnostics } from '../audio/SpatialAudioController';
import type { ExperienceStateData } from '../core/ExperienceState';

/**
 * Developer diagnostics (PRD Step 6). Hidden by default.
 * Toggle with the backtick key (`) or open with ?debug in the URL.
 */
export class DebugPanel {
  private el: HTMLElement;
  private body: HTMLElement;
  private visible = false;
  private frames = 0;
  private fpsWindowStart = performance.now();
  private fps = 0;
  private lastPaint = 0;

  constructor(root: HTMLElement) {
    this.el = document.createElement('aside');
    this.el.className = 'debug';
    this.el.setAttribute('aria-label', 'Debug diagnostics');
    this.el.hidden = true;
    this.el.innerHTML = `<header>diagnostics <span>\` to hide</span></header><pre></pre>`;
    this.body = this.el.querySelector('pre')!;
    root.appendChild(this.el);
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.el.hidden = !v;
  }

  /** Call every frame; repaints the text ~8×/s to stay cheap. */
  update(
    now: number,
    state: Readonly<ExperienceStateData>,
    audioContextState: string,
    sources: readonly SourceDiagnostics[],
  ): void {
    this.frames++;
    if (now - this.fpsWindowStart >= 500) {
      this.fps = (this.frames * 1000) / (now - this.fpsWindowStart);
      this.frames = 0;
      this.fpsWindowStart = now;
    }
    if (!this.visible || now - this.lastPaint < 120) return;
    this.lastPaint = now;

    const p = state.cameraPosition;
    const f = (n: number, d = 2) => n.toFixed(d).padStart(7);
    const lines = [
      `fps          ${this.fps.toFixed(0)}`,
      `audio ctx    ${audioContextState}`,
      `mode         ${state.mode}`,
      `camera pos   x${f(p.x)} y${f(p.y)} z${f(p.z)}`,
      `yaw          ${f(THREE.MathUtils.radToDeg(state.cameraYaw), 1)}°  (${state.orientation} → ${state.targetOrientation})`,
      `node         ${state.currentNodeId}${state.isMoving ? ` → ${state.targetNodeId}` : ''}`,
      `focused      ${state.focusedExhibitId ?? '—'}`,
      `open         ${state.openExhibitId ?? '—'}`,
      `master       ${(state.masterVolume * 100).toFixed(0)}%${state.muted ? ' (muted)' : ''}`,
      '',
      'source        dist   distGain  focusGain   lowpass  src',
      ...sources.map(
        (s) =>
          `${s.id.padEnd(11)} ${s.distance.toFixed(1).padStart(5)}m ${s.distanceGainDb.toFixed(1).padStart(6)}dB ${s.focusGainDb
            .toFixed(1)
            .padStart(7)}dB ${Math.round(s.cutoffHz).toString().padStart(6)}Hz  ${s.kind}${s.playing ? '' : ' (stopped)'}`,
      ),
    ];
    this.body.textContent = lines.join('\n');
  }
}
