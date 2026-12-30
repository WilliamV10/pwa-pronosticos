// Las gráficas. Son HTML y CSS, con un SVG que se estira para las líneas: así se adaptan solas al ancho.
// Cada marca que se puede tocar lleva en "data-globo" lo que dice de ella; globo.js lo muestra.
import { masDe, matriz, reparto } from "./modelo.js";
import { botones, contar, escudo, ir, menu, nombre, opciones, rotulo, tira } from "./piezas.js";
import { conSigno, cuotaJusta, fecha, html, laLiga, LIGAS, pct, seguidos, siglas, temporada } from "./textos.js";

const sumar = lista => lista.reduce((a, b) => a + b, 0);
export const media = lista => (lista.length ? sumar(lista) / lista.length : null);
export const uno = x => (x === null ? "–" : x.toFixed(1));

// ---------- Qué se cuenta ----------

// "par" saca de una fila lo del equipo y lo del rival. De cada línea: mínima, máxima y con cuál abre.
const METRICAS = {
  goles: { nombre: "Goles", par: f => [f[3], f[4]], total: [0.5, 6.5, 2.5], equipo: [0.5, 4.5, 1.5] },
  mitad: { nombre: "1.ª mitad", que: "goles en la 1.ª mitad", par: f => [f[14], f[5] - f[14]], total: [0.5, 3.5, 0.5], equipo: [0.5, 2.5, 0.5] },
  corners: { nombre: "Corners", par: f => [f[8], f[6] - f[8]], total: [4.5, 15.5, 9.5], equipo: [1.5, 9.5, 4.5] },
  amarillas: { nombre: "Amarillas", par: f => [f[9], f[7] - f[9]], total: [0.5, 8.5, 3.5], equipo: [0.5, 5.5, 1.5] },
  tiros: { nombre: "Tiros", par: f => [f[10], f[11]], total: [14.5, 36.5, 24.5], equipo: [4.5, 24.5, 12.5] },
  puerta: { nombre: "A puerta", que: "tiros a puerta", par: f => [f[12], f[13]], total: [3.5, 15.5, 8.5], equipo: [0.5, 9.5, 4.5] },
};
const DE = [["total", "Del partido"], ["favor", "Del equipo"], ["contra", "Del rival"]];
const CUANTOS = [["5", "Últimos 5"], ["10", "Últimos 10"], ["20", "Últimos 20"], ["30", "Últimos 30"], ["50", "Últimos 50"],
  ["temporada", "Esta temporada"], ["", "Tres temporadas"]];

const que = metrica => METRICAS[metrica].que ?? METRICAS[metrica].nombre.toLowerCase();
const frase = ({ metrica, de }) => `${que(metrica)} ${{ total: "en el partido", favor: "del equipo", contra: "del rival" }[de]}`;

// El dato de un partido, o null si el CSV no lo traía.
function valor(fila, { metrica, de }) {
  const [favor, contra] = METRICAS[metrica].par(fila);
  if (!Number.isFinite(favor) || !Number.isFinite(contra)) return null;
  return { total: favor + contra, favor, contra }[de];
}
const valores = (filas, g) => filas.map(f => valor(f, g)).filter(x => x !== null);

// La línea que se está mirando: cada dato recuerda la suya.
export const claveLinea = g => `${g.metrica} ${g.de === "total" ? "total" : "equipo"}`;
const rango = g => METRICAS[g.metrica][g.de === "total" ? "total" : "equipo"];
const lineaDe = g => g.lineas[claveLinea(g)] ?? rango(g)[2];

const puntos = ([, , , favor, contra]) => (favor > contra ? 3 : favor === contra ? 1 : 0);
const FORMA = { 3: ["V", "gano", "ganó"], 1: ["E", "empato", "empató"], 0: ["D", "perdio", "perdió"] };
// V, E o D: relleno si fue en casa y solo el contorno si fue fuera.
const ficha = f => html`<em class="ficha-res ${FORMA[puntos(f)][1]} ${f[2]}">${FORMA[puntos(f)][0]}</em>`;
export const forma = filas => html`<span class="forma" role="img" aria-label="Últimos ${filas.length}, del más viejo al más nuevo: ${
  filas.map(f => FORMA[puntos(f)][2]).join(", ")}">${filas.map(ficha)}</span>`;

// Los partidos en una sede. "hasta" deja fuera los que se jugaron después de un partido ya terminado.
const enSede = (filas, vista, hasta) => filas.filter(f => (vista === "todos" || f[2] === vista) && (!hasta || f[0] < hasta));
// Los de un equipo esta temporada.
export const filasDe = (e, vista, hasta) => enSede(e?.ultimos ?? [], vista, hasta);

// Los partidos de las dos temporadas anteriores, cada uno visto por sus dos equipos: con la misma forma que "ultimos" y,
// al final, la liga si fue en otra y el equipo. Se arman una vez por archivo, porque mover la línea redibuja todo.
const armados = new WeakMap();
function previos(anteriores) {
  if (!anteriores) return [];
  if (!armados.has(anteriores)) armados.set(anteriores, anteriores.partidos.flatMap(([dia, local, visita, ...datos]) => [true, false].map(casa => {
    const [goles, mitad, corners, amarillas, tiros, puerta] = [0, 2, 4, 6, 8, 10].map(i => (casa ? [datos[i], datos[i + 1]] : [datos[i + 1], datos[i]]));
    return [dia, casa ? visita : local, casa ? "casa" : "fuera", ...goles, sumar(mitad), sumar(corners), sumar(amarillas),
      corners[0], amarillas[0], ...tiros, ...puerta, mitad[0], datos[12], casa ? local : visita];
  })));
  return armados.get(anteriores);
}

