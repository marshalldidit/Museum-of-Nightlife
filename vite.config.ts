import { defineConfig } from 'vite';

export default defineConfig({
  // three + tone are ~850 kB minified together; fine for a local prototype.
  build: { chunkSizeWarningLimit: 1200 },
});
