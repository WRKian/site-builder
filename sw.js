/* 建站工坊 Service Worker · 20261211d
   目标：装成 App 后能离线打开，联网时永远拿到最新版。

   策略：
   - 导航（打开页面）：网络优先 → 断网回退缓存 → 最后退回首页
   - 静态资源：缓存优先，同时后台拉一次覆盖（stale-while-revalidate）
   - /api、/p/、非 GET：完全不碰，交给网络
   - app.js 这类带 ?v= 的资源：版本号变了 URL 就变，天然不会命中旧缓存 */

const CACHE = 'wr-shell-20261211d';
const SHELL = [
  './',
  './index.html',
  './editor.html',
  './style.css',
  './app.js',
  './pwa.js',
  './logo-mark.svg',
  './favicon.ico',
  './favicon-16.png',
  './favicon-32.png',
  './favicon-192.png',
  './favicon-512.png',
  './apple-touch-icon.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png'
];

/* 预缓存：逐个加，单个失败不影响整体（某个图标 404 也不会让安装失败） */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isAsset(url) {
  return /\.(?:css|js|mjs|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|otf|json|webmanifest)$/i.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  // 跨域、接口、项目数据空间：一律不缓存，避免拿到过期的账号/项目数据
  if (url.origin !== self.location.origin) return;
  if (/^\/(?:api|p|admin)\//.test(url.pathname)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        if (r && r.ok) {
          const cp = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); });
        }
        return r;
      }).catch(function () {
        return caches.match(req).then(function (m) {
          return m || caches.match('./index.html') || caches.match('./');
        });
      })
    );
    return;
  }

  if (!isAsset(url)) return;

  e.respondWith(
    caches.match(req).then(function (hit) {
      const net = fetch(req).then(function (r) {
        if (r && r.ok) {
          const cp = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); });
        }
        return r;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});

/* 页面里可以请求跳过等待，立即用上新版本 */
self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
