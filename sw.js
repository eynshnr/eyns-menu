/* EYNS offline cache (POS, Employee app and the Apps home page) and phone notifications.
   Keeps a copy of the POS page, the Employee page, its styling and its icons on the tablet, so the POS still opens with no internet.
   It never touches calls to Google Apps Script: sales, sign-in and numbers always go to the real server. */
const CACHE = 'eyns-pos-cache-v40';
const CORE = [
  './pos.html',
  './catering.html',
  './manifest.webmanifest',
  './icon-192.png',
  './assets/logo.png',
  './icon-512.png',
  './employee.html',
  './timeclock.html',
  './apps.html',
  './apps.webmanifest',
  './icon-home-192.png',
  './icon-home-512.png',
  './employee.webmanifest',
  './icon-hr-192.png',
  './icon-hr-512.png',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  // the quotation builder: its page loads React and a compiler from unpkg (with crossorigin, so they are saved as normal, readable responses)
  'https://unpkg.com/react@18/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone/babel.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'
];
const CORS_URLS = ['https://unpkg.com/'];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'unpkg.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(CORE.map(async u => {
      const same = u.startsWith('./');
      const cors = CORS_URLS.some(p => u.startsWith(p));
      const res = await fetch(new Request(u, same ? { cache: 'reload' } : { mode: cors ? 'cors' : 'no-cors' }));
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
    // This repository also holds other pages (menu, rooms). Leave those alone: only the POS, the quotation builder, the Employee app and their own files are handled here.
    if (!/\/(pos\.html|catering\.html|employee\.html|apps\.html|manifest\.webmanifest|employee\.webmanifest|apps\.webmanifest|icon-(192|512)\.png|icon-hr-(192|512)\.png|icon-home-(192|512)\.png)$/.test(url.pathname)) return;
    // The page and its files: try the network first so updates arrive, fall back to the saved copy when offline.
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-cache' });   // always check for a newer copy, so a new upload shows up at once
        if (res && res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
        return res;
      } catch (err) {
        const c = await caches.open(CACHE);
        return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await c.match(/employee\.html$/.test(url.pathname) ? './employee.html' : /apps\.html$/.test(url.pathname) ? './apps.html' : /catering\.html$/.test(url.pathname) ? './catering.html' : /timeclock\.html$/.test(url.pathname) ? './timeclock.html' : './pos.html') : undefined) || Response.error();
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

/* ---- notifications ----
   The server sends an empty "wake up". This page then asks the EYNS script for the notices waiting for this device and shows them.
   The list of scripts to ask is kept in IndexedDB by the apps (service workers cannot read localStorage). */
function pushSubs() {
  return new Promise(res => {
    try {
      const q = indexedDB.open('eyns-push', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('subs', { keyPath: 'sub_id' });
      q.onerror = () => res([]);
      q.onsuccess = () => { try { const g = q.result.transaction('subs').objectStore('subs').getAll(); g.onsuccess = () => res(g.result || []); g.onerror = () => res([]); } catch (e) { res([]); } };
    } catch (e) { res([]); }
  });
}
const NOTE_ICON = './icon-192.png';
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    const subs = await pushSubs(), shown = {};
    let reached = false, count = 0;
    for (const s of subs) {
      for (const api of (s.apis || [])) {
        try {
          const r = await fetch(api + (api.indexOf('?') < 0 ? '?' : '&') + 'action=push_peek&sub=' + encodeURIComponent(s.sub_id) + '&_t=' + Date.now(), { cache: 'no-store' });
          const o = await r.json();
          if (!o || !o.ok) continue;
          reached = true;
          for (const n of (o.notices || [])) {
            if (shown[n.id]) continue; shown[n.id] = 1; count++;
            await self.registration.showNotification(n.title || 'EYNS', { body: n.body || '', tag: n.id, data: { url: n.url || '' }, icon: NOTE_ICON, badge: NOTE_ICON, renotify: false });
          }
          break;
        } catch (err) { /* try the next script, or fall back below */ }
      }
    }
    if (count) return;
    // Nothing new (a second wake-up for notices already shown), or the script could not be reached. A phone needs something visible after every wake-up.
    const open = await self.registration.getNotifications();
    if (reached && open.length) return;
    await self.registration.showNotification('EYNS', { body: reached ? 'Nothing new right now.' : 'You have a new notification. Open the app to see it.', tag: 'eyns-generic', icon: NOTE_ICON, data: { url: '' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    let target = new URL('./apps.html', self.registration.scope).href;
    try { const u = new URL((e.notification.data && e.notification.data.url) || './apps.html', self.registration.scope); if (u.origin === self.location.origin) target = u.href; } catch (x) {}
    const base = target.split('#')[0].split('?')[0];
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) { if (w.url.split('#')[0].split('?')[0] === base && 'focus' in w) return w.focus(); }
    return self.clients.openWindow(target);
  })());
});