// Un lado de las gráficas: sus partidos de tres temporadas ("todas"), los de la sede ("filas"), los que se eligió ver
// ("vistas") y los de su liga en esas mismas temporadas ("base"), para que las dos medias se puedan comparar.
function ladoDe(d, { liga, equipo, lado, sede, hasta }, { cuantos }) {
  const esta = temporada(hasta ?? d.ahora.toISOString());
  const [antes, deLiga] = [previos(d.anteriores), d.rachas.filter(e => e.liga === liga)];
  const todas = enSede([...antes.filter(f => f[16] === equipo), ...filasDe(deLiga.find(e => e.equipo === equipo), "todos")], "todos", hasta);
  const filas = enSede(todas, sede);
  const vistas = cuantos === "temporada" ? filas.filter(f => temporada(f[0]) === esta) : cuantos ? filas.slice(-cuantos) : filas;
  const desde = `${(vistas.length ? temporada(vistas[0][0]) : esta).slice(0, 4)}-07-01`;
  const base = enSede([...antes.filter(f => !f[15] && f[0] >= desde), ...deLiga.flatMap(e => e.ultimos)], sede, hasta);
  return { equipo, nombre: nombre(d, equipo), lado, sede, esta, todas, filas, vistas, base };
}

// ---------- Piezas ----------

export const globo = (titulo, filas) => JSON.stringify([titulo, filas.filter(Boolean)]);
export const plano = (clase, etiqueta, contenido) => html`<div class="plano ${clase}" tabindex="0" role="group" aria-label="${etiqueta}. Usa las flechas para recorrerla.">${contenido}</div>`;
export const grafica = (clave, nombreDe, dato, contenido) => html`<section class="grafica ${clave}">${rotulo(nombreDe, dato)}${contenido}</section>`;
export const nota = texto => html`<p class="nota">${texto}</p>`;

// Lo mismo que la gráfica, en números: para copiarlo o para quien use lector de pantalla.
export const numeros = (id, encabezados, filas) => html`<details id="${id}"><summary>Ver en números</summary><table class="numeros">
  <thead><tr>${encabezados.map(x => html`<th scope="col">${x}</th>`)}</tr></thead>
  <tbody>${filas.map(([primera, ...resto]) => html`<tr><th scope="row">${primera}</th>${resto.map(x => html`<td>${x}</td>`)}</tr>`)}</tbody>
</table></details>`;

export const clave = series => html`<ul class="clave">${series.map(s => html`<li><i class="trazo ${s.lado}${s.punteada && " punteada"}"></i>${s.nombre}${
  s.dato && html` <b>${s.dato}</b>`}</li>`)}</ul>`;

// Marcas del eje: el paso redondo más chico que da cuatro tramos o menos.
function eje(minimo, maximo) {
  const paso = [0.5, 1, 2, 5, 10, 20, 25, 50].find(p => Math.ceil(maximo / p) - Math.floor(minimo / p) <= 4) ?? 100;
  const [desde, hasta] = [Math.floor(minimo / paso) * paso, Math.max(Math.ceil(maximo / paso), Math.floor(minimo / paso) + 1) * paso];
  return { desde, hasta, marcas: Array.from({ length: Math.round((hasta - desde) / paso) + 1 }, (_, i) => desde + i * paso) };
}
const altura = (y, { desde, hasta }) => `${((100 * (y - desde)) / (hasta - desde)).toFixed(2)}%`;
const guias = (e, sufijo = "") => e.marcas.map(y => html`<span class="guia" style="bottom:${altura(y, e)}"><small>${y}${sufijo}</small></span>`);

// Cuántos rótulos caben abajo: todos hasta 10, y de ahí en adelante uno de cada tantos.
export const seRotula = (i, n, caben = 10) => (n - 1 - i) % Math.ceil(n / caben) === 0;

// Líneas. Cada serie trae un valor por posición, o null si ahí no hay. "referencia" es una raya de lado a lado.
export function lineas({ etiqueta, series, eje: e, sufijo, rotulos, globos, referencia, corte, todos }) {
  const n = rotulos.length, x = i => ((100 * (i + 0.5)) / n).toFixed(2);
  const y = v => 100 - (100 * (v - e.desde)) / (e.hasta - e.desde);
  return plano(`lineal${todos ? " todos" : ""}`, etiqueta, html`${guias(e, sufijo)}
    ${corte !== undefined && html`<span class="corte vertical" style="left:${x(corte)}%"></span>`}
    ${referencia !== undefined && html`<span class="referencia" style="bottom:${altura(referencia, e)}"></span>`}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.map(s => html`
      <polyline class="${s.lado}${s.punteada && " punteada"}" points="${s.valores.map((v, i) => v !== null && `${x(i)},${y(v).toFixed(2)}`).filter(Boolean).join(" ")}"/>`)}</svg>
    ${rotulos.map((texto, i) => html`<div class="zona${i === n - 1 && " fin"}" data-globo="${globos[i]}">${series.map(s =>
      s.valores[i] !== null && html`<i class="punto ${s.lado}${s.punteada && " punteada"}" style="bottom:${altura(s.valores[i], e)}"></i>`)}${
      texto && html`<small>${texto}</small>`}</div>`)}`);
}

// ---------- Controles ----------

