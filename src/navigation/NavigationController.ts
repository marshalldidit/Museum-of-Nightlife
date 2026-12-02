import * as THREE from 'three';
import { museumConfig, type OrientationName } from '../config/museumConfig';
import type { ExperienceState } from '../core/ExperienceState';
import type { NavigationNode } from '../data/types';
import type { CameraController } from './CameraController';

export type NavCommand = 'forward' | 'back' | 'turnLeft' | 'turnRight';

const ORDER: OrientationName[] = ['left', 'forward', 'right'];
const yawOf = (o: OrientationName) => THREE.MathUtils.degToRad(museumConfig.orientations[o]);

/**
 * Node-based navigation (PRD §3.6).
 * - Up/Down walk between predefined nodes along the hallway axis.
 * - Left/Right step between three orientation states.
 * - Walking while facing a wall first turns back to forward, then walks.
 * - Input arriving mid-transition is buffered (one command deep).
 */
export class NavigationController {
  private nodes = new Map<string, NavigationNode>();
  private nodeId: string;
  private orientation: OrientationName = 'forward';
  private busy = false;
  private pending: NavCommand | null = null;

  constructor(
    nodes: NavigationNode[],
    private camera: CameraController,
    private state: ExperienceState,
    private onBoundary?: (which: 'start' | 'end') => void,
  ) {
    nodes.forEach((n) => this.nodes.set(n.id, n));
    this.nodeId = nodes[0].id;
  }

  get currentNode(): NavigationNode {
    return this.nodes.get(this.nodeId)!;
  }

  static yawFor(o: OrientationName): number {
    return yawOf(o);
  }

  command(cmd: NavCommand): void {
    if (this.busy) {
      this.pending = cmd;
      return;
    }
    switch (cmd) {
      case 'turnLeft':
        return this.turn(-1);
      case 'turnRight':
        return this.turn(1);
      case 'forward':
        return this.walk(this.currentNode.nextNodeId, 'end');
      case 'back':
        return this.walk(this.currentNode.previousNodeId, 'start');
    }
  }

  /** Exhibit on the wall the visitor is facing at the current node, if any. */
  exhibitInView(orientation: OrientationName = this.orientation): string | null {
    const n = this.currentNode;
    if (orientation === 'left') return n.leftExhibitId;
    if (orientation === 'right') return n.rightExhibitId;
    return null;
  }

  /** Nearby exhibit on either side of the current node (for hints). */
  exhibitsAtNode(): { left: string | null; right: string | null } {
    return { left: this.currentNode.leftExhibitId, right: this.currentNode.rightExhibitId };
  }

  private turn(delta: -1 | 1): void {
    const idx = ORDER.indexOf(this.orientation) + delta;
    if (idx < 0 || idx >= ORDER.length) return; // already fully turned
    this.setOrientation(ORDER[idx], () => this.done());
  }

  private walk(targetId: string | null, boundary: 'start' | 'end'): void {
    if (!targetId) {
      // At the boundary: face forward (if needed), then a small bump.
      this.setOrientation('forward', () => {
        this.camera.nudge(boundary === 'end' ? -1 : 1);
        this.onBoundary?.(boundary);
        this.done();
      });
      return;
    }
    const target = this.nodes.get(targetId)!;
    this.setOrientation('forward', () => {
      this.busy = true;
      this.state.set({ targetNodeId: target.id, isMoving: true });
      this.camera.moveTo(target.z, () => {
        this.nodeId = target.id;
        this.state.set({ currentNodeId: target.id, isMoving: false });
        this.done();
      });
    });
  }

  private setOrientation(o: OrientationName, onComplete: () => void): void {
    this.busy = true;
    const changed = o !== this.orientation;
    this.orientation = o;
    this.state.set({ targetOrientation: o, isRotating: changed, focusedExhibitId: this.exhibitInView(o) });
    this.camera.rotateTo(yawOf(o), () => {
      this.state.set({ orientation: o, isRotating: false });
      onComplete();
    });
  }

  private done(): void {
    this.busy = false;
    this.state.set({ focusedExhibitId: this.exhibitInView() });
    const next = this.pending;
    this.pending = null;
    if (next) this.command(next);
  }
}
