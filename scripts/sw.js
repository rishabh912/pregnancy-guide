// Keeps the pages of the guide for offline use. The build fills in the version and the list of files (see vite-offline.js).
// The version changes with every build, which makes browsers fetch the new files.
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];
const CACHE = `guide-pages-${VERSION}`;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

async function dropOldVersions() {
  for (const name of await caches.keys()) if (name.startsWith('guide-pages-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
}

self.addEventListener('activate', (e) => e.waitUntil(dropOldVersions()));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const isPage = request.mode === 'navigate';
  if (!isPage && !FILES.some((f) => f !== './' && request.url.endsWith(`/${f}`))) return;
  // Hosts may mark a file as depending on who asks ("Vary"). These files are the same for everyone.
  const stored = async () => (await caches.open(CACHE)).match(isPage ? './' : request, { ignoreVary: true });
  e.respondWith(stored().then((file) => file ?? fetch(request)));
});