function controles(g, partido, [a, b]) {
  const [minima, maxima] = rango(g), linea = lineaDe(g);
  const app = lado => partido && masDe(partido, g.metrica, g.de, lado, linea);
  const [x, y] = [app("uno"), g.de !== "total" && b && app("dos")];
  return html`<div class="mandos">
    ${botones("segmento metricas", "metrica", "Qué dato", Object.entries(METRICAS).map(([k, m]) => [k, m.nombre]), g.metrica)}
    <div class="filtros">${menu("de", "Cuenta los", opciones(DE, g.de))}${menu("cuantos", "Partidos", opciones(CUANTOS, g.cuantos))}</div>
    <div class="linea">
      <label for="linea">Más de</label>
      <output id="linea-leida" class="vivo" for="linea"><b>${linea}</b> ${frase(g)}${
        x ? html`<span>La app da ${y ? html`<b>${pct(x)}</b> a ${a.nombre} y <b>${pct(y)}</b> a ${b.nombre}` : html`<b>${pct(x)}</b>, justa ${cuotaJusta(x)}`}</span>` : ""}</output>
      <input type="range" id="linea" data-accion="linea" min="${minima}" max="${maxima}" step="1" value="${linea}">
    </div></div>`;
}

// ---------- Partido a partido ----------

// Lo que se lee al tocar un partido: el dato que se mira y el resumen de ese día.
function globoDePartido(d, f, g, { lado, esta }) {
  const [dia, rival, sede, favor, contra] = f, otra = f[15], y = valor(f, g);
  const par = m => METRICAS[m].par(f).every(Number.isFinite) && METRICAS[m].par(f).join("–");
  return globo(`${fecha(dia, temporada(dia) !== esta)} · ${nombre(d, rival)}, ${sede === "casa" ? "en casa" : "fuera"}${otra ? ` (${LIGAS[otra]})` : ""}`, [
    [lado, frase(g).replace(/^./, x => x.toUpperCase()), y ?? "sin dato"], ["", `Marcador, ${FORMA[puntos(f)][2]}`, `${favor}–${contra}`],
    ...["mitad", "tiros", "puerta", "corners", "amarillas"].map(m => par(m) && ["", METRICAS[m].nombre, par(m)])]);
}

function barras(d, l, g, tope, baseLiga) {
  const linea = lineaDe(g), n = l.vistas.length;
  const jugados = l.vistas.map(f => [f, valor(f, g)]), ys = valores(l.vistas, g);
  const pasaron = ys.filter(y => y > linea).length, ultima = ys.at(-1) > linea;
  const racha = ys.toReversed().findIndex(y => y > linea !== ultima), van = racha < 0 ? ys.length : racha;
  if (!ys.length) return html`<div class="lado">${encabezado(d, l)}${nota(d.anteriores === undefined ? "Buscando sus partidos…" : "No hay partidos con este dato.")}</div>`;
  // Con muchos ya no caben el rival ni el valor de cada uno: abajo va la fecha y el resto lo dice el globo.
  const muchas = n > 20, temporadas = Map.groupBy(l.vistas, f => temporada(f[0]));
  const abre = f => temporadas.size > 1 && temporadas.get(temporada(f[0]))[0] === f;
  return html`<div class="lado ${l.lado}">${encabezado(d, l)}
    ${tira([["Pasó", html`${pasaron}<i>/${ys.length}</i>`, `${pct(pasaron / ys.length)} de las veces`],
      ["Media", uno(media(ys)), `liga ${uno(baseLiga)}`],
      ["Ahora", van, ultima ? `${seguidos(van).replace(/^\d+ /, "")} pasando` : `${seguidos(van).replace(/^\d+ /, "")} sin pasar`]])}
    ${plano(`barras${muchas ? " muchas" : ""}`, `${l.nombre}, partido a partido, del más viejo al más nuevo`, html`
      <span class="corte" style="bottom:${(100 * linea) / tope}%"><small>${linea}</small></span>
      ${jugados.map(([f, y], i) => html`<div class="zona${i > 0 && abre(f) && " cambia"}${i === n - 1 && " fin"}" data-globo="${globoDePartido(d, f, g, l)}">
        ${abre(f) && temporadas.get(temporada(f[0])).length > 0.15 * n && html`<em>${temporada(f[0])}</em>`}
        ${y === null ? html`<i class="hueco"></i>` : html`<i${y > linea && html` class="pasa"`} style="height:${(100 * y) / tope}%"></i>`}
        ${!muchas && html`${y !== null && html`<b style="bottom:${(100 * y) / tope}%">${y}</b>`}${ficha(f)}`}
        ${seRotula(i, n, muchas ? 4 : 10) && html`<small>${muchas ? fecha(f[0]) : siglas(nombre(d, f[1]))}</small>`}</div>`)}`)}
    ${g.cuantos > n && d.anteriores && nota(`No hay más partidos de ${l.nombre} en los datos.`)}
    ${numeros(`numeros-${l.lado}`, ["Partido", "Marcador", METRICAS[g.metrica].nombre], jugados.toReversed().map(([f, y]) =>
      [html`${nombre(d, f[1])} <small>${fecha(f[0], temporada(f[0]) !== l.esta)} · ${f[2]}</small>`, `${f[3]}–${f[4]}`, y ?? "–"]))}</div>`;
}
const encabezado = (d, l) => html`<h3>${escudo(d, l.equipo, l.lado)}${l.nombre}</h3>`;

// ---------- Las demás ----------

const CLAVE_FICHAS = "V ganó, E empató, D perdió: relleno en casa, solo contorno fuera.";

