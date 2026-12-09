/* EYNS offline cache (POS, Employee app and the Apps home page).
   Keeps a copy of the POS page, the Employee page, its styling and its icons on the tablet, so the POS still opens with no internet.
   It never touches calls to Google Apps Script: sales, sign-in and numbers always go to the real server. */
const CACHE = 'eyns-pos-cache-v23';
const CORE = [
  './pos.html',
  './manifest.webmanifest',
  './icon-192.png',
  './assets/logo.png',
  './icon-512.png',
  './employee.html',
  './apps.html',
  './apps.webmanifest',
  './icon-home-192.png',
  './icon-home-512.png',
  './employee.webmanifest',
  './icon-hr-192.png',
  './icon-hr-512.png',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css'
];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(CORE.map(async u => {
      const same = u.startsWith('./');
      const res = await fetch(new Request(u, same ? { cache: 'reload' } : { mode: 'no-cors' }));
      if (res && (res.ok || res.type === 'opaque')) await c.put(u, res);
    }));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('eyns-pos-cache-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    const all = await self.clients.matchAll();
    all.forEach(c => c.postMessage({ type: 'offline-ready' }));
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return;      // Google Apps Script and everything else: straight to the network

  if (sameOrigin) {
    // This repository also holds other pages (menu, rooms, catering, employee). Leave those alone: only the POS and its own files are handled here.
    if (!/\/(pos\.html|employee\.html|apps\.html|manifest\.webmanifest|employee\.webmanifest|apps\.webmanifest|icon-(192|512)\.png|icon-hr-(192|512)\.png|icon-home-(192|512)\.png)$/.test(url.pathname)) return;
    // The page and its files: try the network first so updates arrive, fall back to the saved copy when offline.
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });   // always check for a newer copy, so a new upload shows up at once
        if (res && res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
        return res;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await c.match(/employee\.html$/.test(url.pathname) ? './employee.html' : /apps\.html$/.test(url.pathname) ? './apps.html' : './pos.html') : undefined) || Response.error();
      }
    })());
    return;
  }
  // Styling, icons and fonts from the CDNs: use the saved copy, refresh it quietly when online.
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    const refresh = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await refresh) || Response.error();
  })());
});
