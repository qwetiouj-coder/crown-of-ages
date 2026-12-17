// The old offline worker ignored query parameters. The play/ path was never cached.
(async () => {
  const scope = new URL('../',location.href).href;
  const worker = new URL('sw.js',scope).href;
  const prefix = 'crown:' + scope + ':';
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        if (registration.scope === scope && registration.active?.scriptURL === worker) {
          await registration.unregister();
        }
      }
    } catch (error) { console.warn('Не удалось отключить старый загрузчик', error); }
  }
  if ('caches' in window) {
    try {
      const names = await caches.keys();
      await Promise.all(names.filter(name => name.startsWith(prefix)).map(name => caches.delete(name)));
    } catch (error) { console.warn('Старый кэш недоступен', error); }
  }
})();