// Qué tan seguido se pasa de cada línea. La de la app va punteada.
function curva(lados, g, partido, liga) {
  const [minima, maxima] = rango(g), linea = lineaDe(g);
  // Entre la primera y la última línea caben como mucho 12: en tiros se salta de dos en dos.
  const salto = Math.ceil((maxima - minima + 1) / 12);
  const todas = Array.from({ length: maxima - minima + 1 }, (_, i) => minima + i).filter(x => (x - linea) % salto === 0);
  const parte = (ys, x) => (ys.length ? ys.filter(y => y > x).length / ys.length : null);
  const series = lados.map(l => ({ ...l, ys: valores(l.vistas, g) }))
    .map(l => ({ lado: l.lado, nombre: l.nombre, n: l.ys.length, valores: todas.map(x => parte(l.ys, x)) }));
  const base = { lado: "equis", nombre: "La liga", valores: todas.map(x => parte(liga, x)) };
  if (!partido) series.push(base);
  else for (const l of g.de === "total" ? [{ lado: "app", nombre: "La app" }] : lados.map(x => ({ lado: x.lado, nombre: `La app, ${x.nombre}` }))) {
    const valoresApp = todas.map(x => masDe(partido, g.metrica, g.de, l.lado, x));
    if (valoresApp[0] !== null) series.push({ ...l, punteada: true, valores: valoresApp });
  }
  const i = todas.indexOf(linea);
  return grafica("curva", "Qué tan seguido se pasa de cada línea", "", html`
    ${clave(series.map(s => ({ ...s, dato: s.valores[i] !== null && pct(s.valores[i]) })))}
    ${lineas({
      etiqueta: "Porcentaje por línea", eje: { desde: 0, hasta: 100, marcas: [0, 50, 100] }, sufijo: "%", corte: i, todos: true,
      series: series.map(s => ({ ...s, valores: s.valores.map(v => (v === null ? null : 100 * v)) })),
      rotulos: todas.map((x, k) => (k - i) % Math.ceil(todas.length / 7) === 0 && x), // la elegida siempre lleva el suyo
      globos: todas.map((x, k) => globo(`Más de ${x} ${que(g.metrica)}`, [
        ...series.map(s => s.valores[k] !== null && [s.lado, s.nombre,
          pct(s.valores[k]) + (s.n ? ` (${Math.round(s.valores[k] * s.n)} de ${s.n})` : "")]),
        partido && base.valores[k] !== null && ["equis", "Toda la liga", pct(base.valores[k])]])),
    })}
    ${numeros("numeros-curva", ["Más de", ...series.map(s => s.nombre)], todas.map((x, k) => [x, ...series.map(s => (s.valores[k] === null ? "–" : pct(s.valores[k])))]))}`);
}

// Probabilidad de cada cantidad, según la app. Lo que está por debajo de la línea va apagado.
function cantidades(lados, g, partido) {
  const total = g.de === "total", linea = lineaDe(g);
  const series = (total ? [{ lado: "app", nombre: "La app" }] : lados).map(l => ({ ...l, valores: reparto(partido, g.metrica, g.de, l.lado) }));
  if (!series[0].valores) {
    return grafica("cantidades", "Probabilidad de cada cantidad", "", nota(reparto(partido, g.metrica, "total")
      ? `La app da ${que(g.metrica)} del partido completo, no de cada equipo. Aquí solo hay historial.`
      : `La app no da ${que(g.metrica)} para este partido. Aquí solo hay historial.`));
  }
  // Las colas con menos de 1% se juntan con la primera y la última columna.
  const visibles = series[0].valores.map((_, k) => k).filter(k => series.some(s => s.valores[k] >= 0.01));
  const [desde, hasta] = [visibles[0], visibles.at(-1)];
  const ks = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
  const texto = k => (k === hasta ? `${k}+` : k === desde && k > 0 ? `≤${k}` : String(k));
  for (const s of series) s.valores = ks.map(k => sumar(k === hasta ? s.valores.slice(k) : k === desde ? s.valores.slice(0, k + 1) : [s.valores[k]]));
  const e = eje(0, 100 * Math.max(...series.flatMap(s => s.valores)));
  const vistas = lados.flatMap(l => valores(l.vistas, g));
  const veces = k => vistas.filter(y => (k === hasta ? y >= k : k === desde ? y <= k : y === k)).length;
  const corte = (100 * (Math.ceil(linea) - desde)) / ks.length;
  return grafica("cantidades", "Probabilidad de cada cantidad", "según la app", html`
    ${clave(total ? [{ lado: "app", nombre: `Más de ${linea}`, dato: pct(masDe(partido, g.metrica, g.de, "", linea)) }, { lado: "bajo", nombre: `Menos de ${linea}` }]
      : series.map(s => ({ ...s, dato: `más de ${linea}: ${pct(masDe(partido, g.metrica, g.de, s.lado, linea))}` })))}
    ${plano("columnas-plano", "Probabilidad de cada cantidad", html`${guias(e, "%")}
      ${corte > 0 && corte < 100 && html`<span class="corte vertical" style="left:${corte}%"></span>`}
      ${ks.map((k, i) => html`<div class="zona${k > linea && " pasa"}" data-globo="${globo(`${texto(k)} ${que(g.metrica)}`, [
        ...series.map(s => [s.lado, total ? "La app" : s.nombre, `${(100 * s.valores[i]).toFixed(1)}%`]),
        total && ["", "Ha pasado en sus partidos", `${veces(k)} de ${vistas.length}`]])}">${
        series.map(s => html`<i class="${s.lado}" style="height:${altura(100 * s.valores[i], e)}"></i>`)}${
        seRotula(i, ks.length, 12) && html`<small>${texto(k)}</small>`}</div>`)}`)}
    ${numeros("numeros-cantidades", ["Cantidad", ...(total ? ["La app", "En sus partidos"] : series.map(s => s.nombre))], ks.map((k, i) =>
      [texto(k), ...series.map(s => `${(100 * s.valores[i]).toFixed(1)}%`), ...(total ? [`${veces(k)} de ${vistas.length}`] : [])]))}`);
}

