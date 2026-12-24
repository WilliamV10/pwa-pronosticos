# Guía de la PWA de pronósticos de fútbol

Cómo construir una PWA que muestra probabilidades de partidos, busca los que cumplen un escenario y sigue las rachas de cada equipo, sin pagar servidor ni APIs. Los anexos traen el código de las partes delicadas.

Versión del 22 de diciembre de 2026.

## 1. Qué hace y qué no

Para cada partido próximo de Premier League, LaLiga, Serie A, Bundesliga, Ligue 1 y Eredivisie, la app muestra:

- 1X2 y doble oportunidad
- Más o menos de 1.5, 2.5 y 3.5 goles, y de 0.5 y 1.5 en la primera mitad
- Ambos marcan, si cada equipo marca y los tres marcadores más probables
- Más o menos de 8.5, 9.5 y 10.5 corners
- Más o menos de 3.5, 4.5 y 5.5 amarillas

Y tiene dos herramientas para buscar partidos:

- **Escenarios.** Eliges lo que buscas, como ambos marcan, empate o gana el local, y la app lista los partidos que cumplen las condiciones.
- **Rachas.** Cuántos partidos seguidos lleva un equipo marcando, ganando o con ambos marcan, al estilo de [Adam Choi](https://www.adamchoi.co.uk/).

También lleva la cuenta de cuántas veces acierta.

**No marca apuestas "con valor".** En la prueba, apostar donde un modelo propio veía 5% de ventaja perdió 14.2% de lo apostado. Apostar a todo a ciegas perdió 6.6%. Comparar una casa contra el promedio de las demás tampoco dio una ganancia comprobable.

## 2. Qué tan bien acierta

El programa del Anexo A se corrió sobre 7,067 partidos, de agosto de 2023 al 21 de diciembre de 2026. Cada pronóstico usó solo datos anteriores a ese partido, y los parámetros se ajustaron con temporadas previas (2019/20 a 2022/23). En corners y amarillas fueron unos 6,850, porque se omiten los equipos con poco historial.

| Mercado | Elegir siempre lo más común | La app |
|---|---|---|
| 1X2 | 43.3% | 54.2% |
| Más/menos 2.5 goles | 55.8% | 59.8% |
| Ambos marcan | 55.2% | 56.7% |
| Más/menos 9.5 corners | 54.2% | 56.0% |
| Más/menos 3.5 amarillas | 57.7% | 61.3% |

La mejora es pequeña en ambos marcan y en corners, porque son mercados difíciles de predecir. Lo que sí se sostiene es el porcentaje: lo que la app dice se cumple más o menos con esa frecuencia.

| Cuando la app dice | 1X2 | 2.5 goles | Ambos marcan | 9.5 corners | 3.5 amarillas |
|---|---|---|---|---|---|
| 50–59% | 54.2% | 55.8% | 54.2% | 54.6% | 56.4% |
| 60–69% | 64.0% | 64.0% | 64.1% | 61.9% | 64.6% |
| 70–79% | 75.9% | 71.9% | 66.7%* | 74.1%* | 72.4% |
| 80–89% | 85.3% | 85.9%* | – | – | 81.5%* |

\* Menos de 100 partidos: tómalo como aproximado.

## 3. Cómo funciona

```
football-data.co.uk     archivos CSV gratuitos
        │
        ▼
GitHub Actions          cada 4 horas baja los CSV y calcula
        │
        ▼
GitHub Pages            publica la app y sus archivos JSON
        │
        ▼
PWA en tu teléfono      lee los JSON y busca tus escenarios
```

| Decisión | Motivo |
|---|---|
| GitHub Actions y GitHub Pages | Son [gratis en repositorios públicos](https://docs.github.com/en/billing/concepts/product-billing/github-actions) y no hay servidor que mantener. |
| Calcular en GitHub, no en el teléfono | Para abrir la app, el teléfono baja dos archivos de unos 200 KB en total. |
| Archivos JSON, sin base de datos | Son unos 50 partidos por fin de semana. Supabase no hace falta. |
| PWA, no APK | Desde enero de 2027, Android pedirá [pasos extra](https://www.androidcentral.com/apps-software/google-play-store/androids-sideloading-freedom-is-about-to-get-a-lot-more-complicated-worldwide) para instalar apps de desarrolladores no registrados. |
| 1X2 y goles sacados de las cuotas | Un modelo propio con goles, tiros y Elo casi no las mejoró. |
| Corners y amarillas con modelo propio | Los CSV no traen cuotas de esos mercados. |

Si prefieres seguir con tu app Android, puede leer los mismos JSON. Solo cambia la pantalla.

## 4. Datos

| Archivo | Dirección |
|---|---|
| Temporada de una liga | `https://www.football-data.co.uk/mmz4281/2627/SP1.csv` |
| Próximos partidos con cuotas | `https://www.football-data.co.uk/fixtures.csv` |

`2627` es la temporada 2026/27. Las seis ligas son `E0` (Premier League), `SP1` (LaLiga), `I1` (Serie A), `D1` (Bundesliga), `F1` (Ligue 1) y `N1` (Eredivisie).

**Columnas que usa el programa**

| Columna | Qué es |
|---|---|
| `Date`, `Time` | Fecha (día/mes/año) y hora del Reino Unido |
| `HomeTeam`, `AwayTeam` | Equipos |
| `FTHG`, `FTAG`, `HTHG`, `HTAG` | Goles al final y al descanso |
| `HC`, `AC`, `HY`, `AY` | Corners y amarillas |
| `AvgH`, `AvgD`, `AvgA` | Cuota promedio de 1, X y 2 |
| `Avg>2.5`, `Avg<2.5` | Cuota promedio de más y menos de 2.5 goles |

Los CSV también traen tiros, faltas, rojas y, desde 2026/27, xG (`HxG`, `AxG`). El programa todavía no los usa.

**Cuándo llegan** (visto entre el 31 de octubre y el 22 de diciembre de 2026)

- Partidos del fin de semana con cuotas: el viernes, entre la mañana y la noche de El Salvador.
- Partidos de entre semana: el martes.
- Resultados del fin de semana: entre lunes y martes.

**Cuidados**

- **Hora:** conviértela del Reino Unido a UTC y deja que el teléfono muestre la local. Para comprobarlo: Getafe–Rayo del 19/10/2026 aparece a las 20:00, que era la 1:00 p.m. en El Salvador.
- **Errores sueltos:** Utrecht–Go Ahead Eagles (8/9/2026) trae una cuota de −0.25, y Betis–Getafe (17/9/2026) trae 0-0 en amarillas cuando fue 1-5. El programa descarta las cuotas imposibles; el segundo tipo de error no lo detecta.
- **Nombres:** el sitio escribe "Vallecano", "Ath Bilbao" o "Man United". Guarda en `equipos.json` el nombre que quieras mostrar.

## 5. Cálculo

1. **Quitar el margen de la casa.** Cada cuota se convierte en 1 ÷ cuota y todas se elevan al mismo exponente hasta que sumen 1.
2. **Sacar los goles esperados.** Se buscan los goles de cada equipo que reproducen lo que dicen las cuotas de 1X2 y de más de 2.5.
3. **Armar la tabla de marcadores.** Va de 0-0 a 10-10, con Poisson y la corrección de Dixon-Coles (rho = −0.10). Al sumar casillas salen ambos marcan, si cada equipo marca, más de 1.5 y los demás mercados de goles.
4. **Primera mitad.** Se toma el 44.7% de los goles esperados.
5. **Corners y amarillas.** Se multiplica el ritmo de un equipo por lo que concede el rival, con más peso a lo reciente. Después se ajusta con las cuotas: el favorito saca más corners y los partidos parejos traen más amarillas.
6. **No publicar sin datos.** Sin cuotas válidas no hay pronóstico. Si un equipo tiene poco historial, como un recién ascendido, se omiten corners y amarillas.
7. **Congelar al empezar.** El pronóstico se actualiza hasta la hora del partido y después ya no cambia. Sin esta regla, la pantalla de aciertos no sería honesta.

## 6. Escenarios

Un escenario es una lista de condiciones. La app revisa los partidos próximos y muestra los que las cumplen todas.

Por ejemplo, "Ambos marcan" pide tres cosas:

1. La app da 60% o más a ambos marcan.
2. El local marcó en 70% o más de sus partidos en casa.
3. La visita marcó en 70% o más de sus partidos fuera.

El viernes 18 de diciembre lo cumplían 14 partidos, y ambos marcaron en 8. Así se vería uno de ellos:

```
Cambuur – Groningen            domingo 7:30 a.m.
✓ Ambos marcan, según la app    70%  (pide 60%)
✓ Cambuur marca en casa         88%  (pide 70%)
✓ Groningen marca fuera        100%  (pide 70%)
```

### Los ocho que trae la app

| Escenario | La app da | Los equipos |
|---|---|---|
| Ambos marcan | 60% o más | El local marca en casa y la visita marca fuera en 70% o más de sus partidos |
| Empate | 1 y 2 a 10 puntos o menos, y más de 2.5 en 48% o menos | Sin condición |
| Gana el local | 60% o más | El local gana 50% o más en casa y la visita pierde 40% o más fuera |
| Gana la visita | 55% o más | La visita gana 50% o más fuera y el local pierde 40% o más en casa |
| Más de 2.5 goles | 62% o más | Pasa en 50% o más de los partidos del local en casa y de la visita fuera |
| Menos de 2.5 goles | Más de 2.5 en 42% o menos | Más de 2.5 en 50% o menos, igual en casa y fuera |
| Más de 9.5 corners | 58% o más | Pasa en 50% o más de todos los partidos de cada uno |
| Más de 3.5 amarillas | 62% o más | Pasa en 50% o más de todos los partidos de cada uno |

### Cómo les fue

Son los mismos 7,067 partidos de la sección 2. La última columna quita la condición de la app y deja solo las de los equipos.

| Escenario | Partidos | Se dio | La app decía | Sin la app |
|---|---|---|---|---|
| Ambos marcan | 633 | 66.8% | 64.5% | 59.9% |
| Empate | 529 | 33.1% | 30.1% | 25.8%* |
| Gana el local | 686 | 71.0% | 73.5% | 60.1% |
| Gana la visita | 161 | 70.2% | 67.9% | 58.5% |
| Más de 2.5 goles | 839 | 69.8% | 68.9% | 59.2% |
| Menos de 2.5 goles | 264 | 61.0% | 62.4% | 52.4% |
| Más de 9.5 corners | 766 | 60.4% | 62.7% | 55.1% |
| Más de 3.5 amarillas | 1,367 | 68.3% | 68.5% | 60.9% |

\* Como el empate no tiene condición de equipos, aquí se usó "los dos empatan 35% o más de sus partidos".

- **La probabilidad de la app va siempre primero.** Sin ella, todos los escenarios bajan entre 5 y 12 puntos.
- **Las condiciones de los equipos acortan la lista, pero no suben la puntería.** Lo que se dio queda a unos 3 puntos, o menos, de lo que la app ya decía.
- **El empate es el más difícil.** Su escenario falla en 2 de cada 3 partidos.

### Escenarios propios

Una condición tiene un dato, un signo (`>=` o `<=`) y un límite. Se puede usar cualquiera de estos datos:

| Dato | Ejemplo | Cómo se escribe |
|---|---|---|
| Probabilidad de la app | Más de 1.5 goles en 80% o más | `["p.mas15", ">=", 80]` |
| Distancia entre el 1 y el 2 | 10 puntos o menos | `["p.diferencia", "<=", 10]` |
| Con qué frecuencia le pasa a un equipo | La visita recibe gol en 70% o más de sus partidos fuera | `["visita.sede.recibe", ">=", 70]` |
| Racha de un equipo | El local lleva 3 o más ganando | `["local.todos.gana.racha", ">=", 3]` |

`sede` cuenta los partidos del local en casa y los de la visita fuera. `todos` cuenta la temporada completa.

- **Se crean en el teléfono.** La app los guarda en `localStorage`, así que se pierden si borras los datos del navegador.
- **Mínimo de 5 partidos.** Si un equipo tiene menos en esa vista, la condición no se cumple. Por eso los escenarios de casa y fuera empiezan a dar partidos a fines de octubre.
- **Cada uno muestra su historial.** Cuántos partidos terminados lo cumplieron, en cuántos se dio y qué decía la app. Con menos de 100, la pantalla pone "pocos datos".
- **No muevas los límites hasta que el historial se vea bien.** Con pocos partidos siempre aparece alguna combinación que acertó por suerte.

## 7. Rachas

Una racha es cuántos partidos seguidos lleva un equipo haciendo lo mismo. La lista la muestra como una frase, con el próximo partido al lado. Estas son reales, del 18 de diciembre:

| Equipo | Racha | Próximo partido | La app daba |
|---|---|---|---|
| Racing de Santander | 16 seguidos recibiendo gol (16 de 16) | Sevilla, fuera | 90% |
| Espanyol | 15 seguidos con más de 3.5 amarillas (15 de 16) | Valencia, fuera | 75% |
| Groningen | 9 seguidos con ambos marcan (15 de 16) | Cambuur, fuera | 70% |
| Real Sociedad | 7 seguidos fuera con ambos marcan (7 de 8) | Barcelona, fuera | 61% |

Esa jornada siguieron las tres primeras. La Real Sociedad perdió 3-0 y cortó la suya.

### Qué se cuenta

| Grupo | Rachas |
|---|---|
| Resultado | Gana, empata, pierde, invicto, sin ganar, sin empatar |
| Goles del equipo | Marca, sin marcar, recibe gol, portería a cero |
| Goles del partido | Ambos marcan o no, más o menos de 1.5, 2.5 y 3.5, gol en la primera mitad |
| Otros | Más o menos de 9.5 corners, más o menos de 3.5 amarillas |

- **Tres vistas.** Cada racha se cuenta en todos los partidos, solo en casa y solo fuera.
- **Solo la liga y la temporada en curso.** En agosto todas empiezan de cero.
- **Se guardan con signo.** `"ambos": [15, 9]` son 15 veces en la temporada y 9 seguidas. `"ambos": [4, -5]` son 4 veces y 5 partidos seguidos sin que pase. Así, "sin ganar" es la racha negativa de `gana`, "invicto" es la de `pierde` y "portería a cero" es la de `recibe`.
- **Un error del CSV puede cortar una racha.** Getafe aparece con 15 de 16 partidos de más de 3.5 amarillas por el 0-0 equivocado de Betis–Getafe. En realidad fueron 16 de 16.

### Cuadro verde y rojo

Al tocar un equipo se abren sus últimos 10 partidos, con una casilla por partido. Es verde con ✓ si se dio el mercado elegido y roja con ✗ si no. La marca ayuda a quien no distingue bien los colores.

```
Groningen · ambos marcan · últimos 10
✗ ✓ ✓ ✓ ✓ ✓ ✓ ✓ ✓ ✓     9 seguidos
```

### ¿Sirven para predecir?

En los mismos 7,067 partidos, esto pasó en el partido siguiente a cada racha:

| Racha que traía el equipo | Veces | Siguiente partido | Se dio | La app ya decía | Promedio de siempre |
|---|---|---|---|---|---|
| 5 o más con ambos marcan | 666 | Ambos marcan | 59.0% | 57.4% | 55.8% |
| 5 o más con más de 2.5 | 749 | Más de 2.5 | 61.8% | 62.6% | 55.4% |
| 8 o más marcando | 1,534 | Marca | 82.6% | 82.0% | 75.0% |
| 5 o más ganando | 289 | Gana | 62.6% | 60.6% | 37.3% |
| 5 o más sin ganar | 1,730 | Gana | 26.8% | 27.7% | 37.3% |
| 10 o más sin empatar | 522 | Empata | 24.3% | 22.3% | 25.3% |

- **La racha dice algo, pero la app ya lo incluye.** Entre las dos columnas hay unos 2 puntos, o menos.
- **"Ya le toca" no se cumple.** Tras 10 partidos sin empatar, el empate llega casi con la misma frecuencia de siempre.
- **Por eso la racha nunca va sola.** La pantalla pone a su lado el porcentaje de la app.

## 8. Archivos JSON

**`pronosticos.json`** es el principal. Este es un partido real, calculado el viernes 18 de diciembre:

```json
{
  "generado": "2026-12-18T15:10Z",
  "partidos": [
    {
      "id": "SP1-2627-Ath Bilbao-Betis",
      "liga": "SP1",
      "inicio": "2026-12-21T20:00Z",
      "local": "Ath Bilbao",
      "visita": "Betis",
      "p": {
        "1": 0.502, "X": 0.247, "2": 0.252,
        "ambos": 0.587, "marca_local": 0.828, "marca_visita": 0.696,
        "mas15": 0.804, "mas25": 0.566, "mas35": 0.342,
        "mitad05": 0.733, "mitad15": 0.38,
        "corners85": 0.686, "corners95": 0.571, "corners105": 0.455,
        "amarillas35": 0.612, "amarillas45": 0.418, "amarillas55": 0.253
      },
      "esperados": { "goles": [1.76, 1.19], "corners": [6.4, 3.9], "amarillas": [2.2, 2.1] },
      "marcadores": [["1-1", 0.12], ["2-1", 0.096], ["1-0", 0.081]],
      "real": null
    }
  ]
}
```

- `corners95` es la probabilidad de más de 9.5 corners. La de menos de 9.5 es 1 menos ese número.
- La doble oportunidad 1X es `p["1"] + p["X"]`.
- Si falta un mercado en `p`, la app muestra "sin datos".

Cada partido trae además `hechos`, que es lo que leen los escenarios. Para el local y la visita da el número de partidos (`n`) y, por cada evento, las veces y la racha:

```
"hechos": {
  "local":  { "todos": { "n": 16, "gana": [6, -2], "ambos": [8, 3], ... }, "sede": { ... } },
  "visita": { "todos": { "n": 16, "gana": [9, -1], "ambos": [9, 2], ... }, "sede": { ... } }
}
```

**`rachas.json`** trae los 114 equipos, cada uno con `todos`, `casa`, `fuera` y `ultimos`. Cada fila de `ultimos` es fecha, rival, sede, goles a favor, goles en contra, goles de la primera mitad, corners y amarillas:

```
["2026-12-13", "Feyenoord", "casa", 6, 5, 5, 10, 4]
```

**`historial.json`** guarda todos los pronósticos y, cuando el partido termina, llena `real` con goles, goles al descanso, corners y amarillas. La primera ejecución reconstruye la temporada en curso, con solo datos anteriores a cada día, y marca esos partidos con `"reconstruido": true`. Así Escenarios y Aciertos no arrancan vacíos. Pesa unos 1.3 MB, así que cárgalo solo al abrir esas pantallas.

**`aciertos.json`** resume el historial: cuántos partidos hay, cuántos son reconstruidos y una fila por mercado y tramo. Por ejemplo, `{"mercado": "ambos", "desde": 60, "n": 352, "dicho": 63.9, "cumplido": 63.6}`.

**`escenarios.json`** es el único que escribes tú. Trae los ocho escenarios de la sección 6 (Anexo E).

## 9. Pantallas

1. **Partidos.** Es la de inicio. Agrupa por día y filtra por liga. Cada tarjeta muestra hora, equipos, 1X2, más de 2.5, ambos marcan y más de 9.5 corners.
2. **Detalle.** Se abre al tocar un partido. Muestra todos los mercados con su porcentaje y su cuota justa (1 ÷ probabilidad), lo esperado por equipo, los marcadores probables y las rachas de los dos equipos, lado a lado.
3. **Escenarios.** Arriba, los ocho escenarios y los tuyos, con cuántos partidos cumplen cada uno. Al elegir uno salen su historial y sus partidos, con el valor de cada condición. Un botón crea uno nuevo.
4. **Rachas.** Filtros de mercado, vista (todos, casa o fuera), liga y mínimo de partidos seguidos, que empieza en 5. La lista va de la racha más larga a la más corta.
5. **Ranking.** Eliges un mercado y ordena los partidos de todas las ligas, del más probable al menos.
6. **Aciertos.** Compara, por mercado y tramo, lo que la app dijo con lo que pasó. Indica con cuántos partidos y cuántos de ellos son reconstruidos.

**Reglas de la pantalla**

- Muestra siempre la hora de `generado`. Si tiene más de 24 horas, avisa que los datos están viejos.
- Cuando no haya partidos, di "Los próximos partidos salen el viernes". De lunes a viernes es normal.
- Marca "pocos datos" en todo porcentaje que salga de menos de 100 partidos.
- No uses palabras como "segura", "fija", "valor" o "ya le toca".

## 10. Requisitos de la PWA

- **Sin framework.** HTML, CSS y JavaScript bastan para leer unos JSON.
- **Rutas relativas.** GitHub Pages publica en `/nombre-del-repo/`, así que una ruta que empiece con `/` falla. Usa `./` y `datos/pronosticos.json`.
- **Módulos.** Carga la app con `<script type="module" src="app.js"></script>`. Así puede importar el Anexo D:

```
import { cumple, revisar, historialDe } from "./escenarios.js";

const lista = partidos.filter(p => cumple(p, escenario));
const { n, cumplido, dicho } = historialDe(Object.values(historial), escenario);
```

- **Service worker.** Copia el Anexo C como `sw.js` y regístralo con `navigator.serviceWorker.register("sw.js")`. Primero busca en la red; sin conexión, usa lo último guardado.
- **Manifiesto.** `manifest.webmanifest` necesita `name`, `short_name`, `start_url` y `scope` en `"./"`, `display` en `"standalone"`, e íconos PNG de 192 y 512 píxeles.
- **Hora local.** `new Date(partido.inicio)` ya la convierte a la zona del teléfono.

```
repositorio/
├─ .github/workflows/pronosticos.yml    Anexo B
├─ motor/pronosticar.py                 Anexo A
└─ public/
   ├─ index.html
   ├─ app.js
   ├─ estilos.css
   ├─ sw.js                             Anexo C
   ├─ escenarios.js                     Anexo D
   ├─ escenarios.json                   Anexo E
   ├─ manifest.webmanifest
   ├─ equipos.json
   ├─ iconos/
   └─ datos/                            la escribe el programa
```

## 11. Plan por fases

**Fase 1. Datos y cálculo**

1. Crea un repositorio público en GitHub con la rama `main`.
2. En Settings → Pages, elige "GitHub Actions" como origen.
3. Sube los archivos de los anexos A y B.
4. En la pestaña Actions, abre "pronosticos" y ejecútalo a mano.

*Lista cuando* `https://TU-USUARIO.github.io/TU-REPO/datos/pronosticos.json` abre en el navegador. Pruébalo un viernes por la noche para que traiga partidos.

**Fase 2. App básica.** Pantallas de Partidos y Detalle, manifiesto y service worker.

*Lista cuando* se instala en Android, abre en modo avión con los últimos datos y las horas coinciden con las de tu zona.

**Fase 3. Escenarios.** Los ocho de la app, su historial y el creador de escenarios propios.

*Lista cuando* al abrir "Ambos marcan" cada partido enseña sus tres condiciones con ✓, y un escenario creado por ti sigue ahí después de cerrar la app.

**Fase 4. Rachas.** Lista con filtros y cuadro verde y rojo por equipo.

*Lista cuando* cuentas a mano los últimos partidos de un equipo y la racha coincide.

**Fase 5. Ranking y Aciertos.** Las dos se arman con archivos que ya existen.

*Lista cuando* "ambos marcan" ordena por `p.ambos` de mayor a menor y, el martes siguiente a una jornada, cada partido terminado tiene su resultado en `historial.json`.

**Fase 6. Extras.** Solo si las anteriores ya funcionan:

- **Más ligas.** Estas traen las mismas columnas: `E1`, `E2`, `E3`, `SC0`, `D2`, `I2`, `SP2`, `F2`, `B1`, `P1`, `T1` y `G1`. Agrega el código en `LIGAS` (Anexo A) y en la lista del Anexo B.
- **Tiros a puerta por jugador, copas europeas y partidos antes del viernes.** Habría que leerlos de ESPN, que no pide clave pero tampoco es una API oficial. Las direcciones son `https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard?dates=20261220` y `.../esp.1/summary?event=ID`. Empieza por comprobar que responden.
- **Árbitro.** Viene en las ligas inglesas y en la escocesa, y podría mejorar las amarillas.

Cualquier mercado nuevo pasa antes por la misma prueba de la sección 2. Si no le gana a "elegir siempre lo más común", no se publica.

## 12. Límites y mantenimiento

- **Lo que no traen estos CSV:** jugadores, corners o tarjetas por mitad y copas europeas. Noruega solo tiene resultados y cuotas 1X2 de cierre.
- **Ejecuciones perdidas.** GitHub puede retrasar o saltarse una tarea programada. Por eso corre seis veces al día y también se puede lanzar a mano.
- **Pausa de verano.** GitHub [apaga las tareas programadas](https://docs.github.com/en/actions/reference/usage-limits-billing-and-administration) tras 60 días sin actividad en el repositorio. Revísala en agosto, en la pestaña Actions.
- **Temporada nueva.** `historial.json` crece hasta unos 3 MB por temporada. En agosto, cámbiale el nombre al viejo y el programa empieza otro.
- **Si el sitio cambia sus archivos,** la tarea falla y la app sigue mostrando los últimos JSON, con su hora.
- **Reajuste.** Si un tramo con más de 400 partidos se aleja más de 5 puntos de lo que dice, prueba otros valores de `CONTEOS`, `RHO` y `PRIMERA_MITAD` con temporadas pasadas y compruébalos con la más reciente.
- **Uso personal.** Esta guía no revisó las condiciones de football-data.co.uk. Léelas antes de abrir la app a más gente.

## 13. Qué está probado y qué no

| Parte | Estado |
|---|---|
| Programa de cálculo | Probado con 7,067 partidos y con la jornada del 18 al 21 de diciembre: 48 pronósticos el viernes y 48 resultados cargados después. |
| Escenarios y rachas | Probados con los mismos 7,067 partidos. En Chrome, el Anexo D dio las mismas listas que fuera del navegador. |
| Service worker y manifiesto | Probados en Chrome: se puede instalar, toma los datos nuevos y abre sin conexión. |
| Paso de descarga | Probado contra una copia local con las mismas rutas. Falta probarlo contra el sitio real; [otro proyecto](https://github.com/maparan1903-bit/futbol-veri-deposu) ya baja esos archivos así desde GitHub. |
| Tarea de GitHub | Revisada con un validador (actionlint), sin errores. Falta correrla en GitHub. |
| Pantallas | Sin construir. |
| ESPN | Sin probar. |

## Anexo A. `motor/pronosticar.py`

```python
"""Lee los CSV ya descargados, calcula los pronósticos y escribe los JSON de la PWA."""
import json, math, os
from datetime import datetime, timezone
from io import StringIO
from pathlib import Path

import numpy as np
import pandas as pd

LIGAS = ["E0", "SP1", "I1", "D1", "F1", "N1"]
CSV, SALIDA = Path(os.environ.get("CSV", "csv")), Path(os.environ.get("SALIDA", "public/datos"))
CUOTAS = ["AvgH", "AvgD", "AvgA", "Avg>2.5", "Avg<2.5"]
REAL = ["FTHG", "FTAG", "HTHG", "HTAG", "HC", "AC", "HY", "AY"]
RHO, PRIMERA_MITAD = -0.10, 0.447
# columnas, vida media (días), encogimiento, dispersión, (local, visita), (ventaja, ventaja², goles), líneas
CONTEOS = {
    "corners":   (["HC", "AC"], 150, 200, 0.015, (-0.047, 0.038), (0.152, -0.016, 0.045), (8.5, 9.5, 10.5)),
    "amarillas": (["HY", "AY"], 90, 50, 0.0, (0.043, 0.008), (-0.068, -0.052, 0.033), (3.5, 4.5, 5.5)),
}
SUMA = np.add.outer(np.arange(11), np.arange(11))
# Lo que se cuenta en rachas y escenarios. f, c = goles a favor y en contra; m = goles de la
# primera mitad; k = corners; a = amarillas (los tres últimos, de los dos equipos juntos)
EVENTOS = {
    "gana": lambda f, c, m, k, a: f > c, "empata": lambda f, c, m, k, a: f == c,
    "pierde": lambda f, c, m, k, a: f < c, "marca": lambda f, c, m, k, a: f > 0,
    "recibe": lambda f, c, m, k, a: c > 0, "ambos": lambda f, c, m, k, a: min(f, c) > 0,
    "mas15": lambda f, c, m, k, a: f + c > 1, "mas25": lambda f, c, m, k, a: f + c > 2,
    "mas35": lambda f, c, m, k, a: f + c > 3, "mitad05": lambda f, c, m, k, a: m > 0,
    "corners95": lambda f, c, m, k, a: k > 9, "amarillas35": lambda f, c, m, k, a: a > 3,
}


def leer(ruta):
    crudo = ruta.read_bytes()
    try:
        texto = crudo.decode("utf-8-sig")
    except UnicodeDecodeError:
        texto = crudo.decode("latin-1")
    df = pd.read_csv(StringIO(texto), on_bad_lines="skip").dropna(subset=["HomeTeam", "AwayTeam"])
    df = df[df.columns.intersection(["Div", "Date", "Time", "HomeTeam", "AwayTeam"] + CUOTAS + REAL)].copy()
    hora = pd.to_datetime(df["Date"] + " " + df["Time"].fillna("15:00"), dayfirst=True, format="mixed")
    df["inicio"] = hora.dt.tz_localize("Europe/London").dt.tz_convert("UTC")
    return df


def sin_margen(cuotas):
    """Probabilidades que suman 1 (método de la potencia)."""
    q, bajo, alto = 1 / np.asarray(cuotas, float), 0.5, 3.0
    for _ in range(60):
        k = (bajo + alto) / 2
        bajo, alto = (k, alto) if (q ** k).sum() > 1 else (bajo, k)
    return q ** k


def matriz(gl, gv):
    """Probabilidad de cada marcador: fila = goles del local, columna = goles de la visita."""
    i = np.arange(11)
    fac = np.array([math.factorial(x) for x in i], float)
    m = np.outer(np.exp(-gl) * gl ** i / fac, np.exp(-gv) * gv ** i / fac)
    m[0, 0] *= 1 - gl * gv * RHO
    m[0, 1] *= 1 + gl * RHO
    m[1, 0] *= 1 + gv * RHO
    m[1, 1] *= 1 - RHO
    return m / m.sum()


def goles_esperados(p1, p2, mas25):
    """Goles de cada equipo que reproducen las probabilidades de las cuotas."""
    def error(v):
        m = matriz(*np.exp(v))
        return np.array([np.tril(m, -1).sum() - np.triu(m, 1).sum() - (p1 - p2), m[SUMA > 2].sum() - mas25])
    v = np.log([1.5, 1.2])
    for _ in range(20):
        e = error(v)
        J = np.column_stack([(error(v + h) - e) / 1e-4 for h in np.eye(2) * 1e-4])
        v = np.clip(v - np.clip(np.linalg.solve(J, e), -0.5, 0.5), -3, 2)
    return np.exp(v)


def ritmos(df, cols, ahora, vida, k):
    """Ritmo de cada equipo a favor (A) y en contra (D); lo reciente pesa más."""
    x = df.dropna(subset=cols)
    w = 0.5 ** ((ahora - x["inicio"]).dt.total_seconds().to_numpy() / 86400 / vida)
    eq = {e: i for i, e in enumerate(sorted(set(x["HomeTeam"]) | set(x["AwayTeam"])))}
    l, v = x["HomeTeam"].map(eq).to_numpy(), x["AwayTeam"].map(eq).to_numpy()
    yl, yv = (x[c].to_numpy(float) for c in cols)
    suma = lambda i, z: np.bincount(i, z, len(eq))
    A = D = np.ones(len(eq))
    for _ in range(40):
        ml = (w * yl).sum() / (w * A[l] * D[v]).sum()
        mv = (w * yv).sum() / (w * A[v] * D[l]).sum()
        A = (suma(l, w * yl) + suma(v, w * yv) + k) / (suma(l, w * ml * D[v]) + suma(v, w * mv * D[l]) + k)
        D = (suma(v, w * yl) + suma(l, w * yv) + k) / (suma(v, w * ml * A[l]) + suma(l, w * mv * A[v]) + k)
    return eq, A, D, ml, mv, suma(l, w) + suma(v, w)


def mas_de(mu, linea, disp=0.0):
    """P(total > línea): Poisson, o binomial negativa si disp > 0."""
    p, acum = (1 + disp * mu) ** (-1 / disp) if disp else math.exp(-mu), 0.0
    for x in range(int(linea) + 1):
        acum += p
        p *= (1 / disp + x) * disp * mu / (1 + disp * mu) / (x + 1) if disp else mu / (x + 1)
    return 1 - acum


def pronosticar(f, conteos):
    """Todos los mercados de un partido, o None si faltan cuotas válidas."""
    c = pd.to_numeric(f[CUOTAS], errors="coerce").to_numpy(float)
    if not (c > 1).all():
        return None
    p1, px, p2 = sin_margen(c[:3])
    gl, gv = goles_esperados(p1, p2, sin_margen(c[3:])[0])
    m, total, ventaja = matriz(gl, gv), gl + gv, gl - gv
    p = {"1": p1, "X": px, "2": p2, "ambos": m[1:, 1:].sum(),
         "marca_local": m[1:, :].sum(), "marca_visita": m[:, 1:].sum()}
    for n in (1, 2, 3):
        p[f"mas{n}5"] = m[SUMA > n].sum()
    for n in (0, 1):
        p[f"mitad{n}5"] = mas_de(total * PRIMERA_MITAD, n)
    esperados = {"goles": [round(gl, 2), round(gv, 2)]}
    for nombre, (_, _, _, disp, (a_l, a_v), (b1, b2, b3), lineas) in CONTEOS.items():
        eq, A, D, ml, mv, peso = conteos[nombre]
        l, v = eq.get(f["HomeTeam"]), eq.get(f["AwayTeam"])
        if l is None or v is None or min(peso[l], peso[v]) < 3:
            continue  # sin historial suficiente: mejor no publicar
        comun = b2 * ventaja ** 2 + b3 * math.log(total / 2.7)
        mu = [ml * A[l] * D[v] * math.exp(a_l + b1 * ventaja + comun),
              mv * A[v] * D[l] * math.exp(a_v - b1 * ventaja + comun)]
        esperados[nombre] = [round(x, 1) for x in mu]
        for linea in lineas:
            p[f"{nombre}{int(linea * 10)}"] = mas_de(sum(mu), linea, disp)
    top = np.argsort(m, axis=None)[::-1][:3]
    return {"p": {k: round(float(x), 3) for k, x in p.items()}, "esperados": esperados,
            "marcadores": [[f"{i // 11}-{i % 11}", round(float(m.flat[i]), 3)] for i in top]}


def por_equipo(df):
    """Partidos de cada equipo, del más viejo al más nuevo."""
    equipos = {}
    for _, f in df.dropna(subset=REAL).sort_values("inicio").iterrows():
        gl, gv, ml, mv, cl, cv, al, av = (int(x) for x in f[REAL])
        dia, resto = f["inicio"].strftime("%Y-%m-%d"), [ml + mv, cl + cv, al + av]
        equipos.setdefault(f["HomeTeam"], []).append([dia, f["AwayTeam"], "casa", gl, gv] + resto)
        equipos.setdefault(f["AwayTeam"], []).append([dia, f["HomeTeam"], "fuera", gv, gl] + resto)
    return equipos


def hechos(partidos, sede=None):
    """Por evento: [veces, racha]. Racha positiva: seguidos que se dio; negativa: seguidos que no."""
    partidos = [x for x in partidos if sede in (None, x[2])]
    r = {"n": len(partidos)}
    for nombre, se_dio in EVENTOS.items():
        s = [se_dio(*x[3:]) for x in partidos]
        racha = next((i for i, ok in enumerate(reversed(s)) if ok != s[-1]), len(s))
        r[nombre] = [sum(s), racha if s and s[-1] else -racha]
    return r


def registro(liga, f, conteos, equipos):
    """Pronóstico de un partido con lo que traen los dos equipos en la temporada."""
    r = pronosticar(f, conteos)
    if r is None:
        return None
    l, v = equipos.get(f["HomeTeam"], []), equipos.get(f["AwayTeam"], [])
    return {"liga": liga, "inicio": f["inicio"].strftime("%Y-%m-%dT%H:%MZ"),
            "local": f["HomeTeam"], "visita": f["AwayTeam"], **r,
            "hechos": {"local": {"todos": hechos(l), "sede": hechos(l, "casa")},
                       "visita": {"todos": hechos(v), "sede": hechos(v, "fuera")}},
            "real": None}


def resultado(f):
    """Lo que pasó en el partido, o None si al CSV le falta algo."""
    if f[REAL].isna().any():
        return None
    gl, gv, ml, mv, cl, cv, al, av = (int(x) for x in f[REAL])
    return {"goles": [gl, gv], "mitad": ml + mv, "corners": cl + cv, "amarillas": al + av}


def cumplio(k, r):
    """¿Se dio el mercado k con el resultado real r?"""
    l, v = r["goles"]
    if k in ("1", "X", "2"):
        return k == ("1" if l > v else "2" if v > l else "X")
    if k in ("ambos", "marca_local", "marca_visita"):
        return {"ambos": min(l, v), "marca_local": l, "marca_visita": v}[k] > 0
    nombre, linea = k.rstrip("0123456789"), int(k.lstrip("abcdefghijklmnopqrstuvwxyz")) / 10
    return {"mas": l + v, **r}[nombre] > linea


def aciertos(historial):
    """Por mercado y tramo: cuántas veces se cumplió lo que la app daba como más probable."""
    tramos = {}
    for h in (h for h in historial.values() if h["real"]):
        p, favorito = h["p"], max("1X2", key=lambda k: h["p"][k])
        casos = [("1X2", p[favorito], cumplio(favorito, h["real"]))]
        for k in p.keys() - {"1", "X", "2"}:
            si = p[k] >= 0.5
            casos.append((k, p[k] if si else 1 - p[k], cumplio(k, h["real"]) == si))
        for mercado, prob, ok in casos:
            t = tramos.setdefault((mercado, min(int(prob * 10), 9) * 10), [0, 0.0, 0])
            t[0] += 1
            t[1] += prob
            t[2] += ok
    return {"partidos": sum(1 for h in historial.values() if h["real"]),
            "reconstruidos": sum(1 for h in historial.values() if h["real"] and h.get("reconstruido")),
            "tramos": [{"mercado": m, "desde": d, "n": n, "dicho": round(100 * s / n, 1),
                        "cumplido": round(100 * c / n, 1)} for (m, d), (n, s, c) in sorted(tramos.items())]}


def main():
    ahora = pd.Timestamp(os.environ.get("AHORA") or datetime.now(timezone.utc)).tz_convert("UTC")
    a = ahora.year - (ahora.month < 7)
    temporadas = [f"{(a - i) % 100:02d}{(a - i + 1) % 100:02d}" for i in range(3)]
    SALIDA.mkdir(parents=True, exist_ok=True)
    ruta = SALIDA / "historial.json"
    historial = json.loads(ruta.read_text("utf-8")) if ruta.exists() else {}
    primera_vez, rachas, proximos = not historial, [], leer(CSV / "fixtures.csv")
    for liga in LIGAS:
        archivos = [(t, CSV / t / f"{liga}.csv") for t in temporadas]
        jugados = pd.concat([leer(r).assign(t=t) for t, r in archivos if r.exists()], ignore_index=True)
        jugados = jugados[jugados["FTHG"].notna() & (jugados["inicio"] < ahora)]
        actual = jugados[jugados["t"] == temporadas[0]]
        equipos = por_equipo(actual)
        clave = lambda f: f"{liga}-{temporadas[0]}-{f['HomeTeam']}-{f['AwayTeam']}"
        calcular = lambda df, hasta: {n: ritmos(df, c[0], hasta, c[1], c[2]) for n, c in CONTEOS.items()}
        if primera_vez:  # reconstruye la temporada en curso, solo con datos anteriores a cada día
            for dia, grupo in actual.groupby(actual["inicio"].dt.floor("D")):
                conteos = calcular(jugados[jugados["inicio"] < dia], dia)
                antes = {e: [x for x in xs if x[0] < f"{dia:%Y-%m-%d}"] for e, xs in equipos.items()}
                for _, f in grupo.iterrows():
                    r = registro(liga, f, conteos, antes)
                    if r:
                        historial[clave(f)] = {**r, "reconstruido": True}
        for _, f in actual.iterrows():
            h = historial.get(clave(f))
            if h:
                h["real"] = resultado(f) or h["real"]
        conteos = calcular(jugados, ahora)
        for _, f in proximos[(proximos["Div"] == liga) & (proximos["inicio"] > ahora)].iterrows():
            r = registro(liga, f, conteos, equipos)  # al empezar el partido queda congelado
            if r:
                historial[clave(f)] = r
        rachas += [{"liga": liga, "equipo": e, "todos": hechos(xs), "casa": hechos(xs, "casa"),
                    "fuera": hechos(xs, "fuera"), "ultimos": xs[-10:]} for e, xs in sorted(equipos.items())]
    escribir = lambda n, x: (SALIDA / n).write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")), "utf-8")
    generado = ahora.strftime("%Y-%m-%dT%H:%MZ")
    futuros = [{"id": k, **h} for k, h in historial.items() if pd.Timestamp(h["inicio"]) > ahora]
    escribir("historial.json", historial)
    futuros.sort(key=lambda h: (h["inicio"], h["id"]))
    escribir("pronosticos.json", {"generado": generado, "partidos": futuros})
    escribir("rachas.json", {"generado": generado, "equipos": rachas})
    escribir("aciertos.json", aciertos(historial))
    print(len(futuros), "partidos próximos,", sum(1 for h in historial.values() if h["real"]), "con resultado,",
          len(rachas), "equipos")


if __name__ == "__main__":
    main()
```

## Anexo B. `.github/workflows/pronosticos.yml`

El último bloque publica la app en la misma ejecución. Es necesario porque un commit hecho por la propia tarea [no actualiza GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

```yaml
name: pronosticos
on:
  schedule:
    - cron: "17 2,6,10,14,18,22 * * *"
      timezone: "America/El_Salvador"
  workflow_dispatch:
  push:
    branches: [main]
permissions:
  contents: write
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  publicar:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    environment:
      name: github-pages
      url: ${{ steps.pages.outputs.page_url }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.13"
      - run: pip install pandas==3.0.5 numpy==2.5.3
      - uses: actions/cache@v6
        with:
          path: csv
          key: csv-${{ github.run_id }}
          restore-keys: csv-
      - name: Bajar los CSV
        env:
          BASE: https://www.football-data.co.uk
        run: |
          set -eu
          a=$(date -u +%Y); if [ "$(date -u +%m)" -lt 7 ]; then a=$((a - 1)); fi
          bajar() {
            mkdir -p "$(dirname "$2")"
            curl -sfL --retry 3 --max-time 60 -o "$2.tmp" "$1"
            head -1 "$2.tmp" | grep -q HomeTeam && mv "$2.tmp" "$2"
          }
          for i in 0 1 2; do
            t=$(printf '%02d%02d' $(((a - i) % 100)) $(((a - i + 1) % 100)))
            for l in E0 SP1 I1 D1 F1 N1; do
              u="$BASE/mmz4281/$t/$l.csv"; f="csv/$t/$l.csv"
              if [ $i -eq 0 ]; then
                bajar "$u" "$f" || echo "::warning::sin datos nuevos de $t/$l"
              elif [ ! -s "$f" ]; then
                bajar "$u" "$f"
              fi
            done
          done
          bajar "$BASE/fixtures.csv" csv/fixtures.csv
      - run: python motor/pronosticar.py
      - name: Guardar el historial
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add public/datos/historial.json
          git diff --cached --quiet || { git commit -m "historial"; git push; }
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: public
      - id: pages
        uses: actions/deploy-pages@v5
```

## Anexo C. `public/sw.js`

La lista `APP` solo puede tener archivos que ya existan: si falta uno, el service worker no se instala. Cuando crees `estilos.css`, `equipos.json`, `escenarios.js` y `escenarios.json`, súmalos.

```js
const CACHE = "app-v1";
const APP = ["./", "app.js", "manifest.webmanifest"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

// Primero la red; sin conexión, lo último que se guardó.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) {
      const copia = r.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia)));
    }
    return r;
  }).catch(() => caches.match(e.request)));
});
```

## Anexo D. `public/escenarios.js`

```js
// Lee un dato del partido: "p.ambos" (%), "local.sede.marca" (% de veces),
// "visita.todos.ambos.racha" (partidos seguidos) o "p.diferencia" (% entre el 1 y el 2).
export function valor(partido, campo, minimo = 5) {
  const [quien, vista, evento, racha] = campo.split(".");
  if (campo === "p.diferencia") return 100 * Math.abs(partido.p["1"] - partido.p["2"]);
  if (quien === "p") return partido.p[vista] === undefined ? null : 100 * partido.p[vista];
  const h = partido.hechos[quien][vista];
  if (h.n < minimo) return null;
  return racha ? h[evento][1] : (100 * h[evento][0]) / h.n;
}

// Resultado de cada condición; si falta el dato, no se cumple.
export function revisar(partido, escenario) {
  return escenario.condiciones.map(([campo, signo, limite]) => {
    const v = valor(partido, campo, escenario.minimo);
    return { campo, valor: v, ok: v !== null && (signo === ">=" ? v >= limite : v <= limite) };
  });
}

export const cumple = (partido, escenario) => revisar(partido, escenario).every(c => c.ok);

// ¿Se dio el mercado? Un "no " delante lo invierte: "no mas25" es menos de 2.5.
export function seDio(mercado, real) {
  if (mercado.startsWith("no ")) return !seDio(mercado.slice(3), real);
  const [l, v] = real.goles;
  if (mercado === "1") return l > v;
  if (mercado === "X") return l === v;
  if (mercado === "2") return l < v;
  if (mercado === "ambos") return l > 0 && v > 0;
  const [, nombre, cifra] = mercado.match(/^([a-z]+)(\d+)$/);
  return { mas: l + v, mitad: real.mitad, corners: real.corners, amarillas: real.amarillas }[nombre] > cifra / 10;
}

export function probabilidad(mercado, p) {
  return mercado.startsWith("no ") ? 1 - p[mercado.slice(3)] : p[mercado];
}

// Cómo le fue al escenario en partidos ya jugados.
export function historialDe(partidos, escenario) {
  const x = partidos.filter(m => m.real && cumple(m, escenario));
  const media = f => (x.length ? (100 * x.reduce((s, m) => s + f(m), 0)) / x.length : null);
  return {
    n: x.length,
    cumplido: media(m => seDio(escenario.mercado, m.real)),
    dicho: media(m => probabilidad(escenario.mercado, m.p)),
  };
}
```

## Anexo E. `public/escenarios.json`

Un `no` delante del mercado lo invierte: `"no mas25"` es menos de 2.5 goles.

```json
[
  {"id": "ambos", "nombre": "Ambos marcan", "mercado": "ambos", "minimo": 5, "condiciones": [
    ["p.ambos", ">=", 60], ["local.sede.marca", ">=", 70], ["visita.sede.marca", ">=", 70]]},
  {"id": "empate", "nombre": "Empate", "mercado": "X", "minimo": 5, "condiciones": [
    ["p.diferencia", "<=", 10], ["p.mas25", "<=", 48]]},
  {"id": "local", "nombre": "Gana el local", "mercado": "1", "minimo": 5, "condiciones": [
    ["p.1", ">=", 60], ["local.sede.gana", ">=", 50], ["visita.sede.pierde", ">=", 40]]},
  {"id": "visita", "nombre": "Gana la visita", "mercado": "2", "minimo": 5, "condiciones": [
    ["p.2", ">=", 55], ["visita.sede.gana", ">=", 50], ["local.sede.pierde", ">=", 40]]},
  {"id": "mas25", "nombre": "Más de 2.5 goles", "mercado": "mas25", "minimo": 5, "condiciones": [
    ["p.mas25", ">=", 62], ["local.sede.mas25", ">=", 50], ["visita.sede.mas25", ">=", 50]]},
  {"id": "menos25", "nombre": "Menos de 2.5 goles", "mercado": "no mas25", "minimo": 5, "condiciones": [
    ["p.mas25", "<=", 42], ["local.sede.mas25", "<=", 50], ["visita.sede.mas25", "<=", 50]]},
  {"id": "corners", "nombre": "Más de 9.5 corners", "mercado": "corners95", "minimo": 5, "condiciones": [
    ["p.corners95", ">=", 58], ["local.todos.corners95", ">=", 50], ["visita.todos.corners95", ">=", 50]]},
  {"id": "amarillas", "nombre": "Más de 3.5 amarillas", "mercado": "amarillas35", "minimo": 5, "condiciones": [
    ["p.amarillas35", ">=", 62], ["local.todos.amarillas35", ">=", 50], ["visita.todos.amarillas35", ">=", 50]]}
]
```
