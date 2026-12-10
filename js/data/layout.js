import { museumConfig } from '../config/museumConfig.js';

/**
 * Places the exhibits along the hallway and builds the navigation stops.
 *
 * - Exhibits alternate walls (left, right, left, …) in list order.
 * - Each exhibit gets a stop directly opposite it, plus a start and an end stop.
 * - Each exhibit gets a letter label: Exhibit A, B, C…
 *
 * Returns { exhibits, navigationNodes, hallwayEndZ }. The exhibit objects are
 * copied, so js/data/exhibits.js stays a plain list you can edit by hand.
 */
export function buildLayout(sourceExhibits) {
  const L = museumConfig.layout;
  const otherSide = { left: 'right', right: 'left' };

  const exhibits = sourceExhibits.map((ex, i) => ({
    ...ex,
    label: `Exhibit ${String.fromCharCode(65 + i)}`,
    wallSide: ex.wallSide ?? (i % 2 === 0 ? L.firstSide : otherSide[L.firstSide]),
    hallwayZ: L.firstExhibitZ - i * L.exhibitSpacing,
  }));

  const stops = [
    { z: L.startNodeZ, exhibit: null },
    ...exhibits.map((ex) => ({ z: ex.hallwayZ, exhibit: ex })),
    { z: (exhibits.at(-1)?.hallwayZ ?? L.startNodeZ) - L.endNodeOffset, exhibit: null },
  ];

  const navigationNodes = stops.map((stop, i) => ({
    id: `n${i}`,
    z: stop.z,
    previousNodeId: i > 0 ? `n${i - 1}` : null,
    nextNodeId: i < stops.length - 1 ? `n${i + 1}` : null,
    leftExhibitId: stop.exhibit?.wallSide === 'left' ? stop.exhibit.id : null,
    rightExhibitId: stop.exhibit?.wallSide === 'right' ? stop.exhibit.id : null,
  }));

  exhibits.forEach((ex, i) => (ex.navigationNodeId = navigationNodes[i + 1].id));

  const hallwayEndZ = stops.at(-1).z - museumConfig.hallway.endPadding;
  return { exhibits, navigationNodes, hallwayEndZ };
}