// Promedio de cada partido con los anteriores: enseña si alguien viene subiendo o bajando. Se juntan de 5 en 5, o de
// 10 en 10 cuando se ven muchos, para que la línea no sea puro ruido.
const movil = (ys, junta) => ys.map((_, i) => media(ys.slice(i - junta + 1, i + 1))).slice(junta - 1);
const serie = (l, dato, otros) => ({ lado: l.lado, nombre: l.nombre, ys: l.filas.map(dato).filter(Number.isFinite), n: l.vistas.map(dato).filter(Number.isFinite).length, ...otros });

export function evolucion(id, titulo, series, referencia, fijo, deQuien = "Media de la liga") {
  const junta = Math.max(...series.map(s => s.n)) > 30 ? 10 : 5;
  const listas = series.map(s => ({ ...s, medias: s.n ? movil(s.ys, junta).slice(-s.n) : [] }));
  const n = Math.max(...listas.map(s => s.medias.length));
  if (n < 2) return grafica(id, titulo, "", nota(`Hacen falta al menos ${junta + 1} partidos para ver cómo van cambiando.`));
  // Se alinean por el final: el último de cada equipo queda a la derecha.
  for (const s of listas) s.valores = [...Array(n - s.medias.length).fill(null), ...s.medias];
  const todos = [...listas.flatMap(s => s.medias), referencia];
  const e = fijo ?? eje(Math.min(...todos), Math.max(...todos));
  const hace = i => (i === n - 1 ? "último" : `−${n - 1 - i}`);
  const hasta = i => (i === n - 1 ? "Hasta el último partido" : `Hace ${contar(n - 1 - i, "partido", "partidos")}`);
  return grafica(id, titulo, `media de ${junta} partidos`, html`
    ${clave([...listas.map(s => ({ ...s, dato: uno(s.medias.at(-1) ?? null) })), { lado: "liga", punteada: true, nombre: deQuien, dato: uno(referencia) }])}
    ${lineas({
      etiqueta: titulo, eje: e, series: listas, referencia,
      rotulos: Array.from({ length: n }, (_, i) => seRotula(i, n, 5) && hace(i)),
      globos: Array.from({ length: n }, (_, i) => globo(hasta(i), [
        ...listas.map(s => s.valores[i] !== null && [s.lado, s.nombre, s.valores[i].toFixed(1)]), ["", deQuien, uno(referencia)]])),
    })}
    ${numeros(`numeros-${id}`, ["Partidos atrás", ...listas.map(s => s.nombre)], Array.from({ length: n }, (_, i) =>
      [n - 1 - i, ...listas.map(s => uno(s.valores[i]))]).toReversed())}`);
}

// Dónde está cada equipo entre todos los de su liga. Cada rayita es un equipo.
const COMPARADO = [
  ["Puntos", puntos], ["Goles", "goles", 0], ["Goles que recibe", "goles", 1], ["Tiros", "tiros", 0], ["Tiros que recibe", "tiros", 1],
  ["Tiros a puerta", "puerta", 0], ["A puerta que recibe", "puerta", 1], ["Corners", "corners", 0], ["Corners que recibe", "corners", 1],
  ["Amarillas", "amarillas", 0],
].map(([texto, dato, lado]) => [texto, typeof dato === "function" ? dato : f => METRICAS[dato].par(f)[lado]]);

function enLaLiga(d, liga, lados, hasta) {
  const equipos = d.rachas.filter(e => e.liga === liga).map(e => [e.equipo, filasDe(e, "todos", hasta)]).filter(([, filas]) => filas.length);
  return grafica("en-la-liga", "Frente a su liga", "por partido", html`
    <ul class="franjas" tabindex="0" role="group" aria-label="Comparación con la liga. Usa las flechas para recorrerla.">${COMPARADO.map(([texto, dato]) => {
      const lista = equipos.map(([equipo, filas]) => [equipo, media(filas.map(dato).filter(Number.isFinite))]).filter(([, x]) => x !== null).sort((a, b) => b[1] - a[1]);
      if (!lista.length) return "";
      const [mas, menos] = [lista[0][1], lista.at(-1)[1]], x = v => `${((100 * (v - menos)) / (mas - menos || 1)).toFixed(1)}%`;
      const suyo = l => { const i = lista.findIndex(([equipo]) => equipo === l.equipo); return i < 0 ? null : { ...l, y: lista[i][1], puesto: i + 1 }; };
      const [a, b] = [suyo(lados[0]), lados[1] && suyo(lados[1])], de = media(lista.map(e => e[1]));
      const numero = s => s ? html`<span class="${s.lado}"><b>${uno(s.y)}</b><small>${s.puesto}.º</small></span>` : html`<span></span>`;
      return html`<li data-globo="${globo(`${texto} por partido`, [
        ...[a, b].map(s => s && [s.lado, s.nombre, `${s.y.toFixed(2)} (${s.puesto}.º)`]), ["equis", "Media de la liga", de.toFixed(2)],
        ["", `El que más: ${nombre(d, lista[0][0])}`, mas.toFixed(2)], ["", `El que menos: ${nombre(d, lista.at(-1)[0])}`, menos.toFixed(2)]])}">
        ${numero(a)}<div><p>${texto}</p><div class="pista">${lista.map(e => html`<i style="left:${x(e[1])}"></i>`)}<u style="left:${x(de)}"></u>${
          [a, b].map(s => s && html`<b class="${s.lado}" style="left:${x(s.y)}"></b>`)}</div></div>${numero(b)}</li>`;
    })}</ul>
    ${nota(`Toda la temporada. A la derecha, el que más tiene; cada rayita es un equipo de ${laLiga(liga)} y la alta es la media. El puesto cuenta de más a menos.`)}`);
}

