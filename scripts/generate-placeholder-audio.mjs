#!/usr/bin/env node
/**
 * Renders the ORIGINAL placeholder loops, one per club, that play until the
 * real songs are added.
 *
 *   npm run generate:audio
 *
 * Pure JavaScript DSP (no dependencies). Writes mono 16-bit, 22 kHz WAV files
 * to assets/audio/placeholders/, named after each exhibit id. 8 bars each and
 * 22 kHz keep the downloads small. WAV (not MP3/AAC) is deliberate: compressed formats
 * add encoder padding that causes an audible gap at the loop point. Mono is
 * deliberate too: each loop is a point source fed into a Web Audio
 * PannerNode (HRTF), which spatialises it.
 *
 * These are simple genre sketches written for this project. They are not
 * period recordings, not derived from any existing track, and not imitations
 * of the songs listed for each club.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'audio', 'placeholders');
const BARS = 8;
const TAIL = 2; // seconds rendered past the loop end and folded back to the start

// Deterministic noise so re-running the script produces identical files.
let seed = 0x5eed;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const NOTE = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};
const n2m = (s) => {
  const [, name, oct] = s.match(/^([A-G][#b]?)(-?\d)$/);
  return 12 * (Number(oct) + 1) + NOTE[name];
};

/* -------------------------------------------------------------------------- */
/* DSP building blocks                                                        */
/* -------------------------------------------------------------------------- */

class Biquad {
  constructor() {
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
  }
  set(type, f, q) {
    const w = (2 * Math.PI * Math.min(f, SR * 0.45)) / SR;
    const c = Math.cos(w);
    const a = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === 'lp') [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
    else if (type === 'hp') [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    else [b0, b1, b2] = [a, 0, -a]; // band-pass
    const a0 = 1 + a;
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - a) / a0;
    return this;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

class Track {
  constructor(seconds) {
    this.dry = new Float32Array(Math.ceil(seconds * SR));
    this.verb = new Float32Array(this.dry.length);
    this.echo = new Float32Array(this.dry.length);
  }
  /** Mix a mono voice into the track with optional reverb / delay sends. */
  add(start, samples, { gain = 1, verb = 0, echo = 0 } = {}) {
    const i0 = Math.round(start * SR);
    for (let i = 0; i < samples.length && i0 + i < this.dry.length; i++) {
      const s = samples[i] * gain;
      this.dry[i0 + i] += s;
      if (verb) this.verb[i0 + i] += s * verb;
      if (echo) this.echo[i0 + i] += s * echo;
    }
  }
}

const env = (i, attack, decay) => {
  const t = i / SR;
  return t < attack ? t / attack : Math.exp(-(t - attack) / decay);
};

function kick({ f0 = 140, f1 = 46, sweep = 0.045, decay = 0.28, len = 0.6, click = 0.3 } = {}) {
  const n = Math.round(len * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t / sweep);
    ph += (2 * Math.PI * f) / SR;
    out[i] = Math.sin(ph) * env(i, 0.001, decay) + (i < 60 ? rand() * click * (1 - i / 60) : 0);
  }
  return out;
}

function noiseHit({ len = 0.1, decay = 0.03, type = 'hp', freq = 8000, q = 0.7, bursts = 0 } = {}) {
  const n = Math.round(len * SR);
  const out = new Float32Array(n);
  const f = new Biquad().set(type, freq, q);
  for (let i = 0; i < n; i++) {
    let e = env(i, 0.0008, decay);
    // Clap-style re-triggers in the first few ms.
    if (bursts) {
      const t = i / SR;
      const k = Math.floor(t / 0.011);
      if (k < bursts) e = Math.exp(-(t - k * 0.011) / 0.004) * 0.9;
    }
    out[i] = f.run(rand()) * e;
  }
  return out;
}

/** Naive oscillators are fine here: everything goes through low-pass filters. */
function osc(type, ph) {
  const p = ph - Math.floor(ph);
  if (type === 'saw') return 2 * p - 1;
  if (type === 'triangle') return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
  if (type === 'square') return p < 0.5 ? 1 : -1;
  return Math.sin(2 * Math.PI * p);
}

function synthNote({
  midi,
  len,
  wave = 'saw',
  detune = [0],
  attack = 0.004,
  decay = 0.2,
  sustain = 0,
  release = 0.06,
  cutoff = 1200,
  cutoffEnv = 0,
  cutoffDecay = 0.12,
  q = 0.9,
}) {
  const total = len + release;
  const n = Math.round(total * SR);
  const out = new Float32Array(n);
  const filt = new Biquad();
  const phases = detune.map(() => (rand() + 1) / 2);
  const freqs = detune.map((c) => mtof(midi) * Math.pow(2, c / 1200));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (i % 32 === 0) filt.set('lp', cutoff + cutoffEnv * Math.exp(-t / cutoffDecay), q);
    let s = 0;
    for (let v = 0; v < freqs.length; v++) {
      phases[v] += freqs[v] / SR;
      s += osc(wave, phases[v]);
    }
    s /= Math.sqrt(freqs.length);
    let a;
    if (t < attack) a = t / attack;
    else if (t < len) a = sustain + (1 - sustain) * Math.exp(-(t - attack) / decay);
    else a = (sustain + (1 - sustain) * Math.exp(-(len - attack) / decay)) * Math.exp(-(t - len) / (release / 3));
    out[i] = filt.run(s) * a;
  }
  return out;
}

