import './styles/main.css';
import { Experience } from './core/Experience';

const root = document.getElementById('app');
if (!root) throw new Error('#app not found');
new Experience(root);
