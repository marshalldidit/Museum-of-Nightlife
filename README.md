# NYC Nightlife Museum — Phase 0 proof of concept

A first-person walk down one gallery hallway with two exhibits, built to test one question:
**do Three.js visuals and Tone.js spatial audio together make a convincing sense of place?**

This is a technical prototype, not a content-complete museum. **Every artifact, piece of copy and piece of music is a placeholder** made for this repo. None of it is historical material, and no historical claims are made.

---

## Running it

You need Node 18 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL (default http://localhost:5173) in a desktop browser. Chrome is the main target; Firefox and Safari should also work. Wear headphones for directional audio.

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check, then build a production bundle into `dist/` |
| `npm run preview` | Serve the built bundle |
| `npm run typecheck` | TypeScript only |
| `npm run generate:audio` | Re-render the two placeholder music loops into `public/assets/audio/` |

**Live build:** https://marshalldidit.github.io/Museum-of-Nightlife/ (append `?debug` for diagnostics). `.github/workflows/deploy-pages.yml` builds and deploys it on every push to `main` or `claude/practical-dirac-p4shp0`, and it can also be run by hand from the Actions tab. One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Asset paths are relative (`base: './'` in `vite.config.ts`, `asset()` in `src/data/exhibits.ts`), so the same build works locally and under the Pages subpath.

Debug panel: press <kbd>`</kbd> (backtick) in the museum, or open the page with `?debug` (e.g. `http://localhost:5173/?debug`).

---

## Controls

| Key | Action |
|---|---|
| <kbd>↑</kbd> | Walk to the next hallway position |
| <kbd>↓</kbd> | Walk back to the previous position |
| <kbd>←</kbd> / <kbd>→</kbd> | Turn between left / forward / right |
| <kbd>Enter</kbd> | Inspect the artifact you're facing |
| <kbd>Esc</kbd> | Close the artifact view |
| <kbd>M</kbd> | Mute / unmute |
| <kbd>H</kbd> or <kbd>?</kbd> | Show / hide the controls legend |
| <kbd>`</kbd> | Toggle the debug panel |

The bottom-right pill has mute, master volume and help. If you walk while facing a wall, the camera turns back to forward first and then walks. One key press is buffered during a transition, and the latest press wins.

---

## How it works

```
                 ┌──────────────────────────┐
  keyboard ───▶  │ InputController          │
                 └────────────┬─────────────┘
                              ▼
                 ┌──────────────────────────┐    tweens    ┌──────────────────┐
                 │ NavigationController     │ ───────────▶ │ CameraController │
                 │ (nodes + 3 orientations) │              └────────┬─────────┘
                 └────────────┬─────────────┘                       │ interpolated pos/yaw
                              ▼                                     ▼  every frame
                 ┌─────────────────────────────────────────────────────────┐
                 │ ExperienceState (single source of truth)                │
                 └──────┬───────────────────────┬──────────────────┬───────┘
                        ▼                       ▼                  ▼
                 MuseumScene (Three.js)   SpatialAudioController   UI (HTML overlays)
                                          → AudioManager (Tone.js)
```

- **One shared state.** `src/core/ExperienceState.ts` holds node, orientation, focused or open exhibit, mode, volume and mute. The camera writes its *interpolated* position and yaw into it every frame, so audio follows the camera mid-walk and mid-turn, not just the destination node.
- **Navigation** (`src/navigation/`). Six predefined nodes along the hallway's centre line (`src/data/navigationNodes.ts`) and three orientation states (−90°, 0°, +90°). There is no free movement, so boundaries are just "no next node". At either end you get a small camera bump and a note.
- **Audio graph** (`src/audio/`). There is one Tone.js context, and nodes are created once and reused:

  ```
  Player → Filter (low-pass) → Gain (focus) → Panner3D (HRTF, inverse) ─┐
  Player → Filter (low-pass) → Gain (focus) → Panner3D (HRTF, inverse) ─┼→ Master Gain → Limiter → out
  ```

  Each control has one job, so attenuation isn't applied twice:
  - **Panner3D**: direction (HRTF) and distance volume (inverse-distance model).
  - **Low-pass filter**: "clarity". Muffled from far away, opening up to fully clear in front of the exhibit (log-frequency interpolation driven by the live camera distance).
  - **Gain**: only the creative focus effect. When you face an exhibit, the others drop by about 12 dB. When you inspect one, the others drop by about 22 dB and the open one gets a 1.5 dB lift.
  - **Master**: −6 dB headroom × volume² × mute, into a −1 dB limiter.
  - **Listener**: position and forward vector follow the Three.js camera each frame, with ~30 ms smoothing. Updates are scheduled only when values actually change.
  - Loops start once, together, after Enter Museum, and never restart. Opening or closing an artifact only moves gains. The audio context is suspended while the tab is hidden.

---

## Project layout

```
src/
  main.ts
  config/          museumConfig.ts (space, motion) · audioConfig.ts (mix, filter, focus)
  data/            types.ts · exhibits.ts · navigationNodes.ts
  core/            Experience.ts (wiring + frame loop) · ExperienceState.ts
  scene/           MuseumScene.ts · Hallway.ts · Exhibit.ts · Lighting.ts · textures.ts
  navigation/      CameraController.ts · NavigationController.ts · InputController.ts
  audio/           AudioManager.ts · ExhibitAudio.ts · SpatialAudioController.ts
  ui/              EntranceScreen.ts · ExhibitDetail.ts · AudioControls.ts · NavigationHints.ts · DebugPanel.ts
  styles/main.css
public/assets/
  images/          studio54-placeholder.svg · limelight-placeholder.svg
  audio/           studio54-placeholder.wav · limelight-placeholder.wav
scripts/
  generate-placeholder-audio.mjs
```

---

## Replacing assets

All exhibit content lives in **`src/data/exhibits.ts`**. Adding an exhibit means adding an entry there and pointing a navigation node at it. Navigation and audio code don't change.

**Artifact image**
1. Put the file in `public/assets/images/` (PNG, JPG, WebP or SVG with explicit `width`/`height`). Keep the long edge at 2048 px or less.
2. Set `artifact.imageUrl` (e.g. `/assets/images/my-flyer.jpg`) and update `altText`, `credit` and `rightsStatus`. Set `isPlaceholder: false` only for cleared, authentic material.
3. The frame resizes to the image's aspect ratio automatically. If the file is missing, the frame shows a labelled "Image unavailable" card instead.

**Music**
1. Put the file in `public/assets/audio/`. Use a **mono** file, since the panner spatialises it. Prefer **WAV** (or FLAC) for loops: MP3 and AAC add encoder padding, which gives an audible gap at the loop point.
2. Set `audio.audioUrl`, `credit` and `rightsStatus`. Per-exhibit overrides are also available: `defaultGain`, `referenceDistance`, `rolloffFactor`, `minimumFilterFrequency`, `maximumFilterFrequency`.
3. If a file is missing or can't be decoded, that exhibit plays silently, a console warning is logged, and the debug panel shows `missing`.

**The placeholder loops** are original 16-bar sketches: disco/funk at 118 BPM (~32 s) and techno at 130 BPM (~30 s). Dependency-free JavaScript DSP in `scripts/generate-placeholder-audio.mjs` renders them. Run `npm run generate:audio` to re-render after editing the script. *(An earlier version rendered them in the browser with `Tone.Offline`, but that took over a minute on slower machines.)*

---

## Tuning parameters

Everything worth tweaking is in two files.

**`src/config/audioConfig.ts`**

| Key | Default | Effect |
|---|---|---|
| `master.headroomDb` | −6 dB | Fixed headroom before the limiter |
| `master.defaultVolume` | 0.8 | Initial slider position (applied squared) |
| `spatial.panningModel` / `distanceModel` | HRTF / inverse | Web Audio panner settings |
| `spatial.referenceDistance` | 2.6 m | Full volume inside this distance |
| `spatial.rolloffFactor` | 1.3 | How fast volume falls off (≈ −15 dB at 12 m) |
| `filter.minimumFrequency` | 450 Hz | Cutoff when far away ("outside the club") |
| `filter.maximumFrequency` | 16 kHz | Cutoff when in front of the exhibit |
| `filter.clearDistance` / `muffledDistance` | 3.4 m / 15 m | Range over which the filter opens |
| `filter.curve` | 1.6 | Above 1, the sound stays muffled longer and opens late |
| `focus.unfocusedDb` | −12 dB | Competing exhibit while you face another |
| `focus.detailCompetingDb` | −22 dB | Competing exhibit during inspection |
| `focus.transitionSec` | 0.6 s | Gain transition time |

**`src/config/museumConfig.ts`**: hallway size, eye height, FOV, `moveDurationMs` (850), `rotateDurationMs` (520), head-bob amplitude (turned off automatically when the OS asks for reduced motion), boundary nudge, artifact size and fog. Exhibit lighting colours live on each exhibit (`lightingConfiguration`).

The debug panel shows live values for each source: distance, panner distance gain, focus gain, actual filter cutoff and load state. Use it while tuning.

---

## Manual test checklist

Run `npm run dev`, open `/?debug`, and wear headphones.

- [ ] The entrance shows "Preparing sound…", then **Enter Museum** becomes active. Audio ctx reads `not started` until you click.
- [ ] After clicking, the audio ctx reads `running` and both sources read `loaded`. The sound fades in and doesn't pop.
- [ ] At the start you hear faint, muffled music. Studio 54 is slightly left and ahead.
- [ ] <kbd>↑</kbd> walks smoothly (~0.85 s) and the music gets louder and brighter *during* the walk (watch lowpass Hz climb).
- [ ] At n2 the caption says "Studio 54 on your left". <kbd>←</kbd> turns smoothly and the caption becomes "Exhibit A · Studio 54 · Enter inspect".
- [ ] While facing Studio 54, Limelight's focusGain drops by about 12 dB, smoothly.
- [ ] <kbd>Enter</kbd> opens the enlarged flyer with the placeholder badge and credits. Studio 54 keeps playing **without restarting** and Limelight ducks further.
- [ ] <kbd>Esc</kbd> closes it and the levels return to normal.
- [ ] Pressing <kbd>↑</kbd> while facing the wall turns forward first, then walks.
- [ ] Walking on toward Limelight, Studio 54 recedes and Limelight takes over with no abrupt jumps. With headphones, Limelight sits on the **right**.
- [ ] <kbd>↓</kbd> at the entrance and <kbd>↑</kbd> at the far end give a small bump and a note, not movement.
- [ ] <kbd>M</kbd> and the mute button mute and unmute smoothly. The slider changes volume, and the arrow keys walk again after using it.
- [ ] Switching tabs pauses audio and coming back resumes it.
- [ ] Rename an image or audio file in `public/assets/` and reload: nothing crashes. You get a labelled "Image unavailable" frame or a silent exhibit with a console warning.
- [ ] The debug panel's fps stays near the display refresh rate on a normal laptop GPU.

---

## Known limitations

- **Desktop keyboard only.** There is no touch or mouse navigation (out of scope for Phase 0).
- **Directional cues are subtle in front.** HRTF separates left/right clearly, but front/back is weak, as it is on most generic HRTFs. Distance and filtering carry most of the "ahead of you" cue.
- **Placeholder music is simple.** The loops are deliberately basic genre sketches meant to test the audio system. They don't represent either venue.
- **The floor reflection renders the scene twice.** It's cheap here, but switch it off (`new Hallway({ reflections: false })` in `MuseumScene.ts`) if a low-end GPU struggles.
- **Bundle size.** About 825 kB minified / 209 kB gzipped, nearly all of it three.js + Tone.js. Not optimised.
- **Accessibility is partial.** Keyboard operation, dialog semantics, alt text and reduced-motion head-bob are in. There is no screen-reader walkthrough or non-3D alternative yet.
- **Firefox listener parameters.** Older Firefox builds don't support AudioParam-based listener position. Tone/standardized-audio-context generally cover this, but Firefox hasn't been verified by hand.
- **Testing so far.** Behaviour has been checked in headless Chromium (automated walk-through, focus, ducking, missing assets). It has not yet been listened to on headphones by a person. That is the point of the evaluation below.

---

## Evaluation plan (PRD §3.11)

Run 3–5 participants for about 10 minutes each, with headphones, and minimal instruction beyond the entrance screen. Watch:

- Do they work out the arrow keys without help? Do they find <kbd>Enter</kbd>?
- Does node-based walking feel intentional or restrictive? Is 850 ms too slow or too fast?
- Ask with eyes closed: "Which side is the music on?" Do they get it right?
- Does the sound pull them toward exhibits? Do they turn toward music unprompted?
- Is the crossfade around n3 (between the two) convincing, or muddy?
- Does it feel like a museum or a 3D webpage? Do they want more exhibits after the second?

## Recommendations for the next iteration

1. **Tune from the evaluation first.** Rolloff, filter curve and the −12 dB focus duck are the most likely things to change.
2. **Room tone and footsteps.** A quiet ambience bed and soft footfalls on each move would add a lot of presence for very little cost (PRD §7.1).
3. **Per-venue acoustics.** Add a send to a shared `Tone.Reverb` whose wet level follows the nearest exhibit, for example cathedral-like for Limelight (PRD §7.3).
4. **Mouse / touch.** Click-to-face exhibits and on-screen arrows. This is cheap with the current node model.
5. **A real audio asset pipeline.** Licensed or commissioned stems, loudness-normalised (e.g. −16 LUFS), mono, loop-trimmed.
6. **Then Phase 1:** about six exhibits, intentional architecture and typography, and researched copy with sources.

Phase 0 stops here. Feedback comes before Phase 1 work starts.
