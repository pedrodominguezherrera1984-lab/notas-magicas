// Notas Mágicas · service worker de la versión instalable (sin internet).
// Solo se registra en una página propia con https (o localhost), nunca dentro de claude.ai (ver js/app.js).
// Al cambiar archivos de la app: añadirlos aquí y subir VERSION (la prueba pruebas/instalable.test.mjs revisa la lista).
const VERSION = 'nm-v15';
const ARCHIVOS = [
  './',
  'index.html',
  'estilos.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/demo.js',
  'js/detector.js',
  'js/leccion.js',
  'js/mano.js',
  'js/notas.js',
  'js/personajes.js',
  'js/registro.js',
  'js/sonido.js',
  'js/ui.js',
  'js/voz.js',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
  'iconos/icono-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Borra solo las cachés viejas de esta app (empiezan por "nm-").
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('nm-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Responde desde la caché al instante (funciona sin red); con red, actualiza la copia para la próxima vez.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url, self.location.href);
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const guardada = await c.match(req, { ignoreSearch: true });
    const deRed = fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok && guardada) return c.put(req, res.clone()).then(() => res);
      return res;
    });
    if (guardada) {
      e.waitUntil(deRed.catch(() => null));
      return guardada;
    }
    try { return await deRed; } catch (err) {
      if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error();
      return Response.error();
    }
  }));
});