/** Small Schroeder reverb (4 combs + 2 all-passes). */
function reverb(input, { size = 0.82, damp = 0.35 } = {}) {
  // Delay lengths are the classic Freeverb values at 44.1 kHz, scaled to SR.
  const scale = SR / 44100;
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(Math.round(d * scale)), i: 0, lp: 0 }));
  const aps = [556, 441].map((d) => ({ buf: new Float32Array(Math.round(d * scale)), i: 0 }));
  const out = new Float32Array(input.length);
  for (let n = 0; n < input.length; n++) {
    const x = input[n] * 0.25;
    let y = 0;
    for (const c of combs) {
      const o = c.buf[c.i];
      c.lp = o * (1 - damp) + c.lp * damp;
      c.buf[c.i] = x + c.lp * size;
      c.i = (c.i + 1) % c.buf.length;
      y += o;
    }
    for (const a of aps) {
      const o = a.buf[a.i];
      const v = y + o * 0.5;
      a.buf[a.i] = v;
      a.i = (a.i + 1) % a.buf.length;
      y = o - v * 0.5;
    }
    out[n] = y;
  }
  return out;
}

function delay(input, seconds, feedback) {
  const d = Math.round(seconds * SR);
  const out = new Float32Array(input.length);
  const tone = new Biquad().set('lp', 2500, 0.7);
  for (let n = 0; n < input.length; n++) {
    const fb = n >= d ? out[n - d] : 0;
    out[n] = tone.run(input[n] + fb * feedback);
  }
  return out;
}

