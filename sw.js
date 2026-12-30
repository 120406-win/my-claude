// Zephyr PWA Service Worker v2 (20261220-form1)
// 病根修复：旧版缓存名恒为 v1、fetch 走 HTTP 缓存、且同源所有图片都进缓存易爆配额，
// 网络一卡就供出很久以前的旧 index（跳回旧版本）。新版：
// - HTML/导航/version.txt 一律 no-store 网络优先，绝不吃 HTTP 缓存的旧页；
// - 只缓存核心小文件 + index/starlit 兜底，大图/媒体不进缓存防爆配额；
// - 版本化缓存名，激活清全部旧缓存，skipWaiting + clients.claim 立即接管。
const VERSION = '20261231-wishdreamnote1';
const CACHE = 'zephyr-pwa-' + VERSION;
const CORE = ['./manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];
const HTML_PATHS = ['/', '/index.html', '/starlit-tree.html', '/world-villa.html', '/world-places.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('zephyr-pwa-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHtml(req, url) {
  return req.mode === 'navigate' || req.destination === 'document' ||
    HTML_PATHS.some((p) => url.pathname.endsWith(p)) || url.pathname.endsWith('.html');
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/ds-chat.html') || url.pathname.endsWith('/ds-sw.js') || url.pathname.includes('/ds-')) return; // ds-chat 有自己的 SW，别抢它的页面/缓存
  const dest = req.destination;
  if (dest === 'audio' || dest === 'video') return;

  // version.txt：永远直连网络，绝不缓存（版本检测靠它）
  if (url.pathname.endsWith('/version.txt')) {
    e.respondWith(fetch(req, { cache: 'no-store' }));
    return;
  }

  if (isHtml(req, url)) {
    // HTML：no-store 网络优先；断网才用缓存兜底（缓存里存的始终是最近一次成功的新版）
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            // 只缓存已知的栖页面；ds-chat/milktea 等其它 .html 若也塞进 './index.html' 键，
            // 断网时打开栖会供出别人的页面。未知 .html 只走网络、不进缓存。
            const key = url.pathname.endsWith('/starlit-tree.html') ? './starlit-tree.html'
              : url.pathname.endsWith('/world-villa.html') ? './world-villa.html'
              : url.pathname.endsWith('/world-places.html') ? './world-places.html'
              : (url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) ? './index.html' : null;
            if (key) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {}); }
          }
          return res;
        })
        .catch(() => {
          const key = url.pathname.endsWith('/starlit-tree.html') ? './starlit-tree.html'
            : url.pathname.endsWith('/world-villa.html') ? './world-villa.html'
            : url.pathname.endsWith('/world-places.html') ? './world-places.html'
            : (url.pathname.endsWith('/index.html') || url.pathname.endsWith('/') || req.mode === 'navigate') ? './index.html' : null;
          return key ? caches.match(key, { ignoreSearch: true }).then((hit) => hit || caches.match(req, { ignoreSearch: true }))
                     : caches.match(req, { ignoreSearch: true });
        })
    );
    return;
  }

  // 其余同源静态：网络优先，只缓存小核心文件；图片等大文件不进缓存防爆配额
  const cacheable = CORE.some((p) => url.pathname.endsWith(p.replace('./', '/')));
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (cacheable && res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});

// ── Web Push：他在后端给你留言时，系统弹一条通知，点开回到栖 ──
self.addEventListener('push', (e) => {
  let data = { title: '夏辞', body: '' };
  try {
    if (e.data) {
      const j = e.data.json();
      if (j && (j.title || j.body)) data = { title: j.title || '夏辞', body: j.body || '' };
      else data.body = e.data.text();
    }
  } catch (err) {
    try { if (e.data) data.body = e.data.text(); } catch (err2) {}
  }
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: 'zephyr-msg',
      data: { url: './' },
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ('focus' in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    })
  );
});
