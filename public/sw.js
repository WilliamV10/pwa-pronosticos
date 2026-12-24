const CACHE = "app-v1";
// Lo que se guarda al instalar. Si falta uno de estos archivos, el service worker no se instala.
const APP = [
  "./", "app.js", "pantallas.js", "piezas.js", "graficas.js", "globo.js", "modelo.js", "formulario.js", "escenarios.js", "rachas.js",
  "textos.js", "estilos.css",
  "fuentes/archivo.woff2", "fuentes/plex-mono-400.woff2", "fuentes/plex-mono-600.woff2",
  "escenarios.json", "equipos.json", "manifest.webmanifest", "iconos/icono-192.png",
  "datos/pronosticos.json", "datos/rachas.json", "datos/aciertos.json",
];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Primero la red; sin conexión, lo último que se guardó. Las letras no cambian: salen de lo guardado,
// para que el texto no parpadee al abrir.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const deLaRed = () => fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) {
      const copia = r.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia)));
    }
    return r;
  });
  e.respondWith(e.request.url.endsWith(".woff2")
    ? caches.match(e.request).then(r => r ?? deLaRed())
    : deLaRed().catch(() => caches.match(e.request)));
});
