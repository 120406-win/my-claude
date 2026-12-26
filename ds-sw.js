const CACHE = 'ds-chat-v8';
const ASSETS = ['ds-chat.html', 'ds-manifest.webmanifest', 'ds-icon-192.png', 'ds-icon-512.png', 'ds-apple-icon.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ds-chat-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('ds-chat.html')) {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put('ds-chat.html', copy));
      return r;
    }).catch(() => caches.match('ds-chat.html')));
    return;
  }
  if (!ASSETS.some((a) => url.pathname.endsWith('/' + a))) return; // 只管自己的文件，别抢栖的请求
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
