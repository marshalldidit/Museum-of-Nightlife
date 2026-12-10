// Tone.js ships a ready-to-use browser build (Tone.js) that defines a global
// `Tone`. index.html loads it with a normal <script> tag before the app's
// modules, and this tiny file lets modules write `import Tone from 'tone'`.
if (!window.Tone) throw new Error('Tone.js did not load — check the <script src="vendor/tone/Tone.js"> tag in index.html');
export default window.Tone;
