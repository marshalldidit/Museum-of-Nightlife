import * as THREE from 'three';
import { museumConfig } from '../config/museumConfig.js';

const ORDER = ['left', 'forward', 'right'];
const yawOf = (o) => THREE.MathUtils.degToRad(museumConfig.orientations[o]);

/**
 * Node-based navigation (PRD §3.6).
 * - Up/Down walk between predefined nodes along the hallway axis.
 * - Left/Right step between three orientation states.
 * - Walking while facing a wall first turns back to forward, then walks.
 * - Input arriving mid-transition is buffered (one command deep).
 */
export class NavigationController {
  nodes = new Map();
  nodeId;
  orientation = 'forward';
  busy = false;
  pending = null;

  camera;
  state;
  onBoundary;

  constructor(nodes, camera, state, onBoundary) {
    this.camera = camera;
    this.state = state;
    this.onBoundary = onBoundary;
    nodes.forEach((n) => this.nodes.set(n.id, n));
    this.nodeId = nodes[0].id;
  }

  get currentNode() {
    return this.nodes.get(this.nodeId);
  }

  static yawFor(o) {
    return yawOf(o);
  }

  command(cmd) {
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
  exhibitInView(orientation = this.orientation) {
    const n = this.currentNode;
    if (orientation === 'left') return n.leftExhibitId;
    if (orientation === 'right') return n.rightExhibitId;
    return null;
  }

  /** Nearby exhibit on either side of the current node (for hints). */
  exhibitsAtNode() {
    return { left: this.currentNode.leftExhibitId, right: this.currentNode.rightExhibitId };
  }

  turn(delta) {
    const idx = ORDER.indexOf(this.orientation) + delta;
    if (idx < 0 || idx >= ORDER.length) return; // already fully turned
    this.setOrientation(ORDER[idx], () => this.done());
  }

  walk(targetId, boundary) {
    if (!targetId) {
      // At the boundary: face forward (if needed), then a small bump.
      this.setOrientation('forward', () => {
        this.camera.nudge(boundary === 'end' ? -1 : 1);
        this.onBoundary?.(boundary);
        this.done();
      });
      return;
    }
    const target = this.nodes.get(targetId);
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

  setOrientation(o, onComplete) {
    this.busy = true;
    const changed = o !== this.orientation;
    this.orientation = o;
    this.state.set({ targetOrientation: o, isRotating: changed, focusedExhibitId: this.exhibitInView(o) });
    this.camera.rotateTo(yawOf(o), () => {
      this.state.set({ orientation: o, isRotating: false });
      onComplete();
    });
  }

  done() {
    this.busy = false;
    this.state.set({ focusedExhibitId: this.exhibitInView() });
    const next = this.pending;
    this.pending = null;
    if (next) this.command(next);
  }
}
