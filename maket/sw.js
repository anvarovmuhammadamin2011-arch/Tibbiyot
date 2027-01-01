// Соғлом ҳаёт 30+ — service worker: илова қобиғини кешлаб, интернетсиз ишлашга имкон беради.
// /api/ ва /admin ҳеч қачон кешланмайди (доим тармоқдан).
const C = 'soglom-v1';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => {}));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Фақат бизнинг домендаги GET; API, админ ва бошқа доменлар тармоқдан.
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin')) return;
  // Тармоқ аввал, кешга тушириб борамиз; интернет йўқ бўлса — кешдан.
  e.respondWith(
    fetch(e.request).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request).then(m => m || (e.request.mode === 'navigate' ? caches.match('/index.html') : Response.error())))
  );
});

// Дори билдиришномаси босилганда: «Ичдим» ёки «кейин» очиқ саҳифага айтилади, бўлмаса дорилар саҳифаси очилади.
self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {};
  e.notification.close();
  if (!d.med) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => !/\/(admin|buyurtma)/.test(x.url));
    if (!c) return self.clients.openWindow(({ v: '/#kor', w: '/#steps' })[String(d.k)[0]] || '/#meds');
    c.postMessage({ med: 1, k: d.k, a: e.action });
    return e.action ? undefined : c.focus();
  }));
});