// Los últimos partidos de cada equipo y los que jugaron entre ellos. Salen de lo que ya se bajó, sin pedir nada más.
// En el teléfono se ve una de las tres listas, la del botón; en pantallas anchas, todas.
const RECIENTES = 5;
export function recientes(d, { liga, local, visita }, hasta, elegido) {
  const lados = [[local, "uno"], [visita, "dos"]].map(([equipo, lado]) => ladoDe(d, { liga, equipo, lado, sede: "todos", hasta }, { cuantos: RECIENTES }));
  const fila = f => html`<tr><td>${ficha(f)}</td><th scope="row">${nombre(d, f[1])} <small>${fecha(f[0])} · ${f[2]}${f[15] && `, ${LIGAS[f[15]]}`}</small></th>
    <td class="mayor">${f[3]}–${f[4]}</td><td>${f[6]}</td><td>${f[7]}</td></tr>`;
  const tabla = filas => html`<table class="numeros recientes"><thead><tr><td></td><th scope="col">Rival</th><th scope="col">Goles</th><th scope="col">Cor</th><th scope="col">Am</th></tr></thead>
    <tbody>${filas.map(fila)}</tbody></table>`;
  const cruces = lados[0].todas.filter(f => f[1] === visita).length;
  // Mientras no se elija nada se abren los cruces, si hay o si todavía se están buscando.
  const abierto = elegido || (cruces || d.anteriores === undefined ? "cruces" : "uno");
  return html`<div class="recientes-de ${abierto}"><section>${rotulo("Últimos partidos", "de liga")}
    ${botones("segmento", "recientes", "De quién", [["cruces", "Entre ellos"], ...lados.map(l => [l.lado, l.nombre])], abierto)}<div class="par">${lados.map(l => {
      const [primeros, resto] = [l.todas.slice(-RECIENTES), l.todas.slice(-2 * RECIENTES, -RECIENTES)].map(x => x.toReversed());
      return html`<div class="lado ${l.lado}">${encabezado(d, l)}${primeros.length ? tabla(primeros) : nota("Todavía no hay partidos suyos en los datos.")}
        ${resto.length > 0 && html`<details class="mas" id="recientes-${l.lado}"><summary>Ver ${resto.length} más</summary>${tabla(resto)}</details>`}</div>`;
    })}</div>${nota(`Goles del equipo primero; corners y amarillas, de los dos. ${CLAVE_FICHAS}`)}</section>
    ${caraACara(d, lados, "Entre ellos", RECIENTES)}</div>`;
}

// Los cruces de tres temporadas, vistos desde el primer equipo.
function caraACara(d, [a, b], titulo = "Cara a cara", tope = Infinity) {
  const cruces = a.todas.filter(f => f[1] === b.equipo).toReversed(), n = cruces.length;
  if (!n) return grafica("cruces", titulo, "", nota(d.anteriores === undefined ? "Buscando los cruces anteriores…" : "No se han cruzado en las últimas tres temporadas."));
  const cuantos = prueba => cruces.filter(([, , , favor, contra]) => prueba(favor, contra)).length;
  const [ga, gb] = [cuantos((x, y) => x > y), cuantos((x, y) => x < y)];
  // En pantallas anchas no se repite el de Gráficas si "Entre ellos" ya los muestra todos.
  return grafica(tope === Infinity && n <= RECIENTES ? "cruces pocos" : "cruces", titulo, contar(n, "partido", "partidos"), html`
    <div class="barra" aria-hidden="true">${[["uno", ga], ["equis", n - ga - gb], ["dos", gb]].map(([lado, x]) => x > 0 && html`<i class="${lado}" style="flex-grow:${x}"></i>`)}</div>
    <dl class="tercios resultado">${[["uno", `Ganó ${a.nombre}`, ga], ["equis", "Empate", n - ga - gb], ["dos", `Ganó ${b.nombre}`, gb]].map(([lado, texto, x]) => html`
      <div class="${lado}"><dt>${texto}</dt><dd>${x}</dd></div>`)}</dl>
    ${nota(`Más de 2.5 goles en ${cuantos((x, y) => x + y > 2)} de ${n}; ambos marcaron en ${cuantos((x, y) => x > 0 && y > 0)} de ${n}.`)}
    <table class="numeros"><thead><tr><th scope="col">En casa de</th><th scope="col">Goles</th><th scope="col">Corners</th><th scope="col">Am.</th></tr></thead>
      <tbody>${cruces.slice(0, tope).map(([dia, , sede, favor, contra, , corners, amarillas]) => html`<tr>
        <th scope="row">${sede === "casa" ? a.nombre : b.nombre} <small>${fecha(dia, true)}</small></th>
        <td class="mayor">${sede === "casa" ? `${favor}–${contra}` : `${contra}–${favor}`}</td><td>${corners}</td><td>${amarillas}</td></tr>`)}</tbody></table>`);
}

// ---------- Conjuntos ----------

const sinAnteriores = d => d.anteriores === null && nota("No se pudieron bajar las temporadas anteriores. Por ahora solo cuentan los partidos de esta.");

