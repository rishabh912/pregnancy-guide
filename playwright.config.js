import { defineConfig } from '@playwright/test';

// The site is served in a folder, as on GitHub Pages. Uses the Chrome on this computer, so no browser is downloaded.
const PORT = 4179;
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}/pregnancy-guide/`,
    viewport: { width: 390, height: 800 },
    launchOptions: { executablePath: process.env.CHROME_PATH },
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
    serviceWorkers: 'block',
  },
  webServer: {
    command: `npx vite preview --base /pregnancy-guide/ --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/pregnancy-guide/`,
  },
});
