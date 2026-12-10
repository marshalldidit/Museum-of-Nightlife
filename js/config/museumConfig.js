/**
 * Spatial + motion tuning.
 * Units are metres and milliseconds. The hallway runs along the -Z axis:
 * the visitor starts near z = 0 and walks toward negative z.
 */
export const museumConfig = {
  hallway: {
    width: 6,
    height: 4.4,
    /** z of the entrance wall (behind the visitor at start). */
    startZ: 2,
    /** Empty space between the last stop and the far wall (m). The far wall's z is computed from the exhibits. */
    endPadding: 4,
  },

  /** How exhibits are spaced along the hallway (see js/data/layout.js). */
  layout: {
    /** Where the visitor starts. */
    startNodeZ: 0,
    /** z of the first exhibit. */
    firstExhibitZ: -6,
    /** Distance between consecutive exhibits; they alternate left / right walls. */
    exhibitSpacing: 8,
    /** Wall of the first exhibit. */
    firstSide: 'left',
    /** Extra stop after the last exhibit, so you can look back down the hall. */
    endNodeOffset: 6,
  },

  camera: {
    fov: 58,
    eyeHeight: 1.62,
    near: 0.05,
    far: 120,
  },

  motion: {
    /** Walk between adjacent nodes. PRD: 600–900 ms. */
    moveDurationMs: 850,
    /** Turn between orientation states. PRD: 400–600 ms. */
    rotateDurationMs: 520,
    /** Vertical head-bob amplitude while walking (m). 0 disables. */
    bobAmplitude: 0.022,
    /** Footfalls per metre travelled — drives bob frequency. */
    stepsPerMetre: 0.7,
    /** Little "bump" when trying to walk past the hallway boundary (m). */
    boundaryNudge: 0.18,
    boundaryNudgeMs: 320,
    /** Respect the OS-level reduced motion preference for head bob. */
    respectReducedMotion: true,
  },

  /** Orientation states, as yaw in degrees (Three.js: +Y rotation turns left). */
  orientations: {
    left: 90,
    forward: 0,
    right: -90,
  },

  exhibit: {
    /** Distance from the wall surface to the artifact surface (m). */
    wallOffset: 0.06,
    /** Centre height of artifacts (m). */
    centreHeight: 1.75,
    /** Artifact height in metres; width derives from image aspect ratio. */
    artifactHeight: 1.7,
    frameDepth: 0.06,
    frameBorder: 0.07,
  },

  render: {
    maxPixelRatio: 2,
    toneMappingExposure: 1.05,
    fogDensity: 0.028,
  },
};
