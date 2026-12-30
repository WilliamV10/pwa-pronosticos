# Pronósticos de fútbol

PWA de uso personal con probabilidades de partidos, escenarios, rachas y picks de once ligas. GitHub Actions baja los datos de [football-data.co.uk](https://www.football-data.co.uk/data.php) cada 12 horas, calcula los pronósticos y publica la app en GitHub Pages. Los partidos de los próximos días y los tiros de cada jugador vienen de ESPN. El diseño completo está en [guia-pwa-pronosticos.md](guia-pwa-pronosticos.md).

La fuente permite uso privado y no comercial. La página es pública para quien tenga el enlace, pero pide a los buscadores que no la muestren.

## Publicarla

1. En GitHub, abre Settings → Pages y elige **GitHub Actions** como origen. Hazlo antes del primer push: sin eso, la tarea falla al publicar.
2. Sube los archivos a `main`. La tarea `pronosticos` arranca sola y se ve en la pestaña Actions.
3. Cuando termine, abre `https://williamv10.github.io/pwa-pronosticos/` en Chrome para Android y elige **Instalar app** en el menú.

La tarea guarda `public/datos/historial.json` con sus propios commits, así que haz `git pull` antes de subir cambios.

## Cuándo se actualiza

A las 10:17 a. m. y 10:17 p. m. de El Salvador. Los martes y viernes, que es cuando football-data.co.uk publica sus cuotas nuevas, también hacia el mediodía.

Cada vez trae los partidos de hoy y de los tres días que siguen, con una petición a ESPN por día. Si ESPN no responde, la tarea sigue con los que tenga football-data.co.uk y deja un aviso en Actions. Si un partido está en los dos, valen las cuotas de football-data.co.uk y la hora de ESPN.

Algunos partidos salen antes de tener cuotas. Esos se ven sin porcentajes, con un enlace para comparar a los equipos, y se completan solos en una actualización posterior.

Un partido deja de salir en su día dos horas después de empezar, aunque los datos no se hayan actualizado, y pasa a la pestaña **Jugados**. Ahí están los de los últimos tres días con partidos: los que ya tienen resultado y los que lo están esperando, que el motor publica en `esperando` dentro de `pronosticos.json`.

GitHub a veces atrasa varias horas las tareas programadas o se las salta. Por eso hay otras corridas de respaldo: el trabajo `revisar` mira qué tan viejos son los datos publicados y las deja seguir solo si hacen falta. En la pestaña Actions salen como completadas, con `publicar` omitido.

Para actualizar en el momento: Actions → pronosticos → **Run workflow**.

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
| `public/resumen.js` | El resumen que se ve al abrir |
| `public/mis-picks.js` | La pantalla de tus picks y el cuadro para guardar uno |
| `public/picks.js` | Reglas de los picks: buscar el resultado, marcarlo y sumar la ganancia |
| `public/guardado.js` | Lo que se guarda en el teléfono y su copia de seguridad |
| `public/graficas.js` | Las gráficas y sus controles, en HTML, CSS y SVG, sin librerías |
| `public/globo.js` | El globo que sale al tocar o señalar una marca de una gráfica |
| `public/modelo.js` | Lo que da la app para cualquier línea; repite las fórmulas del motor |
| `public/jugadores.js` | Los jugadores de un equipo, el buscador y la página de cada uno |
| `public/espn.js` | Lo que el teléfono le pide a ESPN y lo que guarda para no volver a pedirlo |
| `public/piezas.js` | Piezas de HTML que comparten las pantallas y las gráficas |
| `public/formulario.js` | Crear y editar escenarios |
| `public/escenarios.js` | Reglas de los escenarios y su historial |
| `public/rachas.js` | Reglas de las rachas |
| `public/textos.js` | Nombres de ligas y mercados, fechas y plantilla de HTML |
| `public/estilos.css` | Colores, letras y tamaños; las reglas del estilo están al inicio |
| `public/fuentes/` | Las letras Archivo e IBM Plex Mono, con su licencia |
| `public/escenarios.json` | Los ocho escenarios de la app |
| `public/equipos.json` | Nombre que se muestra de cada equipo; si falta, sale el del CSV |
| `public/escudos.json` | Dónde está el escudo de cada equipo; si falta, salen sus iniciales |

Si agregas un archivo a `public/`, súmalo a la lista `APP` de `sw.js` para que funcione sin conexión.

## Ligas

Cuánto acierta el resultado (1X2) en tres temporadas, de 2023/24 a 2025/26, calculando cada partido solo con datos anteriores:

| Liga | Acierta |
|---|---|
| Liga Portugal | 56.9% |
| Premier, LaLiga, Serie A, Bundesliga, Ligue 1 y Eredivisie, juntas | 54.2% |
| Liga escocesa | 53.5% |
| Liga belga | 50.9% |
| Championship | 47.5% |
| Serie B | 44.9% |

Las de abajo son más parejas, y la app lo refleja con porcentajes más bajos. En los demás mercados, las cinco nuevas quedan cerca de las otras seis:

| Más o menos de | Las cinco nuevas | Las otras seis |
|---|---|---|
| 2.5 goles | 55.6% | 59.3% |
| 9.5 corners | 56.7% | 55.9% |
| 3.5 amarillas | 62.2% | 61.5% |

"Ambos marcan" no se publica en la Serie B: acertó 49.2%, contra 54.8% de decir siempre que sí. Para quitar otro mercado de una liga, agrégalo a `SIN_PUBLICAR` en el motor.

Para agregar una liga, súmala a `LIGAS` en el motor y en `textos.js`, a `SIGLAS` y a la lista de descargas de la tarea. Antes comprueba que acierte más que elegir siempre lo más común.

## Picks y favoritos

- **Guardar un pick:** en un partido, abre **Mercados** y toca un porcentaje. La cuota es opcional; sin ella cuenta para tus aciertos, pero no para la ganancia.
- **Resultado:** la app lo marca con ✓ o ✗ cuando el partido llega a los datos. Se queda con el porcentaje que daba al guardarlo, aunque después cambie.
- **Ganancia:** supone que apostaste 1 en cada pick con cuota.
- **Favoritos:** se marcan con la estrella de un equipo. Sus partidos salen primero, y sirven de filtro en Partidos, Rachas y Ranking.

Todo esto vive solo en el navegador donde lo guardaste. Si borras los datos de Chrome o cambias de teléfono, se pierde: baja una copia en **Picks → Copia de seguridad**. Al restaurarla se suma a lo que haya, sin borrar nada.

## Escudos

Se piden a los servidores de imágenes de ESPN la primera vez que se ven y quedan guardados en el teléfono. Eso y los datos de los jugadores es lo único que la app pide fuera de su página.

No es un servicio oficial: si un día deja de responder, salen las iniciales, como antes. Los escudos son marcas de cada club, así que no están copiados en el repositorio.

Para agregar uno, busca al equipo en espn.com, toma el número de su dirección y ponlo en `escudos.json` con el nombre que usa el CSV: `"Arsenal": "500-dark/359"`. Si esa versión no existe, usa `500/359`.

## Jugadores

Los tiros y los tiros a puerta de cada jugador están en tres lugares: la pestaña **Jugadores** de un partido o de un equipo, y el buscador en **Rachas → Jugadores**. Al tocar a uno salen sus gráficas, con filtros por sede, torneo y cantidad de partidos.

Se piden a ESPN desde el teléfono y solo al abrir esas pantallas:

| Qué | Peticiones | Se guarda |
|---|---|---|
| Los jugadores de un equipo | 1 | 6 horas |
| El historial de un jugador, con liga, copas y selección | 1 por temporada; la pasada, solo si hace falta | 3 horas; la pasada, 30 días |
| Si jugó un partido que sale todo en cero | 1 por partido, una sola vez | Con su historial |
| Una búsqueda | 1 | 24 horas |

- **Partidos en la banca:** ESPN los pone en el historial con todo en cero. La app comprueba cada uno y no los cuenta.
- **Minutos:** ESPN no los da en el historial, así que entrar de cambio cuenta como un partido.
- **No es un pronóstico:** son cuentas de lo que ya pasó. El motor no usa datos de jugadores.
- **Cuota justa:** suma un acierto y un fallo a lo que pasó, (veces + 1) / (partidos + 2). Así 10 de 10 da 1.09 y no 1.00, que diría que es seguro. No sale hasta saber si jugó en todos los partidos que se cuentan.
- **No es un servicio oficial:** si deja de responder, esas pantallas lo avisan y el resto de la app sigue igual.

## Rachas y mercados

- **Los que juegan:** Rachas abre solo con los equipos que tienen un próximo partido publicado que cuenta para esa racha. Con "Todos los equipos" salen las demás.
- **Marcas en Mercados:** en un partido terminado, ✓ o ✗ dice si se dio el lado que la app veía más probable, con la misma cuenta que Aciertos.

## Gráficas

Están en la pestaña **Gráficas** de cada partido y de cada equipo. Se elige el dato (goles, 1.ª mitad, corners, amarillas, tiros o tiros a puerta), si cuenta el del partido, el del equipo o el del rival, y cuántos partidos: de los últimos 5 hasta tres temporadas. La media de la liga cuenta las mismas temporadas que se están viendo. La línea se mueve con el control y todo se recalcula al arrastrar.

Las dos temporadas anteriores van en un archivo por liga, `anteriores-E0.json` y así, que se baja solo al abrir una gráfica. De un equipo que subió o bajó trae también lo que jugó en la otra división, si es de una de las once ligas.

| Gráfica | Qué responde |
|---|---|
| Partido a partido | Cuántas veces pasó de la línea, contra quién y si viene en racha |
| Qué tan seguido se pasa de cada línea | Todas las líneas a la vez: los equipos, la app y la liga |
| Probabilidad de cada cantidad | Cuántos goles, corners o amarillas espera la app |
| Cómo vienen | Media de 5 partidos (de 10 si se ven más de 30), del dato elegido y de puntos: si suben o bajan |
| Frente a su liga | En qué puesto está cada equipo en diez datos |
| Cara a cara | Los cruces de liga de las últimas tres temporadas. En la computadora no sale si "Entre ellos" ya los muestra todos |
| Últimos partidos y Entre ellos (en Resumen) | Los cinco más recientes de cada equipo y sus últimos cruces. En el teléfono se ve uno a la vez, con tres botones |
| Tablero de marcadores (en Resumen) | Probabilidad de cada marcador, con el color de quien gana |
| Dicho contra cumplido (en Aciertos) | Si los porcentajes de la app se cumplen, con el margen que explica el azar |
| Cómo fue cambiando (en cada escenario y en tus picks) | Lo que se dio y lo que decía la app, partido a partido |
| Cómo vas (en tus picks) | Lo que llevas ganado o perdido |

Desde un equipo se puede comparar con cualquier otro de su liga. Los tiros son solo historial: la app no los pronostica. Tampoco da corners ni amarillas por equipo, porque al compararlos con unos 840 partidos de esta temporada se desviaron más de 3 puntos.

Si cambias una fórmula o constante de `matriz()`, `mas_de()` o `CONTEOS` en el motor, cámbiala también en `modelo.js`.

## Estilo

Sigue el de la app Android ("Mesa de análisis"). Es oscura siempre, aunque el teléfono esté en modo claro.

- **Naranja:** solo para navegar y actuar, nunca para un dato.
- **Azul y ámbar:** el local y la visita. El empate va en gris, y lo que da la app, en blanco.
- **Verde y rojo:** si algo se dio o no, siempre con ✓ o ✗. La raya verde de un escenario dice que hay partidos que lo cumplen.
- **Cifras:** siempre en IBM Plex Mono, para comparar columnas de un vistazo.

## Qué cambia respecto a la guía

El código parte de los anexos, con estas correcciones:

- **Ejecuciones perdidas:** el motor reconstruye cualquier partido terminado que no tenga pronóstico, no solo en la primera ejecución. Antes, esos partidos quedaban fuera del historial.
- **Límites exactos:** un partido con 58% ahora cumple "58% o más". Antes fallaba por el redondeo de JavaScript.
- **Más mercados en los escenarios:** se puede buscar "marca el local", "marca la visita" y doble oportunidad. Los dos primeros hacían fallar el código.
- **Rachas en casa y fuera:** `rachas.json` trae todos los partidos de la temporada en `ultimos`, no solo diez. También trae lo de cada equipo por separado y los tiros, para las gráficas.
- **Cruces repetidos:** en Escocia y en Bélgica un equipo recibe al mismo rival más de una vez por temporada. El id del segundo partido termina en `-2`; sin eso, borraba el pronóstico del primero.
- **Primera apertura:** el service worker guarda también los datos, así que la app abre sin conexión desde la primera vez.
- **Partidos por día:** cada día es una pestaña, en vez de una sola lista larga. El detalle del partido también tiene pestañas en el teléfono; en la computadora se ve completo.
- **Push simultáneo:** la tarea hace `git pull --rebase` antes de subir el historial, para no fallar si subiste algo mientras corría.
