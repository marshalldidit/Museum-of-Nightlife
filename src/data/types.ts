/**
 * Data model (PRD §10). Only Phase 0 fields are required; the rest are
 * optional placeholders so later phases can fill them in without
 * touching navigation or audio logic.
 */

export type Vec3 = { x: number; y: number; z: number };
export type WallSide = 'left' | 'right';
export type RightsStatus =
  | 'original-placeholder'
  | 'public-domain'
  | 'licensed'
  | 'permission-granted'
  | 'unknown';

export interface Artifact {
  id: string;
  title: string;
  /** Path under /public. Missing files fall back to a generated card. */
  imageUrl: string;
  altText: string;
  year?: string;
  description?: string;
  creator?: string;
  source?: string;
  rightsStatus: RightsStatus;
  credit: string;
  isPlaceholder: boolean;
}

export interface ExhibitAudio {
  id: string;
  title: string;
  /** Path under /public, e.g. "/assets/audio/studio54.mp3". Missing files leave the exhibit silent. */
  audioUrl: string;
  artist?: string;
  genre?: string;
  loop: boolean;
  /** Linear gain applied to this source before spatialization (0–1). */
  defaultGain: number;
  referenceDistance?: number;
  maximumDistance?: number;
  rolloffFactor?: number;
  minimumFilterFrequency?: number;
  maximumFilterFrequency?: number;
  rightsStatus: RightsStatus;
  credit: string;
  isPlaceholder: boolean;
}

export interface LightingConfiguration {
  /** Spotlight colour (CSS hex). */
  spotColor: string;
  spotIntensity: number;
  /** Soft wash on the wall around the artifact. */
  washColor: string;
  washIntensity: number;
  /** Frame material preset. */
  frameStyle: 'gilded' | 'iron';
}

export interface Exhibit {
  id: string;
  slug: string;
  venueName: string;
  /** Placeholder curatorial copy — not verified history. */
  description: string;
  era: string;
  genres: string[];
  wallSide: WallSide;
  navigationNodeId: string;
  /** z coordinate along the hallway; x/y/rotation derive from wallSide. */
  hallwayZ: number;
  artifact: Artifact;
  audio: ExhibitAudio;
  lightingConfiguration: LightingConfiguration;
  /** Short wall-label tag, e.g. "Exhibit A". */
  label: string;

  // Future fields (PRD §10.1) — intentionally unpopulated in Phase 0.
  openingYear?: number;
  closingYear?: number;
  address?: string;
  neighborhood?: string;
  borough?: string;
  photographs?: unknown[];
  historicalSources?: unknown[];
  firsthandAccounts?: unknown[];
}

export interface NavigationNode {
  id: string;
  /** Position along the hallway (z). Visitor stays on the centre line. */
  z: number;
  previousNodeId: string | null;
  nextNodeId: string | null;
  leftExhibitId: string | null;
  rightExhibitId: string | null;
}
