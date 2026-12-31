import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// CHEMIN_BASE : « / » avec un nom de domaine, « /nom-du-depot/ » sans.
const chemin = process.env.CHEMIN_BASE ?? '';

export default defineConfig({
  base: `/${chemin.replace(/^\/+|\/+$/g, '')}/`.replace('//', '/'),
  plugins: [react()],
  build: { outDir: 'build' },
});