// Dos equipos frente a frente: los de un partido (con lo que da la app) o los que se elijan en Comparar.
export function duelo(d, { liga, equipos, partido, hasta }, g, vista) {
  const lados = equipos.map((equipo, i) =>
    ladoDe(d, { liga, equipo, hasta, lado: ["uno", "dos"][i], sede: vista === "sede" ? ["casa", "fuera"][i] : "todos" }, g));
  const base = lados.map(l => valores(l.base, g));
  const tope = Math.max(lineaDe(g), ...lados.flatMap(l => valores(l.vistas, g)), 1);
  return html`${controles(g, partido, lados)}${sinAnteriores(d)}
    <div class="vivo rejilla" id="graficas-vivo">
      ${grafica("partido-a-partido", "Partido a partido", `más de ${lineaDe(g)}`, html`<div class="par">${lados.map((l, i) => barras(d, l, g, tope, media(base[i])))}</div>
        ${nota(`Toca una barra para ver ese partido. ${CLAVE_FICHAS}`)}`)}
      ${curva(lados, g, partido, base.flat())}
      ${partido && cantidades(lados, g, partido)}
      ${evolucion("media-movil", `Cómo vienen: ${que(g.metrica)}`, lados.map(l => serie(l, f => valor(f, g) ?? NaN)), media(base.flat()))}
      ${evolucion("puntos", "Cómo vienen: puntos", lados.map(l => serie(l, puntos)),
        media(lados.flatMap(l => l.base).map(puntos)), { desde: 0, hasta: 3, marcas: [0, 1, 2, 3] })}
      ${enLaLiga(d, liga, lados, hasta)}
      ${caraACara(d, lados)}
    </div>`;
}

// Un equipo solo, frente a sus rivales y a su liga.
export function delEquipo(d, e, g, vista) {
  const l = ladoDe(d, { liga: e.liga, equipo: e.equipo, lado: "uno", sede: vista }, g);
  const base = valores(l.base, g), tope = Math.max(lineaDe(g), ...valores(l.vistas, g), 1);
  const de = (sede, quien) => uno(media(valores(enSede(l.vistas, sede), { ...g, de: quien })));
  return html`${controles(g, null, [l])}${sinAnteriores(d)}
    <div class="vivo rejilla" id="graficas-vivo">
      ${grafica("partido-a-partido", "Partido a partido", `más de ${lineaDe(g)}`, html`${barras(d, l, g, tope, media(base))}
        ${tira([["Del equipo", de(vista, "favor"), "por partido"], ["Del rival", de(vista, "contra"), "por partido"], ["En casa", de("casa", g.de), `fuera ${de("fuera", g.de)}`]])}
        ${nota(`Toca una barra para ver ese partido. ${CLAVE_FICHAS}`)}`)}
      ${curva([l], g, null, base)}
      ${evolucion("media-movil", `Cómo viene: ${que(g.metrica)}`, [["uno", l.nombre, "favor"], ["dos", "Sus rivales", "contra"]]
        .map(([lado, texto, quien]) => serie(l, f => valor(f, { ...g, de: quien }) ?? NaN, { lado, nombre: texto })), media(valores(l.base, { ...g, de: "favor" })))}
      ${evolucion("puntos", "Cómo viene: puntos", [serie(l, puntos)], media(l.base.map(puntos)), { desde: 0, hasta: 3, marcas: [0, 1, 2, 3] })}
      ${enLaLiga(d, e.liga, [l])}
    </div>`;
}

// ---------- Tablero de marcadores ----------

// El color dice quién gana con ese marcador y la intensidad, qué tan probable es.
export function tablero(p, local, visita) {
  const m = matriz(p.esperados.goles), hasta = 5;
  const juntar = (i, j) => sumar(m.slice(i, i === hasta ? 11 : i + 1).flatMap(fila => fila.slice(j, j === hasta ? 11 : j + 1)));
  const x = Array.from({ length: hasta + 1 }, (_, i) => Array.from({ length: hasta + 1 }, (_, j) => juntar(i, j)));
  const mayor = Math.max(...x.flat()), n = k => (k === hasta ? `${k}+` : k);
  const quien = (i, j) => (i === hasta && j === hasta ? ["equis", "Cualquier resultado"] : i > j ? ["uno", `Gana ${local}`] : i < j ? ["dos", `Gana ${visita}`] : ["equis", "Empate"]);
  return html`
    <table class="tablero" tabindex="0" aria-label="Probabilidad de cada marcador. Usa las flechas para recorrerla.">
      <thead><tr><td></td>${x.map((_, j) => html`<th scope="col" class="dos">${n(j)}</th>`)}</tr></thead>
      <tbody>${x.map((fila, i) => html`<tr><th scope="row" class="uno">${n(i)}</th>${fila.map((y, j) => html`
        <td class="${quien(i, j)[0]}${y === mayor && " mayor"}" style="--x:${(4 + (46 * y) / mayor).toFixed(0)}%"
          data-globo="${globo(`${local} ${n(i)}, ${visita} ${n(j)}`, [
          [quien(i, j)[0], quien(i, j)[1], `${(100 * y).toFixed(1)}%`], ["", "Cuota justa", cuotaJusta(y)]])}">${y < 0.005 ? "·" : Math.round(100 * y)}</td>`)}</tr>`)}</tbody>
    </table>
    <ul class="clave">${[["uno", `Gana ${local}`], ["equis", "Empate"], ["dos", `Gana ${visita}`]].map(([lado, texto]) => html`<li><i class="cuadro ${lado}"></i>${texto}</li>`)}</ul>
    ${nota(`En %. Cada fila son los goles de ${local} y cada columna, los de ${visita}.`)}`;
}

// ---------- Aciertos y escenarios ----------

