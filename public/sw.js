const CACHE = "app-v1", ESCUDOS = "escudos-v1";
// Lo que se guarda al instalar. Si falta uno de estos archivos, el service worker no se instala.
const APP = [
  "./", "app.js", "pantallas.js", "resumen.js", "mis-picks.js", "picks.js", "guardado.js", "piezas.js", "graficas.js", "espn.js", "jugadores.js", "globo.js", "modelo.js",
  "formulario.js", "escenarios.js", "rachas.js", "textos.js", "estilos.css",
  "fuentes/archivo.woff2", "fuentes/plex-mono-400.woff2", "fuentes/plex-mono-600.woff2",
  "escenarios.json", "equipos.json", "escudos.json", "manifest.webmanifest", "iconos/icono-192.png",
  "datos/pronosticos.json", "datos/rachas.json", "datos/aciertos.json",
];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Pide a la red y guarda una copia si salió bien.
function deLaRed(e, nombre, pedido, opciones) {
  return fetch(pedido, opciones).then(r => {
    if (r.ok) {
      const copia = r.clone();
      e.waitUntil(caches.open(nombre).then(c => c.put(e.request, copia)));
    }
    return r;
  });
}
const loGuardado = e => caches.match(e.request, { ignoreVary: true });

self.addEventListener("fetch", e => {
  const { method, url } = e.request;
  if (method !== "GET") return;
  if (url.startsWith("https://a.espncdn.com/")) {
    // Un escudo no cambia: se baja una vez y de ahí en adelante sale del teléfono.
    e.respondWith(loGuardado(e).then(r => r ?? deLaRed(e, ESCUDOS, e.request)));
  } else if (url.startsWith(self.registration.scope)) {
    // Primero la red; sin conexión, lo último que se guardó. Las letras no cambian: salen de lo guardado, para que
    // el texto no parpadee al abrir. Se pide la dirección y no "e.request": al abrir la app, Chrome no deja cambiarle
    // la opción "cache" y saldría siempre la página vieja.
    const nueva = () => deLaRed(e, CACHE, url, { cache: "no-cache" });
    e.respondWith(url.endsWith(".woff2") ? loGuardado(e).then(r => r ?? nueva()) : nueva().catch(() => loGuardado(e)));
  }
});