function mixdown(track, loopSec, { verbGain, echoSec = 0.3, echoFb = 0.35, echoGain = 0 }) {
  const wet = reverb(track.verb);
  const ech = echoGain ? delay(track.echo, echoSec, echoFb) : null;
  const full = new Float32Array(track.dry.length);
  for (let i = 0; i < full.length; i++) {
    full[i] = track.dry[i] + wet[i] * verbGain + (ech ? ech[i] * echoGain : 0);
  }
  // Fold the tail back into the start for a seamless loop.
  const L = Math.round(loopSec * SR);
  const out = full.slice(0, L);
  for (let i = L; i < full.length; i++) out[i - L] += full[i];
  // Gentle soft clip, then normalise to -3 dBFS.
  let peak = 0;
  for (let i = 0; i < L; i++) {
    out[i] = Math.tanh(out[i] * 0.9);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const g = 0.707 / (peak || 1);
  for (let i = 0; i < L; i++) out[i] *= g;
  return out;
}

/* -------------------------------------------------------------------------- */
/* Disco / funk sketch — 118 BPM                                              */
/* -------------------------------------------------------------------------- */
function disco() {
  const bpm = 118;
  const beat = 60 / bpm;
  const six = beat / 4;
  const loop = BARS * 4 * beat;
  const tr = new Track(loop + TAIL);
  const at = (bar, b, s = 0) => (bar * 4 + b) * beat + s * six;

  const K = kick({ f0: 120, f1: 50, decay: 0.22, click: 0.2 });
  const openHat = noiseHit({ len: 0.25, decay: 0.07, freq: 7500 });
  const closedHat = noiseHit({ len: 0.05, decay: 0.012, freq: 9000 });
  const clap = noiseHit({ len: 0.3, decay: 0.07, type: 'bp', freq: 1400, q: 1.2, bursts: 3 });

  // Am9 – Dm9 – G13 – Cmaj9, two bars each.
  const prog = [
    { root: 'A1', chord: ['G3', 'B3', 'C4', 'E4'] },
    { root: 'D2', chord: ['F3', 'A3', 'C4', 'E4'] },
    { root: 'G1', chord: ['F3', 'A3', 'B3', 'E4'] },
    { root: 'C2', chord: ['E3', 'G3', 'B3', 'D4'] },
  ];

  for (let bar = 0; bar < BARS; bar++) {
    const { root, chord } = prog[Math.floor(bar / 2) % prog.length];
    const r = n2m(root);
    for (let b = 0; b < 4; b++) {
      tr.add(at(bar, b), K, { gain: 0.95 });
      tr.add(at(bar, b, 2), openHat, { gain: 0.22 });
      tr.add(at(bar, b, 1), closedHat, { gain: 0.12 });
      tr.add(at(bar, b, 3), closedHat, { gain: 0.1 });
      if (b === 1 || b === 3) tr.add(at(bar, b), clap, { gain: 0.38, verb: 0.5 });
      // Octave-bouncing bass.
      const bassOpts = {
        wave: 'square',
        len: six * 0.9,
        decay: 0.09,
        sustain: 0.3,
        cutoff: 220,
        cutoffEnv: 900,
        cutoffDecay: 0.06,
        q: 1.6,
      };
      tr.add(at(bar, b), synthNote({ midi: r, ...bassOpts }), { gain: 0.32 });
      const up = b === 3 && bar % 2 === 1 ? r + 19 : r + 12;
      tr.add(at(bar, b, 2), synthNote({ midi: up, ...bassOpts }), { gain: 0.26 });
    }
    // Sustained strings on each chord change.
    if (bar % 2 === 0) {
      for (const note of chord) {
        tr.add(
          at(bar, 0),
          synthNote({
            midi: n2m(note),
            len: beat * 7.5,
            detune: [-9, 0, 11],
            attack: 0.35,
            decay: 2.5,
            sustain: 0.6,
            release: 1.2,
            cutoff: 2400,
            q: 0.6,
          }),
          { gain: 0.07, verb: 0.6 },
        );
      }
    }
    // Syncopated chord stabs ("rhythm guitar").
    for (const [b, s] of [
      [0, 3],
      [1, 2],
      [2, 3],
      [3, 2],
    ]) {
      for (const note of chord.slice(1)) {
        tr.add(
          at(bar, b, s),
          synthNote({
            midi: n2m(note) + 12,
            len: six * 0.6,
            wave: 'square',
            decay: 0.05,
            cutoff: 1800,
            cutoffEnv: 1500,
            cutoffDecay: 0.03,
          }),
          { gain: 0.05, verb: 0.25 },
        );
      }
    }
  }
  return mixdown(tr, loop, { verbGain: 0.55 });
}

/* -------------------------------------------------------------------------- */
/* Techno sketch — 130 BPM                                                    */
/* -------------------------------------------------------------------------- */
function techno(bpm = 135) {
  const beat = 60 / bpm;
  const six = beat / 4;
  const loop = BARS * 4 * beat;
  const tr = new Track(loop + TAIL);
  const at = (bar, b, s = 0) => (bar * 4 + b) * beat + s * six;

  const K = kick({ f0: 170, f1: 44, sweep: 0.035, decay: 0.32, click: 0.35 });
  const rumble = kick({ f0: 70, f1: 40, sweep: 0.08, decay: 0.35, click: 0 });
  const hat = noiseHit({ len: 0.05, decay: 0.01, freq: 10000, q: 1.5 });
  const openHat = noiseHit({ len: 0.3, decay: 0.08, freq: 8000 });
  const clap = noiseHit({ len: 0.35, decay: 0.09, type: 'bp', freq: 1100, q: 1.1, bursts: 3 });

  // F minor riff; octave jumps vary by section.
  const riff = ['F1', 'F1', 'F2', 'F1', 'Ab1', 'F1', 'C2', 'F1', 'F1', 'Eb2', 'F1', 'F1', 'Ab1', 'F2', 'F1', 'C2'];
  const gate = [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1];
  const stab = ['F3', 'Ab3', 'C4', 'Eb4'];

  for (let bar = 0; bar < BARS; bar++) {
    const section = Math.floor(bar / 4);
    for (let b = 0; b < 4; b++) {
      tr.add(at(bar, b), K, { gain: 1 });
      tr.add(at(bar, b) + 0.11, rumble, { gain: 0.18, verb: 0.9 });
      tr.add(at(bar, b, 2), openHat, { gain: 0.16 });
      for (let s = 0; s < 4; s++) tr.add(at(bar, b, s), hat, { gain: s === 2 ? 0.04 : s % 2 ? 0.1 : 0.07 });
      if ((b === 1 || b === 3) && section >= 1) tr.add(at(bar, b), clap, { gain: 0.22, verb: 0.8 });
    }
    if (bar >= 2) {
      // The filter slowly opens across the loop, then the last section goes up an octave.
      const open = 400 + 1400 * (bar / BARS);
      for (let s = 0; s < 16; s++) {
        if (!gate[s]) continue;
        let m = n2m(riff[s]);
        if (section === 3 && s % 4 === 2) m += 12;
        tr.add(
          at(bar, Math.floor(s / 4), s % 4),
          synthNote({
            midi: m,
            len: six * 0.55,
            decay: 0.08,
            sustain: 0.15,
            cutoff: 130,
            cutoffEnv: open * (s % 4 === 0 ? 1.4 : 1),
            cutoffDecay: 0.07,
            q: 6,
          }),
          { gain: 0.2, echo: 0.35 },
        );
      }
    }
    if ((section === 1 || section === 3) && bar % 2 === 1) {
      for (const note of stab) {
        tr.add(
          at(bar, 2, 2),
          synthNote({
            midi: n2m(note),
            len: six,
            decay: 0.12,
            cutoff: 900,
            cutoffEnv: 1600,
            cutoffDecay: 0.08,
            detune: [-8, 8],
          }),
          { gain: 0.07, verb: 0.6, echo: 0.6 },
        );
      }
    }
  }
  return mixdown(tr, loop, { verbGain: 0.7, echoSec: beat * 0.75, echoFb: 0.4, echoGain: 0.7 });
}

/* -------------------------------------------------------------------------- */
/* Shared helpers for the sketches below                                      */
/* -------------------------------------------------------------------------- */
function grid(bpm) {
  const beat = 60 / bpm;
  const six = beat / 4;
  return { beat, six, loop: BARS * 4 * beat, at: (bar, b, s = 0) => (bar * 4 + b) * beat + s * six };
}
const chordOf = (names) => names.map(n2m);

/* -------------------------------------------------------------------------- */
/* Rave / dance sketch — 124 BPM, off-beat bass, big minor stabs              */
/* -------------------------------------------------------------------------- */
function rave() {
  const { six, loop, at } = grid(124);
  const tr = new Track(loop + TAIL);
  const K = kick({ f0: 150, f1: 48, decay: 0.24, click: 0.25 });
  const openHat = noiseHit({ len: 0.2, decay: 0.05, freq: 8000 });
  const clap = noiseHit({ len: 0.3, decay: 0.08, type: 'bp', freq: 1300, q: 1.1, bursts: 3 });
  // Dm – Bb – C – Am, two bars each.
  const prog = [
    { root: 'D2', chord: ['D4', 'F4', 'A4'] },
    { root: 'Bb1', chord: ['D4', 'F4', 'Bb4'] },
    { root: 'C2', chord: ['E4', 'G4', 'C5'] },
    { root: 'A1', chord: ['E4', 'A4', 'C5'] },
  ];
  const stabRhythm = [
    [0, 0],
    [0, 3],
    [1, 2],
    [2, 2],
    [3, 0],
    [3, 2],
  ];
  for (let bar = 0; bar < BARS; bar++) {
    const { root, chord } = prog[Math.floor(bar / 2) % prog.length];
    for (let b = 0; b < 4; b++) {
      tr.add(at(bar, b), K, { gain: 1 });
      tr.add(at(bar, b, 2), openHat, { gain: 0.2 });
      if (b === 1 || b === 3) tr.add(at(bar, b), clap, { gain: 0.3, verb: 0.5 });
      // Classic off-beat bass on the "and".
      tr.add(
        at(bar, b, 2),
        synthNote({
          midi: n2m(root) + 12,
          len: six * 1.6,
          wave: 'saw',
          decay: 0.12,
          sustain: 0.4,
          cutoff: 300,
          cutoffEnv: 700,
          cutoffDecay: 0.08,
          q: 1.4,
        }),
        { gain: 0.3 },
      );
    }
    for (const [b, s] of stabRhythm) {
      for (const m of chordOf(chord)) {
        tr.add(
          at(bar, b, s),
          synthNote({
            midi: m,
            len: six * 1.5,
            detune: [-12, 0, 12],
            decay: 0.15,
            sustain: 0.2,
            cutoff: 1600,
            cutoffEnv: 2600,
            cutoffDecay: 0.1,
          }),
          { gain: 0.05, verb: 0.45 },
        );
      }
    }
  }
  return mixdown(tr, loop, { verbGain: 0.6 });
}

/* -------------------------------------------------------------------------- */
/* New wave sketch — 128 BPM, drum machine, eighth-note bass, square arps     */
/* -------------------------------------------------------------------------- */
function newWave() {
  const { six, loop, at } = grid(128);
  const tr = new Track(loop + TAIL);
  const K = kick({ f0: 110, f1: 55, decay: 0.18, click: 0.15 });
  const snare = noiseHit({ len: 0.25, decay: 0.07, type: 'bp', freq: 1900, q: 0.8 });
  const hat = noiseHit({ len: 0.05, decay: 0.015, freq: 8500 });
  // C – G – Am – F, two bars each.
  const prog = [
    { root: 'C2', chord: ['C4', 'E4', 'G4', 'C5'] },
    { root: 'G1', chord: ['B3', 'D4', 'G4', 'B4'] },
    { root: 'A1', chord: ['C4', 'E4', 'A4', 'C5'] },
    { root: 'F1', chord: ['C4', 'F4', 'A4', 'C5'] },
  ];
  for (let bar = 0; bar < BARS; bar++) {
    const { root, chord } = prog[Math.floor(bar / 2) % prog.length];
    const notes = chordOf(chord);
    for (let b = 0; b < 4; b++) {
      if (b === 0 || b === 2) tr.add(at(bar, b), K, { gain: 0.9 });
      if (b === 1 || b === 3) tr.add(at(bar, b), snare, { gain: 0.35, verb: 0.6 });
      tr.add(at(bar, b), hat, { gain: 0.08 });
      tr.add(at(bar, b, 2), hat, { gain: 0.12 });
      for (const s of [0, 2]) {
        tr.add(
          at(bar, b, s),
          synthNote({
            midi: n2m(root) + 12,
            len: six * 1.7,
            wave: 'saw',
            decay: 0.1,
            sustain: 0.5,
            cutoff: 500,
            cutoffEnv: 600,
            cutoffDecay: 0.05,
          }),
          { gain: 0.22 },
        );
      }
    }
    // Up-and-down arpeggio over the chord, sixteenth notes.
    const arp = [0, 1, 2, 3, 2, 1, 2, 3];
    for (let s = 0; s < 16; s++) {
      const m = notes[arp[s % arp.length]] + 12;
      tr.add(
        at(bar, Math.floor(s / 4), s % 4),
        synthNote({
          midi: m,
          len: six * 0.7,
          wave: 'square',
          decay: 0.06,
          sustain: 0.1,
          cutoff: 2200,
          cutoffEnv: 1500,
          cutoffDecay: 0.04,
        }),
        { gain: 0.045, echo: 0.4 },
      );
    }
  }
  return mixdown(tr, loop, { verbGain: 0.5, echoSec: (60 / 128) * 0.75, echoFb: 0.3, echoGain: 0.5 });
}

/* -------------------------------------------------------------------------- */
/* Hip-hop sketch — 92 BPM boom-bap, swung hats, sine bass, minor keys        */
/* -------------------------------------------------------------------------- */
function hipHop() {
  const { beat, six, loop, at } = grid(92);
  const tr = new Track(loop + TAIL);
  const K = kick({ f0: 100, f1: 45, sweep: 0.06, decay: 0.3, click: 0.2 });
  const snare = noiseHit({ len: 0.3, decay: 0.09, type: 'bp', freq: 1600, q: 0.7 });
  const hat = noiseHit({ len: 0.06, decay: 0.02, freq: 7500 });
  const swing = beat * 0.08;
  // Fm7 – Ebmaj7, one bar each.
  const prog = [
    { root: 'F1', chord: ['Ab3', 'C4', 'Eb4', 'G4'] },
    { root: 'Eb1', chord: ['G3', 'Bb3', 'D4', 'F4'] },
  ];
  for (let bar = 0; bar < BARS; bar++) {
    const { root, chord } = prog[bar % prog.length];
    const r = n2m(root);
    // Kick: 1, the "a" of 2, the "and" of 3.
    for (const [b, s] of [
      [0, 0],
      [1, 3],
      [2, 2],
    ]) {
      tr.add(at(bar, b, s), K, { gain: 1 });
      tr.add(
        at(bar, b, s),
        synthNote({ midi: r + 12, len: six * 2.5, wave: 'sine', decay: 0.4, sustain: 0.6, cutoff: 400 }),
        { gain: 0.5 },
      );
    }
    tr.add(at(bar, 1), snare, { gain: 0.45, verb: 0.5 });
    tr.add(at(bar, 3), snare, { gain: 0.45, verb: 0.5 });
    for (let b = 0; b < 4; b++) {
      tr.add(at(bar, b), hat, { gain: 0.12 });
      tr.add(at(bar, b, 2) + swing, hat, { gain: 0.08 });
    }
    // Soft electric-piano chord, held for the bar.
    for (const m of chordOf(chord)) {
      tr.add(
        at(bar, 0),
        synthNote({
          midi: m,
          len: beat * 3.5,
          wave: 'triangle',
          detune: [-6, 6],
          attack: 0.01,
          decay: 0.8,
          sustain: 0.3,
          release: 0.5,
          cutoff: 1800,
        }),
        { gain: 0.06, verb: 0.3 },
      );
    }
  }
  return mixdown(tr, loop, { verbGain: 0.4 });
}

/* -------------------------------------------------------------------------- */
/* House sketch — 122 BPM, organ-ish bass, off-beat chord stabs               */
/* -------------------------------------------------------------------------- */
function house() {
  const { beat, six, loop, at } = grid(122);
  const tr = new Track(loop + TAIL);
  const K = kick({ f0: 130, f1: 50, decay: 0.26, click: 0.2 });
  const openHat = noiseHit({ len: 0.2, decay: 0.05, freq: 7500 });
  const shaker = noiseHit({ len: 0.04, decay: 0.012, freq: 6000 });
  const clap = noiseHit({ len: 0.3, decay: 0.08, type: 'bp', freq: 1200, q: 1.1, bursts: 3 });
  // Am7 – Dm7, two bars each.
  const prog = [
    { root: 'A1', chord: ['G3', 'C4', 'E4'] },
    { root: 'D2', chord: ['F3', 'A3', 'C4'] },
  ];
  const bassRhythm = [
    [0, 0],
    [0, 3],
    [1, 2],
    [2, 2],
    [3, 1],
  ];
  for (let bar = 0; bar < BARS; bar++) {
    const { root, chord } = prog[Math.floor(bar / 2) % prog.length];
    for (let b = 0; b < 4; b++) {
      tr.add(at(bar, b), K, { gain: 1 });
      tr.add(at(bar, b, 2), openHat, { gain: 0.18 });
      for (let s = 0; s < 4; s++) tr.add(at(bar, b, s), shaker, { gain: s % 2 ? 0.07 : 0.04 });
      if (b === 1 || b === 3) tr.add(at(bar, b), clap, { gain: 0.28, verb: 0.4 });
      // Off-beat piano-ish stab.
      for (const m of chordOf(chord)) {
        tr.add(
          at(bar, b, 2),
          synthNote({ midi: m + 12, len: six * 1.2, wave: 'triangle', detune: [-5, 5], decay: 0.12, cutoff: 3000 }),
          { gain: 0.06, verb: 0.35 },
        );
      }
    }
    for (const [b, s] of bassRhythm) {
      tr.add(
        at(bar, b, s),
        synthNote({
          midi: n2m(root) + 12,
          len: six * 1.4,
          wave: 'square',
          decay: 0.15,
          sustain: 0.4,
          cutoff: 350,
          cutoffEnv: 400,
          cutoffDecay: 0.08,
        }),
        { gain: 0.25 },
      );
    }
    // A long pad note every two bars.
    if (bar % 2 === 0) {
      tr.add(
        at(bar, 0),
        synthNote({
          midi: n2m(chord[2]) + 12,
          len: beat * 7,
          detune: [-10, 10],
          attack: 0.6,
          decay: 3,
          sustain: 0.6,
          release: 1,
          cutoff: 1500,
        }),
        { gain: 0.035, verb: 0.7 },
      );
    }
  }
  return mixdown(tr, loop, { verbGain: 0.5 });
}

/* -------------------------------------------------------------------------- */

function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  return buf;
}

mkdirSync(OUT, { recursive: true });
for (const [name, fn] of [
  ['studio-54', disco],
  ['limelight', rave],
  ['danceteria', newWave],
  ['tunnel', hipHop],
  ['vinyl', house],
  ['basement', techno],
]) {
  const t = Date.now();
  const samples = fn();
  const path = join(OUT, `${name}.wav`);
  writeFileSync(path, wav(samples));
  console.log(`${path}  ${(samples.length / SR).toFixed(2)}s  (${Date.now() - t} ms)`);
}
