import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import offline from './scripts/vite-offline.js';

// The address of the AI server is a setting of the build, never part of the code. Without it, the site has no AI answers.
const aiUrl = () => process.env.VITE_AI_URL ?? '';

export default defineConfig(() => ({
  // Relative links, so the site works in any folder of a host, such as name.github.io/pregnancy-guide/.
  base: './',
  plugins: [react(), offline({ aiUrl: aiUrl() })],
  define: { __AI_URL__: JSON.stringify(aiUrl()) },
  build: {
    // Keep every file separate: the page's security policy doesn't allow data: links to be read.
    assetsInlineLimit: 0,
    // The whole text of the guide is part of the page, so it can be read offline. That is about 0.3 MB when sent.
    chunkSizeWarningLimit: 1200,
  },
}));
