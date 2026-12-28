import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Base relative : fonctionne sur GitHub Pages (sous-dossier /arena/) comme
  // sur n'importe quel hébergement statique, sans configuration.
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: false,
    // Autorise les hôtes de prévisualisation de la plateforme (proxy e2b).
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
