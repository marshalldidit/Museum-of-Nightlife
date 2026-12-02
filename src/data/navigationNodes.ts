import type { NavigationNode } from './types';

/**
 * Predefined stopping points along the hallway centre line.
 * Exhibits are attached to the node directly opposite them.
 */
export const navigationNodes: NavigationNode[] = [
  { id: 'n0', z: 0, previousNodeId: null, nextNodeId: 'n1', leftExhibitId: null, rightExhibitId: null },
  { id: 'n1', z: -4, previousNodeId: 'n0', nextNodeId: 'n2', leftExhibitId: null, rightExhibitId: null },
  { id: 'n2', z: -8, previousNodeId: 'n1', nextNodeId: 'n3', leftExhibitId: 'studio-54', rightExhibitId: null },
  { id: 'n3', z: -14, previousNodeId: 'n2', nextNodeId: 'n4', leftExhibitId: null, rightExhibitId: null },
  { id: 'n4', z: -20, previousNodeId: 'n3', nextNodeId: 'n5', leftExhibitId: null, rightExhibitId: 'limelight' },
  { id: 'n5', z: -26, previousNodeId: 'n4', nextNodeId: null, leftExhibitId: null, rightExhibitId: null },
];
