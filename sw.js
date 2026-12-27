// Notas Mágicas · service worker de la versión instalable (sin internet).
// Solo se registra en una página propia con https (o localhost), nunca dentro de claude.ai (ver js/app.js).
// Al cambiar archivos de la app: añadirlos aquí y correr `node herramientas/version.mjs N`, que pone la versión aquí y en index.html.
// Cada archivo se pide con ?v=N (lo pone index.html con su importmap): una página nunca mezcla archivos de dos versiones.
const N = 29;
const VERSION = 'nm-v' + N;
const ARCHIVOS = [
  './',
  'index.html',
  'estilos.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/acompana.js',
  'js/avance.js',
  'js/camino.js',
  'js/colores.js',
  'js/importar.js',
  'js/leer-hoja.js',
  'js/transcribir.js',
  'js/vistas-agregar.js',
  'js/estrellas.js',
  'js/fondo.js',
  'js/manos.js',
  'js/modulos.js',
  'js/pent-doble.js',
  'js/repertorio.js',
  'js/v23.js',
  'js/vistas-canciones.js',
  'js/vistas-menu.js',
  'js/demo.js',
  'js/detector.js',
  'js/familia.js',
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

const conVersion = (u) => (/\.(css|js)$/.test(u) ? `${u}?v=${N}` : u);
const ESPERA_RED_MS = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(conVersion(u), { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Borra las cachés viejas de esta app (empiezan por "nm-") y pasa a la versión nueva las ventanas que ya estaban abiertas.
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const viejas = (await caches.keys()).filter((k) => k.startsWith('nm-') && k !== VERSION);
    await Promise.all(viejas.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (!viejas.length) return;
    // Hasta la v15 la página no sabe actualizarse sola: se recarga desde aquí. Desde la v16 se le avisa y ella espera a no estar en clase.
    const noSabe = viejas.some((k) => Number(k.slice(4)) < 16);
    for (const w of await self.clients.matchAll({ type: 'window' })) {
      if (noSabe) w.navigate(w.url).catch(() => null); // sin await: la recarga espera a que esto termine
      else w.postMessage({ version: N });
    }
  })());
});

const conPlazo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('plazo')), ms))]);

// Abrir la app: siempre lo nuevo de internet; la copia guardada solo si no hay red o tarda mucho.
// Lo demás: la copia exacta de esa versión (no cambia nunca) o, si no está, internet.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url, self.location.href);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    if (req.mode === 'navigate') {
      const sinRed = () => c.match('index.html');
      try {
        const res = await conPlazo(fetch(req.url, { cache: 'no-store' }), ESPERA_RED_MS);
        return res.ok || res.status === 404 ? res : (await sinRed()) || res;
      } catch { return (await sinRed()) || Response.error(); }
    }
    const guardada = await c.match(req);
    if (guardada) return guardada;
    try { return await fetch(req); } catch { return (await c.match(req, { ignoreSearch: true })) || Response.error(); }
  })());
});
