// Forward legacy navigations only. Game assets always use normal browser networking.
const scope = self.registration.scope;
const play = new URL('play/', scope).href;
const entries = ['', 'index.html', 'classic.html'].map(path => new URL(path, scope).pathname);
function legacy(url) {
  const page = new URL(url);
  return page.origin === self.location.origin && entries.includes(page.pathname);
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate' && legacy(event.request.url)) {
    event.respondWith(Response.redirect(play,302));
  }
});
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
  const windows = await self.clients.matchAll({type:'window'});
  const prefix = 'crown:' + scope + ':';
  const keys = await caches.keys().catch(() => []);
  await Promise.allSettled(keys.filter(name => name.startsWith(prefix)).map(name => caches.delete(name)));
  // A new document can require the active fetch handler. Never block activation on navigation.
  for (const client of windows) {
    if (legacy(client.url)) void client.navigate(play).catch(() => {});
  }
})()));