// Entre qué porcentajes puede estar el verdadero con esa cantidad de partidos (intervalo de Wilson al 95%).
function margen(x, n) {
  const z = 1.96, centro = (x + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const ancho = (z / (1 + (z * z) / n)) * Math.sqrt((x * (1 - x)) / n + (z * z) / (4 * n * n));
  return [centro - ancho, centro + ancho];
}

// Lo que dijo la app contra lo que pasó. Sobre la diagonal, acertó justo.
export function calibracion(tramos) {
  const puntosDe = tramos.map(t => ({ ...t, margen: margen(t.cumplido / 100, t.n).map(x => 100 * x) }));
  const minimo = Math.min(50, ...tramos.map(t => 10 * Math.floor(t.cumplido / 10)), ...tramos.map(t => t.desde));
  const e = { desde: minimo, hasta: 100 }, marcas = Array.from({ length: (100 - minimo) / 10 + 1 }, (_, i) => minimo + 10 * i).filter(x => minimo === 50 || (100 - x) % 20 === 0);
  const mayor = Math.max(...tramos.map(t => t.n)), dentro = y => Math.min(100, Math.max(minimo, y));
  return html`${plano("calibracion", "Lo que dijo la app contra lo que pasó", html`${guias({ ...e, marcas }, "%")}
      ${marcas.map(x => html`<span class="abajo" style="left:${altura(x, e)}">${x}%</span>`)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="100" x2="100" y2="0"/></svg>
      ${puntosDe.map(t => html`<div class="zona" style="left:${altura(t.dicho, e)}" data-globo="${globo(`Cuando dijo ${t.desde}–${t.desde === 90 ? 100 : t.desde + 9}%`, [
        ["app", "Pasó", `${t.cumplido.toFixed(1)}%`], ["", "La app decía", `${t.dicho.toFixed(1)}%`], ["", "Partidos", t.n],
        ["", "Margen por azar", `${Math.round(t.margen[0])}–${Math.round(t.margen[1])}%`]])}">
        <u style="bottom:${altura(dentro(t.margen[0]), e)};top:calc(100% - ${altura(dentro(t.margen[1]), e)})"></u>
        <i class="punto app" style="bottom:${altura(t.cumplido, e)};--d:${(8 + 12 * Math.sqrt(t.n / mayor)).toFixed(0)}px"></i></div>`)}`)}
    ${nota(html`Hacia arriba, lo que pasó; hacia la derecha, lo que dijo la app. Sobre la diagonal, acertó justo. El punto es más
      grande si hubo más partidos. La raya vertical es el margen del azar: si toca la diagonal, no hay motivo para desconfiar.`)}`;
}

// Cómo se fueron juntando lo que pasó y lo que decía la app. "casos" trae [fecha, dicho, pasó], en orden.
export function acumulado(casos, titulo = "Cómo fue cambiando") {
  const primero = 10, n = casos.length;
  if (n < primero + 5) return "";
  let dicho = 0, paso = 0;
  const camino = casos.map(([dia, x, ok], i) => ({ dia, n: i + 1, dicho: (100 * (dicho += x)) / (i + 1), paso: (100 * (paso += ok)) / (i + 1) })).slice(primero - 1);
  const salto = Math.ceil(camino.length / 60), vistos = camino.filter((_, i) => (camino.length - 1 - i) % salto === 0);
  const todos = vistos.flatMap(x => [x.dicho, x.paso]), series = [{ lado: "app", nombre: "Se dio" }, { lado: "equis", nombre: "La app decía", punteada: true }];
  series[0].valores = vistos.map(x => x.paso);
  series[1].valores = vistos.map(x => x.dicho);
  return grafica("acumulado", titulo, "acumulado", html`
    ${clave(series.map(s => ({ ...s, dato: `${s.valores.at(-1).toFixed(1)}%` })))}
    ${lineas({
      etiqueta: "Porcentaje acumulado", series, eje: eje(Math.max(0, Math.min(...todos) - 2), Math.min(100, Math.max(...todos) + 2)), sufijo: "%",
      rotulos: vistos.map((x, i) => (seRotula(i, vistos.length, 4) ? fecha(x.dia) : "")),
      globos: vistos.map(x => globo(`Hasta el ${fecha(x.dia)}`, [["app", "Se dio", `${x.paso.toFixed(1)}%`], ["equis", "La app decía", `${x.dicho.toFixed(1)}%`], ["", "Partidos", x.n]])),
    })}
    ${nota(`Empieza en el número ${primero}: antes, un solo resultado mueve demasiado el porcentaje.`)}`);
}

// Lo que vas ganando o perdiendo con tus picks. "casos" trae { dia, texto, ganancia }, en orden.
export function ganado(casos) {
  if (casos.length < 2) return "";
  let total = 0;
  const camino = [{ texto: "Al empezar", total }, ...casos.map(x => ({ ...x, total: (total += x.ganancia) }))];
  const salto = Math.ceil(camino.length / 60), vistos = camino.filter((_, i) => (camino.length - 1 - i) % salto === 0);
  const ys = vistos.map(x => x.total);
  return grafica("ganado", "Cómo vas", "ganancia acumulada", html`
    ${lineas({
      etiqueta: "Ganancia acumulada, pick por pick", series: [{ lado: "app", valores: ys }], eje: eje(Math.min(0, ...ys), Math.max(0, ...ys)), referencia: 0,
      rotulos: vistos.map((x, i) => (seRotula(i, vistos.length, 4) && x.dia ? fecha(x.dia) : "")),
      globos: vistos.map(x => globo(x.texto, [x.dia && ["", fecha(x.dia), conSigno(x.ganancia)], ["app", "Llevas", conSigno(x.total)]])),
    })}
    ${nota("Con 1 apostado en cada pick que tiene cuota. La raya punteada es quedar en cero.")}`);
}

export const enlaceComparar = (liga, a, b) => html`<a class="boton suave" href="${ir("comparar", liga, a, b)}">Comparar con otro equipo</a>`;
