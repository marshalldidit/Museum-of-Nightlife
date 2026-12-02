import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build works from any subpath, e.g. GitHub Pages at /Museum-of-Nightlife/.
  base: './',
  // three + tone are ~850 kB minified together; fine for a local prototype.
  build: { chunkSizeWarningLimit: 1200 },
});
