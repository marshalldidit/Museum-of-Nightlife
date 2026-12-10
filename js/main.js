import { Experience } from './core/Experience.js';

const root = document.getElementById('app');
if (!root) throw new Error('#app not found');
new Experience(root);
