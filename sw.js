/* Service worker: permite abrir la app sin internet una vez instalada. */
const V = 'cobros-v2';
const SHELL = ['./', 'index.html', 'manifest.json', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  const pagina = r.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('.html'));
  if (pagina) {
    // Página: primero internet (para ver cambios), si no hay, la guardada.
    e.respondWith(fetch(r).then(res => {
      const copia = res.clone(); caches.open(V).then(c => c.put(r, copia)); return res;
    }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
    return;
  }
  // Resto (íconos, fuentes, librerías de PDF): lo guardado, y se actualiza en segundo plano.
  e.respondWith(caches.match(r).then(m => {
    const red = fetch(r).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copia = res.clone(); caches.open(V).then(c => c.put(r, copia)); }
      return res;
    }).catch(() => m);
    return m || red;
  }));
});
