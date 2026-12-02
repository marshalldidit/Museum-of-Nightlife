import type { Exhibit } from './types';

/** Resolve a file in /public against the deploy base (works locally and on GitHub Pages). */
const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

/**
 * Phase 0 exhibits.
 *
 * Everything here is PLACEHOLDER material for a technical prototype.
 * Copy describes curatorial direction only; no historical claims are made
 * and none should be added until they are researched and verified (PRD §12.2).
 */
export const exhibits: Exhibit[] = [
  {
    id: 'studio-54',
    slug: 'studio-54',
    label: 'Exhibit A',
    venueName: 'Studio 54',
    era: 'Late 1970s',
    genres: ['Disco', 'Funk'],
    description:
      'Curatorial direction: glamour, metallic accents and warm light. ' +
      'This exhibit will explore the disco and funk era. ' +
      'Venue history, dates and context are still to be researched and verified.',
    wallSide: 'left',
    navigationNodeId: 'n2',
    hallwayZ: -8,
    artifact: {
      id: 'studio-54-flyer',
      title: 'Party flyer (placeholder)',
      imageUrl: asset('assets/images/studio54-placeholder.svg'),
      altText:
        'Placeholder flyer: gold sunburst rays and concentric rings on black, ' +
        'with the words "Studio 54 — late 1970s — disco and funk" and a banner ' +
        'reading "Placeholder, not an authentic artifact".',
      rightsStatus: 'original-placeholder',
      credit: 'Original placeholder artwork created for this prototype.',
      isPlaceholder: true,
    },
    audio: {
      id: 'studio-54-loop',
      title: 'Disco-inspired placeholder loop',
      audioUrl: asset('assets/audio/studio54-placeholder.wav'),
      genre: 'Disco / funk (inspired)',
      loop: true,
      defaultGain: 0.75,
      rightsStatus: 'original-placeholder',
      credit: 'Original loop rendered by scripts/generate-placeholder-audio.mjs for this prototype.',
      isPlaceholder: true,
    },
    lightingConfiguration: {
      spotColor: '#ffd59a',
      spotIntensity: 60,
      washColor: '#ffb347',
      washIntensity: 6,
      frameStyle: 'gilded',
    },
  },
  {
    id: 'limelight',
    slug: 'limelight',
    label: 'Exhibit B',
    venueName: 'Limelight',
    era: '1990s',
    genres: ['Techno', 'House'],
    description:
      'Curatorial direction: industrial, gothic and underground. ' +
      'This exhibit will explore the techno and house era. ' +
      'Venue history, dates and context are still to be researched and verified.',
    wallSide: 'right',
    navigationNodeId: 'n4',
    hallwayZ: -20,
    artifact: {
      id: 'limelight-flyer',
      title: 'Party flyer (placeholder)',
      imageUrl: asset('assets/images/limelight-placeholder.svg'),
      altText:
        'Placeholder flyer: a pointed gothic arch window with red, violet and green ' +
        'panes on black, with the words "Limelight — 1990s — techno and house" and a ' +
        'banner reading "Placeholder, not an authentic artifact".',
      rightsStatus: 'original-placeholder',
      credit: 'Original placeholder artwork created for this prototype.',
      isPlaceholder: true,
    },
    audio: {
      id: 'limelight-loop',
      title: 'Techno-inspired placeholder loop',
      audioUrl: asset('assets/audio/limelight-placeholder.wav'),
      genre: 'Techno / house (inspired)',
      loop: true,
      defaultGain: 0.7,
      rightsStatus: 'original-placeholder',
      credit: 'Original loop rendered by scripts/generate-placeholder-audio.mjs for this prototype.',
      isPlaceholder: true,
    },
    lightingConfiguration: {
      spotColor: '#c9b8ff',
      spotIntensity: 55,
      washColor: '#b0122a',
      washIntensity: 7,
      frameStyle: 'iron',
    },
  },
];

export const exhibitsById = new Map(exhibits.map((e) => [e.id, e]));
