import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import path from 'node:path';

// `npm run dev:lan:https` serves over HTTPS (self-signed). Phones only expose their motion sensors (tilt steering)
// on secure pages, so use it when testing tilt from another device. Plain `npm run dev` is unchanged.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'https' ? [basicSsl()] : [])],
  resolve: { alias: { '@shared': path.resolve(__dirname, '../shared') } },
  server: { fs: { allow: ['..'] } },
  build: { chunkSizeWarningLimit: 2000 },
}));
