/**
 * Central audio tuning. These are starting values from PRD §3.8 —
 * expect to adjust them during evaluation. Per-exhibit overrides live
 * in each exhibit's `audio` block (src/data/exhibits.ts).
 */
export const audioConfig = {
  master: {
    /** Default master volume on the 0–1 slider. */
    defaultVolume: 0.8,
    /**
     * Fixed headroom (dB) applied before the limiter so two overlapping
     * sources don't clip. The slider scales on top of this.
     */
    headroomDb: -6,
    /** Limiter threshold (dB). */
    limiterThresholdDb: -1,
    /** Mute / unmute ramp (seconds). */
    muteRampSec: 0.25,
  },

  spatial: {
    panningModel: 'HRTF',
    distanceModel: 'inverse',
    /**
     * Defaults; each exhibit may override. With inverse distance:
     * gain = ref / (ref + rolloff * (max(d, ref) - ref))
     * Standing in front (≈3 m) ≈ -2 dB, next exhibit (≈8.5 m) ≈ -15 dB,
     * two exhibits away (≈16 m) ≈ -21 dB. Steeper than with two exhibits so
     * six overlapping clubs don't turn into a wash.
     */
    referenceDistance: 2.6,
    maximumDistance: 80,
    rolloffFactor: 2,
  },

  filter: {
    /** Muffled "outside the club" cutoff. PRD: 300–600 Hz. */
    minimumFrequency: 450,
    /** Clear, nearby cutoff. PRD: 12–18 kHz. */
    maximumFrequency: 16000,
    /** Distance (m) at or below which the filter is fully open. */
    clearDistance: 3.4,
    /** Distance (m) at or beyond which the filter is fully closed. */
    muffledDistance: 14,
    /**
     * Curve shaping the distance → cutoff mapping (1 = linear in log-frequency).
     * > 1 keeps music muffled longer, then opens up close to the exhibit.
     */
    curve: 1.6,
    Q: 0.7,
    /** Smoothing time constant for per-frame cutoff updates (s). */
    smoothingSec: 0.08,
  },

  focus: {
    /** Attenuation of non-focused exhibits while another is focused. PRD: ≈ -12 dB. */
    unfocusedDb: -12,
    /** Attenuation of competing exhibits while a detail view is open. */
    detailCompetingDb: -22,
    /** Small boost for the exhibit whose detail view is open. */
    detailFocusedDb: 1.5,
    /** Gain transition duration (s). PRD: 400–800 ms. */
    transitionSec: 0.6,
  },

  listener: {
    /** Smoothing for listener position/orientation updates (s). */
    smoothingSec: 0.03,
  },
};
