const prefix = 'crown:' + self.registration.scope + ':'
const cacheName = prefix + 'atlas-1'
const files = [
  './',
  './index.html',
  './classic.html',
  './src/atlas/start.js',
  './src/atlas/atlas.css',
  './src/atlas/cartography.js',
  './src/atlas/interface.js',
  './src/atlas/simulation.js',
  './src/atlas/europe.json',
  './src/atlas/rules.json',
  './style.css',
  './manifest.webmanifest',
  './icon192.png',
  './icon512.png',
  './crest.svg',
  './vendor/pixi.min.mjs',
  './vendor/d3-delaunay.mjs',
  './vendor/delaunator.min.js',
  './src/main.js',
  './src/ui/notifications.js',
  './src/render/map.js',
  './src/ui/menu.js',
  './src/ui/hud.js',
  './src/ui/icons.js',
  './src/core/data.js',
  './src/core/i18n.js',
  './src/core/engine.js',
  './src/core/save.js',
  './src/sim/game.js',
  './src/sim/world.js',
  ...['names', 'terrains', 'resources', 'buildings', 'balance', 'i18n/ru'].map(
    (k) => './src/data/' + k + '.json',
  ),
]
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          files.map((path) => new Request(path, { cache: 'reload' })),
        ),
      ),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== cacheName)
          await caches.delete(name)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  if (
    event.request.method !== 'GET' ||
    !event.request.url.startsWith(self.registration.scope)
  )
    return
  event.respondWith(
    caches
      .open(cacheName)
      .then(
        async (cache) =>
          (await cache.match(event.request, { ignoreSearch: true })) ||
          fetch(event.request),
      ),
  )
})
