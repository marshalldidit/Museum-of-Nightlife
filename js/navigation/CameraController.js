import * as THREE from 'three';
import { museumConfig } from '../config/museumConfig.js';

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

/**
 * Animates the first-person camera. Position only moves along the hallway's
 * z axis; yaw is animated independently. Exposes the interpolated values
 * every frame so audio can follow the camera mid-transition.
 */
export class CameraController {
  camera;
  z;
  yaw;
  bobPhase = 0;
  moveTween = null;
  yawTween = null;
  nudgeTween = null;
  reducedMotion;

  constructor(camera, startZ, startYaw, reducedMotion) {
    this.camera = camera;
    this.z = startZ;
    this.yaw = startYaw;
    this.reducedMotion = reducedMotion;
    this.apply(0);
  }

  get isMoving() {
    return this.moveTween !== null || this.nudgeTween !== null;
  }
  get isRotating() {
    return this.yawTween !== null;
  }
  get currentYaw() {
    return this.yaw;
  }

  moveTo(z, onComplete) {
    const distance = Math.abs(z - this.z);
    const m = museumConfig.motion;
    // Longer gaps take a little longer, but stay within a comfortable range.
    const duration = m.moveDurationMs * THREE.MathUtils.clamp(0.75 + distance / 20, 0.85, 1.15);
    this.moveTween = { from: this.z, to: z, start: performance.now(), duration, ease: easeInOutCubic, onComplete };
  }

  rotateTo(yawRad, onComplete) {
    if (Math.abs(yawRad - this.yaw) < 1e-4) {
      onComplete?.();
      return;
    }
    this.yawTween = {
      from: this.yaw,
      to: yawRad,
      start: performance.now(),
      duration: museumConfig.motion.rotateDurationMs,
      ease: easeInOutSine,
      onComplete,
    };
  }

  /** Small forward/back bump signalling the hallway boundary. dir: -1 forward, +1 back (z axis). */
  nudge(dir) {
    if (this.nudgeTween) return;
    this.nudgeTween = { start: performance.now(), duration: museumConfig.motion.boundaryNudgeMs, dir };
  }

  update(now) {
    let bob = 0;
    let nudgeOffset = 0;

    if (this.moveTween) {
      const t = this.progress(this.moveTween, now);
      const prevZ = this.z;
      this.z = THREE.MathUtils.lerp(this.moveTween.from, this.moveTween.to, this.moveTween.ease(t));
      this.bobPhase += Math.abs(this.z - prevZ) * museumConfig.motion.stepsPerMetre * Math.PI;
      // Fade bob in and out so it never pops.
      bob = Math.sin(Math.PI * t) * Math.abs(Math.sin(this.bobPhase));
      if (t >= 1) this.finish('moveTween');
    }

    if (this.yawTween) {
      const t = this.progress(this.yawTween, now);
      this.yaw = THREE.MathUtils.lerp(this.yawTween.from, this.yawTween.to, this.yawTween.ease(t));
      if (t >= 1) this.finish('yawTween');
    }

    if (this.nudgeTween) {
      const t = Math.min(1, (now - this.nudgeTween.start) / this.nudgeTween.duration);
      nudgeOffset = Math.sin(Math.PI * t) * museumConfig.motion.boundaryNudge * this.nudgeTween.dir;
      if (t >= 1) this.nudgeTween = null;
    }

    this.apply(bob, nudgeOffset);
  }

  progress(tw, now) {
    return tw.duration <= 0 ? 1 : Math.min(1, (now - tw.start) / tw.duration);
  }

  finish(key) {
    const tw = this[key];
    if (key === 'moveTween') this.z = tw.to;
    else this.yaw = tw.to;
    this[key] = null;
    tw.onComplete?.();
  }

  apply(bob, nudgeOffset = 0) {
    const amp = this.reducedMotion ? 0 : museumConfig.motion.bobAmplitude;
    this.camera.position.set(0, museumConfig.camera.eyeHeight - bob * amp, this.z + nudgeOffset);
    this.camera.rotation.set(0, this.yaw, 0);
    this.camera.updateMatrixWorld();
  }
}
