#!/usr/bin/env node
/**
 * Copies three.js and Tone.js from node_modules into vendor/.
 * Only needed when upgrading the libraries:
 *   npm install three@<version> tone@<version> --save-dev
 *   npm run vendor
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  ['node_modules/three/build/three.module.js', 'vendor/three/three.module.js'],
  ['node_modules/three/build/three.core.js', 'vendor/three/three.core.js'],
  ['node_modules/three/examples/jsm/objects/Reflector.js', 'vendor/three/addons/objects/Reflector.js'],
  ['node_modules/three/LICENSE', 'vendor/three/LICENSE'],
  ['node_modules/tone/build/Tone.js', 'vendor/tone/Tone.js'],
  ['node_modules/tone/LICENSE.md', 'vendor/tone/LICENSE.md'],
];
for (const [from, to] of files) {
  mkdirSync(dirname(join(root, to)), { recursive: true });
  copyFileSync(join(root, from), join(root, to));
  console.log(`${from} → ${to}`);
}
console.log('Done. Update the versions listed in vendor/README.md.');
