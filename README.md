# Pronósticos de fútbol

PWA de uso personal con probabilidades de partidos, escenarios y rachas de seis ligas. GitHub Actions baja los datos de [football-data.co.uk](https://www.football-data.co.uk/data.php) cada 4 horas, calcula los pronósticos y publica la app en GitHub Pages. El diseño completo está en [guia-pwa-pronosticos.md](guia-pwa-pronosticos.md).

La fuente permite uso privado y no comercial. La página es pública para quien tenga el enlace, pero pide a los buscadores que no la muestren.

## Publicarla

1. En GitHub, abre Settings → Pages y elige **GitHub Actions** como origen. Hazlo antes del primer push: sin eso, la tarea falla al publicar.
2. Sube los archivos a `main`. La tarea `pronosticos` arranca sola y se ve en la pestaña Actions.
3. Cuando termine, abre `https://williamv10.github.io/pwa-pronosticos/` en Chrome para Android y elige **Instalar app** en el menú.

La tarea guarda `public/datos/historial.json` con sus propios commits, así que haz `git pull` antes de subir cambios.

## Verla en la computadora

```
py -m http.server 8000 -d public
```

Ábrela en `http://localhost:8000`. No funciona abriendo `index.html` directamente. Muestra los datos que haya en `public/datos`, que no se actualizan solos.

## Archivos

| Archivo | Qué hace |
|---|---|
| `.github/workflows/pronosticos.yml` | Baja los CSV, corre el motor, guarda el historial y publica |
| `motor/pronosticar.py` | Calcula los pronósticos, las rachas y los aciertos |
| `public/app.js` | Carga los datos, navegación y toques |
| `public/pantallas.js` | HTML de cada pantalla |
| `public/formulario.js` | Crear y editar escenarios |
| `public/escenarios.js` | Reglas de los escenarios y su historial |
| `public/rachas.js` | Reglas de las rachas |
| `public/textos.js` | Nombres de ligas y mercados, fechas y plantilla de HTML |
| `public/estilos.css` | Colores, letras y tamaños; las reglas del estilo están al inicio |
| `public/fuentes/` | Las letras Archivo e IBM Plex Mono, con su licencia |
| `public/escenarios.json` | Los ocho escenarios de la app |
| `public/equipos.json` | Nombre que se muestra de cada equipo; si falta, sale el del CSV |

Si agregas un archivo a `public/`, súmalo a la lista `APP` de `sw.js` para que funcione sin conexión.

## Estilo

Sigue el de la app Android ("Mesa de análisis"). Es oscura siempre, aunque el teléfono esté en modo claro.

- **Naranja:** solo para navegar y actuar, nunca para un dato.
- **Azul y ámbar:** el local y la visita. El empate va en gris.
- **Verde y rojo:** si algo se dio o no, siempre con ✓ o ✗. La raya verde de un escenario dice que hay partidos que lo cumplen.
- **Cifras:** siempre en IBM Plex Mono, para comparar columnas de un vistazo.

## Qué cambia respecto a la guía

El código parte de los anexos, con estas correcciones:

- **Ejecuciones perdidas:** el motor reconstruye cualquier partido terminado que no tenga pronóstico, no solo en la primera ejecución. Antes, esos partidos quedaban fuera del historial.
- **Límites exactos:** un partido con 58% ahora cumple "58% o más". Antes fallaba por el redondeo de JavaScript.
- **Más mercados en los escenarios:** se puede buscar "marca el local", "marca la visita" y doble oportunidad. Los dos primeros hacían fallar el código.
- **Rachas en casa y fuera:** `rachas.json` trae todos los partidos de la temporada en `ultimos`, no solo diez.
- **Primera apertura:** el service worker guarda también los datos, así que la app abre sin conexión desde la primera vez.
- **Partidos por día:** cada día es una pestaña, en vez de una sola lista larga. El detalle del partido también tiene pestañas en el teléfono; en la computadora se ve completo.
- **Push simultáneo:** la tarea hace `git pull --rebase` antes de subir el historial, para no fallar si subiste algo mientras corría.
