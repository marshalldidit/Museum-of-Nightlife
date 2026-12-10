# NYC Nightlife Museum

An interactive 3D web museum of New York City nightlife. You walk down a hallway with the arrow keys. Each club has a poster on the wall, plays a song placed in 3D space, and opens into a detail view with an overview, a guest list, photographs and (later) visitor comments.

**Live site:** https://marshalldidit.github.io/Museum-of-Nightlife/

Built with plain **HTML, CSS and JavaScript (ES modules)**, plus **Three.js** for 3D, **Tone.js** for audio and **Node.js** for the local server. There is no TypeScript and no build step.

---

## Running it

You need Node.js 18 or newer.

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:5173. Add `?debug` to the URL (http://localhost:5173/?debug) to open the diagnostics panel.

`npm install` is only needed for the helper scripts. The site itself runs from the files in the repo.

> You can't just double-click `index.html`. Browsers block ES modules and audio loading from `file://` URLs, so the page has to come from a server: `npm start`, VS Code's Live Server, or GitHub Pages.

---

## Controls

| Key | Action |
|---|---|
| <kbd>↑</kbd> | Walk to the next position in the hallway |
| <kbd>↓</kbd> | Walk back |
| <kbd>←</kbd> / <kbd>→</kbd> | Turn between left, forward and right |
| <kbd>Enter</kbd> | Inspect the club you're facing |
| <kbd>Esc</kbd> | Close the photo viewer, then the detail view |
| <kbd>M</kbd> | Mute / unmute |
| <kbd>H</kbd> or <kbd>?</kbd> | Show / hide the controls legend |
| <kbd>`</kbd> | Show / hide the debug panel (open by default with `?debug`) |

In the detail view, <kbd>←</kbd> and <kbd>→</kbd> switch tabs when a tab has focus.

---

## The clubs

The exhibits alternate wall sides (left, right, left …) in the order they're listed in `js/data/exhibits.js`:

| | Club | Years | Genre | Song |
|---|---|---|---|---|
| A | Studio 54 | 1977–1980 | Disco | Boogie Wonderland, Earth, Wind & Fire with The Emotions |
| B | Limelight | 1983–2001 | Rave / Dance | Rhythm Is a Dancer, SNAP! |
| C | Danceteria | 1980–1986 | New Wave | Just Can't Get Enough, Depeche Mode |
| D | Tunnel | 1986–2001 | Hip Hop | It's All About the Benjamins, Puff Daddy & The Family |
| E | Vinyl | 1995–2004 | House | Hideaway, De'Lacy |
| F | Basement | 2019–present | Techno | Breath, FJAAK |

**Posters and music are placeholders for now.** Each club currently plays a short generated loop in its genre, not the real song.

---

## Adding your content

Nearly everything about a club lives in a single object in **`js/data/exhibits.js`**. The hallway, labels, lights, audio and navigation are all built from that list. To add a club, copy an existing entry, change the values, and the hallway gets longer automatically.

### Posters

- **Size:** 1200 × 1800 px (2:3 portrait), sRGB, saved as PNG or JPEG. Any 2:3 image works; it's scaled to fit.
- **Where:** `assets/images/posters/`, for example `assets/images/posters/studio-54.png`.
- **Then** in that club's `artifact` block:

```js
artifact: {
  imageUrl: 'assets/images/posters/studio-54.png',
  altText: 'Describe the poster for screen-reader users',
  credit: 'Poster by …',
  isPlaceholder: false, // removes the "placeholder" notes
},
```

### Songs

- **Where:** `assets/audio/`, for example `assets/audio/studio-54.mp3`.
- **Then** in that club's `audio` block, set `audioUrl` and `isPlaceholder: false`. Use `defaultGain` (0–1) to balance a loud track against the others.
- **Tips:**
  - Songs loop. A 60–90 second excerpt that loops cleanly is plenty, and keeps the page fast.
  - The sound is positioned in 3D, so a **mono** file sounds the same and is half the size.
  - MP3 adds a short silence at the loop point. If that bothers you, use a WAV or OGG excerpt.
  - Keep each file under about 5 MB.

> **Copyright note:** these are commercial recordings. Using them for a class demo is one thing; publishing full tracks on a public website is another. Short excerpts plus an artist/label credit are safer, and keeping the repo or site private is safest. Check with your instructor.

### Photographs of the clubs

Put images in `assets/images/photos/<club-id>/`, for example `assets/images/photos/limelight/main-floor.jpg`. Landscape 4:3 (e.g. 1600 × 1200) looks best in the grid. Then list them in that club's `photographs` array:

```js
photographs: [
  {
    url: 'assets/images/photos/limelight/main-floor.jpg',
    caption: 'The main floor inside the former church',
    year: '1990',
    credit: 'Photographer name / archive',
    altText: 'Optional; the caption is used if this is left out',
  },
],
```

They appear under the **Photos** tab as a grid. Clicking one opens a full-size viewer. Until a club has photos, the tab shows a short "will appear here" note.

### Guest list

Each club has a `guestList` array of groups:

```js
guestList: [
  { category: 'Music', names: ['Name One', 'Name Two'] },
  { category: 'Art, Fashion & Film', names: ['Name Three'] },
],
```

Use `category: null` for a single list with no heading (as Basement does), or `guestList: []` to show "still being compiled" (as Vinyl does).

### Other fields

- `description` (overview text)
- `sources` (`[{ title, url }]`, shown under the overview)
- `look` (spotlight and wash colours, frame colour and finish, and the optional `ornament: 'gothic-arch'`)

---

## Comments (planned)

The **Comments** tab is in place but switched off. The groundwork:

- `js/services/comments.js` has `COMMENTS_ENABLED = false` and the two functions the page will call:
  - `fetchComments(id)` → `GET /api/exhibits/:id/comments`
  - `postComment(id, { name, text })` → `POST /api/exhibits/:id/comments`
- `server.js` is a plain Node server that currently serves only the site's files. That's where the API routes and the database go (Express plus SQLite or MongoDB, for example), along with input limits and a moderation step.

**GitHub Pages can only host static files, so it can't run the comments server.** When comments go live, the Node server has to be hosted somewhere that runs Node (Render, Railway, Fly.io and so on). The page can then stay on Pages and point `API_BASE` at that server, or everything can move to the Node host.

---

## Project layout

```
index.html                 page shell + import map (tells the browser where three/tone live)
css/main.css               all styles
js/
  main.js                  entry point
  core/                    Experience (wires everything together), ExperienceState (shared state)
  data/
    exhibits.js            ← the clubs: edit this to add or change content
    layout.js              turns the club list into wall positions + navigation stops
  config/                  museumConfig.js (hallway, camera, timing), audioConfig.js (sound tuning)
  scene/                   Three.js: hallway, lighting, exhibit frames, canvas textures
  audio/                   Tone.js: AudioManager, per-exhibit audio, spatial controller
  navigation/              keyboard input, node-based walking, camera movement
  ui/                      entrance screen, detail view (tabs), audio controls, hints, debug panel
  services/comments.js     comments API client (disabled for now)
assets/
  images/posters/          one poster per club (placeholders are SVG)
  images/photos/           real photographs, one folder per club
  audio/placeholders/      generated placeholder loops
vendor/                    copies of three.js and Tone.js (see vendor/README.md)
server.js                  local Node server (future home of the comments API)
scripts/
  vendor.mjs               re-copies libraries from node_modules into vendor/
  generate-placeholder-audio.mjs   rebuilds the placeholder loops
```

### Why the libraries are in `vendor/`

Without a bundler, the browser needs real files to import. The import map in `index.html` maps `import * as THREE from 'three'` to `vendor/three/three.module.js`. Tone.js loads as a regular `<script>` (it defines `window.Tone`), and `vendor/tone/tone.module.js` re-exports it so the code can write `import Tone from 'tone'`.

To update a library: change its version in `package.json`, then run `npm install` and `npm run vendor`.

---

## How it works

- **Layout.** `buildLayout()` gives each club a label (Exhibit A, B …), a wall side and a position 8 m apart. It also creates a navigation stop in front of each club, plus one at the entrance and one at the far end.
- **Movement.** Arrow keys move between stops and turn between three directions. Moves are animated, and one key press is buffered while a move is in progress.
- **Sound.** Every club's song plays all the time, positioned on its wall:
  - Each sound goes through a low-pass filter, a gain and an HRTF 3D panner.
  - Distant clubs sound muffled, "through the wall". Walking up opens the filter.
  - Facing a club turns the others down by 12 dB.
  - Opening the detail view turns the others down by 22 dB.
  - Audio pauses when the browser tab is hidden.
- **Detail view.** Built from the club's data: Overview, Guest list, Photos, Comments.

---

## Tuning

| File | What's in it |
|---|---|
| `js/config/audioConfig.js` | Master volume, how fast sound fades with distance (`rolloffFactor`), the muffle filter range, focus ducking amounts |
| `js/config/museumConfig.js` | Hallway size, spacing between clubs (`layout.exhibitSpacing`), which wall goes first, camera height/FOV, walk and turn speed, head-bob |

Open `/?debug` while tuning. The diagnostics panel shows each source's distance, gain, filter cutoff and load state live.

---

## Deploying (GitHub Pages)

`.github/workflows/deploy-pages.yml` copies `index.html`, `css`, `js`, `vendor` and `assets` into the site and publishes it. It runs on every push to `main` (and the working branch). In the repo's Settings → Pages, **Source** must be **GitHub Actions**.

All paths are relative, so the site works at `/Museum-of-Nightlife/` as well as at a server's root.

---

## Test checklist

Run `npm start`, open `/?debug`, and wear headphones.

- [ ] The entrance screen loads. After **Enter Museum**, all six sources read `loaded` in the debug panel.
- [ ] <kbd>↑</kbd> walks to each club in turn: Studio 54 on the left, Limelight on the right, and so on, alternating.
- [ ] Sound gets louder and clearer as you approach a club, and fades as you pass it. Left/right placement matches the wall.
- [ ] Facing a club shows its caption. <kbd>Enter</kbd> opens the detail view and the song keeps playing without restarting.
- [ ] All four tabs work. The guest list shows names; Vinyl shows "still being compiled".
- [ ] <kbd>Esc</kbd> closes the photo viewer first, then the detail view.
- [ ] At the far end, <kbd>↑</kbd> gives a small bump and the "more clubs coming soon" note.
- [ ] Mute, the volume slider and <kbd>M</kbd> all work.
- [ ] Renaming a poster or audio file doesn't break the page (you get an "Image unavailable" frame or a silent exhibit).

---

## Known limitations

- Desktop keyboard only; there's no touch or mouse navigation yet.
- Placeholder music is a simple genre sketch, not the real songs.
- Club descriptions and sources are still empty. Facts and guest lists are as supplied and still need citations.
- The floor reflection renders the scene twice. If a slow computer struggles, set `reflections: false` in `js/scene/MuseumScene.js`.
