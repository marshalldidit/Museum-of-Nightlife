# Vendored libraries

Copies of the two libraries the museum uses, so the site runs with no build
step and no CDN (locally and on GitHub Pages).

| Library | Version | Files | License |
|---|---|---|---|
| three.js | 0.187.0 | `three/three.module.js`, `three/three.core.js`, `three/addons/objects/Reflector.js` | MIT (`three/LICENSE`) |
| Tone.js | 15.1.22 | `tone/Tone.js` (browser build) + `tone/tone.module.js` (wrapper) | MIT (`tone/LICENSE.md`) |

`index.html` maps the names `three`, `three/addons/` and `tone` to these files
with an import map.

To update: change the versions in `package.json`, run `npm install`, then
`npm run vendor`.
