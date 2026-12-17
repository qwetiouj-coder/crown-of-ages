// Keep the old bookmarks working even when a browser has cached their HTML.
(async () => {
  const scope = new URL('../',location.href).href;
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register(new URL('sw.js',scope).href, {scope, updateViaCache:'none'});
    } catch (error) { console.warn('Переход со старых ссылок недоступен', error); }
  }
  if ('caches' in window) {
    try {
      const prefix = 'crown:' + scope + ':';
      const names = await caches.keys();
      await Promise.all(names.filter(name => name.startsWith(prefix)).map(name => caches.delete(name)));
    } catch (error) { console.warn('Старый кэш недоступен', error); }
  }
})();
