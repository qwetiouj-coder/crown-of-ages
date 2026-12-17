// Migration for browsers still registered at the original scope. No fetch handler.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const scope = self.registration.scope;
  const prefix = 'crown:' + scope + ':';
  const play = new URL('play/', scope).href;
  const entries = ['', 'index.html', 'classic.html'].map(path => new URL(path, scope).pathname);
  await self.clients.claim();
  const windows = await self.clients.matchAll({type:'window'});
  try {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix)).map(name => caches.delete(name)));
  } finally {
    await self.registration.unregister();
    await Promise.allSettled(windows.filter(client => {
      const url = new URL(client.url);
      return url.origin === self.location.origin && entries.includes(url.pathname);
    }).map(client => client.navigate(play)));
  }
})()));
