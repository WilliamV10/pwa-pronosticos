// Los tiros de cada jugador: los de un equipo, el buscador y la página de uno, con sus gráficas. Todo viene de ESPN.
import { buscar, equipoDe, historial, jugo, LETRAS, plantilla } from "./espn.js";
import { clave, evolucion, globo, grafica, lineas, media, nota, numeros, plano, seRotula, uno } from "./graficas.js";
import { botones, contar, escudo, grupos, hermanas, ir, larga, menu, nombre, opciones, rotulo, tira, vacio, VISTAS } from "./piezas.js";
import { cuotaDeVeces, fecha, html, laLiga, pct, seguidos, siglas, temporada } from "./textos.js";

export const pestanasRachas = abierta => hermanas([["rachas", "Rachas"], ["jugadores", "Jugadores"]], abierta);

// De cada dato: cómo se llama, cómo se dice en una frase y sus líneas (mínima, máxima y con cuál abre).
const METRICAS = {
  tiros: ["Tiros", "tiros", [0.5, 6.5, 1.5]], puerta: ["A puerta", "tiros a puerta", [0.5, 4.5, 0.5]],
  goles: ["Goles", "goles", [0.5, 2.5, 0.5]], faltas: ["Faltas", "faltas", [0.5, 4.5, 0.5]],
};
const CUANTOS = [["5", "Últimos 5"], ["10", "Últimos 10"], ["20", "Últimos 20"], ["temporada", "Esta temporada"], ["dos", "Dos temporadas"]];
const PUESTOS = { 2: "defensa", 10: "mediocampista", 19: "delantero" }; // los números de ESPN; el 1 es el portero
const sumar = lista => lista.reduce((a, b) => a + b, 0);

// ---------- Los de un equipo ----------

// Lo que le tiran a un equipo por partido, y en qué puesto está entre los de su liga. Sale de los CSV, no de ESPN.
const RECIBE = { tiros: 11, puerta: 13, goles: 4 };
function recibe(d, liga, equipo, metrica) {
  const lista = d.rachas.filter(e => e.liga === liga).map(e => [e.equipo, media(e.ultimos.map(f => f[RECIBE[metrica]]).filter(Number.isFinite))])
    .filter(([, x]) => x !== null).sort((a, b) => b[1] - a[1]);
  const i = lista.findIndex(([e]) => e === equipo);
  return i < 0 ? null : { x: lista[i][1], puesto: i + 1, de: lista.length, liga: media(lista.map(e => e[1])) };
}

const VISIBLES = 8;
function deUnEquipo(d, { liga, equipo, lado, rival }, metrica) {
  const lista = plantilla(d, liga, equipo);
  const encabezado = html`<h3>${escudo(d, equipo, lado)}${nombre(d, equipo)}</h3>`;
  if (!lista) return html`<div class="lado">${encabezado}${nota(lista === undefined ? "Buscando sus jugadores…" : "No se pudieron pedir a ESPN. Revisa tu conexión y vuelve a entrar.")}</div>`;
  // Con muy pocos partidos una media no dice nada: esos van al final.
  const minimo = Math.max(...lista.map(x => x.jugados), 0) / 4, por = (x, k) => x[k] / x.jugados;
  const orden = lista.filter(x => x.tiros > 0).sort((a, b) => (b.jugados >= minimo) - (a.jugados >= minimo) || por(b, metrica) - por(a, metrica) || por(b, "tiros") - por(a, "tiros"));
  const tope = Math.max(...orden.map(x => por(x, "tiros")), 1), r = rival && recibe(d, liga, rival, metrica);
  return html`<div class="lado ${lado}">${encabezado}
    ${r && nota(`${nombre(d, rival)} recibe ${uno(r.x)} ${METRICAS[metrica][1]} por partido, ${r.puesto}.º de ${r.de} en ${laLiga(liga)}.`)}
    ${orden.length ? larga(`jugadores-${lado}`, orden.map(x => html`<li><a class="fila jugador" href="${ir("jugador", x.id, x.nombre)}">
      <span><b>${x.nombre}</b> <small>${PUESTOS[x.puesto] ? `${PUESTOS[x.puesto]} · ` : ""}${contar(x.jugados, "partido", "partidos")}</small></span>
      <strong>${uno(por(x, "tiros"))} <small>tiros</small></strong><strong>${uno(por(x, "puerta"))} <small>a puerta</small></strong>
      <span class="medidor doble-tono" aria-hidden="true"><i style="width:${(100 * por(x, "tiros")) / tope}%"></i><i style="width:${(100 * por(x, "puerta")) / tope}%"></i></span></a></li>`), VISIBLES)
      : nota("Todavía no hay tiros suyos en los datos.")}</div>`;
}

const CLAVE_TIROS = html`<ul class="clave tonos"><li><i class="fuerte"></i>A puerta</li><li><i class="suave"></i>Fuera o bloqueados</li></ul>`;

// Los jugadores de uno o dos equipos. Solo se piden a ESPN al abrir la pestaña: en pantallas anchas, donde se ven
// todas a la vez, hay que tocar el botón.
export function jugadoresDe(d, lados, metrica, abierta, accion) {
  if (!abierta) return html`${rotulo("Jugadores")}<button type="button" class="boton suave" data-accion="${accion}" data-valor="jugadores">Ver quién tira más</button>`;
  return html`${rotulo("Jugadores", "liga, esta temporada")}
    ${botones("segmento", "orden-jugadores", "Ordenar por", [["tiros", "Por tiros"], ["puerta", "Por tiros a puerta"]], metrica)}
    ${CLAVE_TIROS}<div class="par">${lados.map(l => deUnEquipo(d, l, metrica))}</div>
    ${nota("Media de los partidos que jugó, aunque entrara de cambio. Toca un jugador para ver sus gráficas.")}`;
}

// ---------- Buscador ----------

const enlaceJugador = x => html`<li><a class="fila" href="${ir("jugador", x.id, x.nombre)}"><span><b>${x.nombre}</b> <small>${x.equipo}</small></span></a></li>`;

export function buscador(d, { busqueda, buscado }, vistos) {
  const hallados = buscar(buscado), corto = buscado.trim().length < LETRAS;
  return html`${pestanasRachas("jugadores")}
    <div class="filtros buscador"><label class="campo"><span>Buscar un jugador</span>
      <input type="search" id="buscar-jugador" value="${busqueda}" placeholder="Nombre o apellido" autocomplete="off" enterkeyhint="search"></label></div>
    <div class="vivo" id="hallados">${corto ? (vistos.length ? html`<section>${rotulo("Vistos hace poco")}<ul class="lista doble">${vistos.map(enlaceJugador)}</ul></section>`
      : vacio("Busca a cualquier jugador.", "También salen los de un partido o un equipo, en su pestaña Jugadores."))
      : hallados === undefined ? nota("Buscando…") : hallados === null ? vacio("No se pudo buscar en ESPN.", "Revisa tu conexión y vuelve a entrar.")
      : hallados.length ? html`<ul class="lista doble">${hallados.map(enlaceJugador)}</ul>` : vacio(`Nadie se llama “${buscado.trim()}”.`, "Prueba solo con el apellido.")}</div>`;
}

// ---------- La página de un jugador ----------

const EN_JUEGO = 2.25 * 36e5; // un partido que se está jugando todavía no cuenta

// Sus partidos: todos los que se bajaron ("todas"), los que se eligió ver ("vistas"), y en cuántos se quedó en la banca
// o todavía no se sabe si jugó.
export function partidosDe(d, id, { cuantos, cuenta, sede }) {
  const esta = temporada(d.ahora.toISOString()), anio = Number(esta.slice(0, 4)), n = Number(cuantos);
  const actual = historial(id, anio, true), sirve = f => d.ahora - new Date(f.dia) > EN_JUEGO;
  const torneos = () => [...new Set(todas.map(f => f.torneo))];
  let previa = [], todas = (actual ?? []).filter(sirve);
  const contarlos = () => {
    const deTorneo = torneos().includes(cuenta), vistas = [], r = { banca: 0, revisando: 0 };
    const filas = todas.filter(f => (sede === "todos" || f.sede === sede)
      && (deTorneo ? f.torneo === cuenta : cuenta === "club" ? !f.seleccion : cuenta === "seleccion" ? f.seleccion : true));
    for (const f of filas.toReversed()) {
      if (vistas.length === n || (cuantos === "temporada" && temporada(f.dia) !== esta)) break;
      const si = jugo(id, actual.includes(f) ? anio : anio - 1, f);
      if (si === false) { r.banca++; continue; }
      if (si === undefined) r.revisando++;
      vistas.unshift(f);
    }
    return { vistas, ...r };
  };
  let r = contarlos();
  // La temporada pasada se pide solo si hace falta para completar lo que se eligió.
  if (actual && (cuantos === "dos" || r.vistas.length < n)) {
    previa = historial(id, anio - 1);
    const hay = new Set(todas.map(f => f.evento));
    todas = [...(previa ?? []).filter(f => !hay.has(f.evento)), ...todas].sort((a, b) => a.dia.localeCompare(b.dia));
    r = contarlos();
  }
  return { ...r, todas, torneos: torneos(), esta, estado: actual === undefined ? "buscando" : actual === null ? "fallo" : previa === undefined ? "previa" : "listo" };
}

const lineaDe = g => g.lineas[g.metrica] ?? METRICAS[g.metrica][2][2];
export const guardarLinea = (g, x) => { g.lineas[g.metrica] = x; };

function rivalDe(d, f) {
  const equipo = equipoDe(d, f.rival);
  return equipo ? nombre(d, equipo) : f.contra;
}
const resultado = ([a, b]) => (a > b ? "ganó" : a === b ? "empató" : "perdió");

function globoDe(d, f) {
  return globo(`${fecha(f.dia.slice(0, 10), true)} · ${rivalDe(d, f)}, ${f.sede === "casa" ? "en casa" : "fuera"}`, [
    ["", "Tiros", f.tiros], ["uno", "A puerta", f.puerta], ["", "Goles", f.goles], ["", "Faltas", f.faltas], ["", `Marcador, ${resultado(f.marcador)}`, f.marcador.join("–")], ["", f.torneo, ""]]);
}

function barras(d, { vistas, esta }, g) {
  const linea = lineaDe(g), [, que] = METRICAS[g.metrica], n = vistas.length, ys = vistas.map(f => f[g.metrica]);
  const tope = Math.max(...ys, Math.ceil(linea) + 1), muchas = n > 20, apilada = g.metrica === "tiros", y = v => (100 * v) / tope;
  return html`${apilada && CLAVE_TIROS}
    ${plano(`barras${muchas ? " muchas" : ""}${apilada ? " apiladas" : ""} uno`, "Partido a partido, del más viejo al más nuevo", html`
      <span class="corte" style="bottom:${y(linea)}%"><small>${linea}</small></span>
      ${vistas.map((f, i) => html`<div class="zona${i > 0 && temporada(f.dia) !== temporada(vistas[i - 1].dia) && " cambia"}${i === n - 1 && " fin"}" data-globo="${globoDe(d, f)}">
        <i class="${ys[i] > linea && "pasa"}" style="height:${y(ys[i])}%"></i>${apilada && f.puerta > 0 && html`<u class="${ys[i] > linea && "pasa"}" style="height:${y(f.puerta)}%"></u>`}
        ${!muchas && html`<b style="bottom:${y(ys[i])}%">${ys[i]}</b>`}
        ${seRotula(i, n, muchas ? 4 : 10) && html`<small>${muchas ? fecha(f.dia.slice(0, 10)) : siglas(rivalDe(d, f))}</small>`}</div>`)}`)}
    ${numeros("numeros-jugador", ["Partido", "Tiros", "A puerta", "Goles", "Faltas"], vistas.toReversed().map(f =>
      [html`${rivalDe(d, f)} <small>${fecha(f.dia.slice(0, 10), temporada(f.dia) !== esta)} · ${f.sede}, ${f.torneo}</small>`, f.tiros, f.puerta, f.goles, f.faltas]))}
    ${nota(`Toca una barra para ver ese partido y todos sus ${que === "goles" ? "datos" : que}.`)}`;
}

// Qué tan seguido se pasa de cada línea: en total, en casa y fuera.
function curva({ vistas }, g) {
  const [, que, [minima, maxima]] = METRICAS[g.metrica], linea = lineaDe(g);
  const todas = Array.from({ length: maxima - minima + 1 }, (_, i) => minima + i), i = todas.indexOf(linea);
  const grupo = (lado, texto, filas, punteada) => ({ lado, nombre: texto, punteada, n: filas.length, valores: todas.map(x => (filas.length ? filas.filter(f => f[g.metrica] > x).length / filas.length : null)) });
  const series = [grupo("app", "Todos", vistas), ...(g.sede === "todos" ? [grupo("uno", "En casa", vistas.filter(f => f.sede === "casa")), grupo("dos", "Fuera", vistas.filter(f => f.sede === "fuera"))] : [])].filter(s => s.n);
  return grafica("curva", "Qué tan seguido pasa de cada línea", "", html`
    ${clave(series.map(s => ({ ...s, dato: `${pct(s.valores[i])} de ${s.n}` })))}
    ${lineas({ etiqueta: "Porcentaje por línea", eje: { desde: 0, hasta: 100, marcas: [0, 50, 100] }, sufijo: "%", corte: i, todos: true,
      series: series.map(s => ({ ...s, valores: s.valores.map(v => 100 * v) })), rotulos: todas,
      globos: todas.map((x, k) => globo(`Más de ${x} ${que}`, [...series.map(s => [s.lado, s.nombre, `${pct(s.valores[k])} (${Math.round(s.valores[k] * s.n)} de ${s.n})`]), ["", "Cuota justa", cuotaDeVeces(Math.round(series[0].valores[k] * series[0].n), series[0].n)]])) })}
    ${numeros("numeros-curva-jugador", ["Más de", ...series.map(s => s.nombre)], todas.map((x, k) => [x, ...series.map(s => pct(s.valores[k]))]))}`);
}

// En qué partidos rinde más: por sede y por torneo.
function repartido({ vistas }, g) {
  const linea = lineaDe(g), grupo = (texto, filas) => filas.length > 0 && { texto, n: filas.length, x: media(filas.map(f => f[g.metrica])), pasa: filas.filter(f => f[g.metrica] > linea).length };
  const torneos = [...Map.groupBy(vistas, f => f.torneo)].sort((a, b) => b[1].length - a[1].length);
  const lista = [grupo("En casa", vistas.filter(f => f.sede === "casa")), grupo("Fuera", vistas.filter(f => f.sede === "fuera")),
    grupo("Cuando su equipo gana", vistas.filter(f => resultado(f.marcador) === "ganó")), grupo("Cuando no gana", vistas.filter(f => resultado(f.marcador) !== "ganó")),
    ...(torneos.length > 1 ? torneos.map(([t, filas]) => grupo(t, filas)) : [])].filter(Boolean), tope = Math.max(...lista.map(x => x.x), 0.1);
  return grafica("repartido", "Dónde y cuándo", `${METRICAS[g.metrica][1]} por partido`, larga("mas-repartido", lista.map(x => html`<li><div class="fila puesto">
    <span><b>${x.texto}</b> <small>pasó de ${linea} en ${x.pasa} de ${x.n}</small></span><strong>${uno(x.x)}</strong><span class="medidor" aria-hidden="true"><i style="width:${(100 * x.x) / tope}%"></i></span></div></li>`), 7));
}

// Contra quién juega ahora su club y qué tanto le tiran a ese rival.
function proximo(d, { todas }, g) {
  const equipo = equipoDe(d, todas.findLast(f => !f.seleccion)?.equipo), e = d.rachas.find(x => x.equipo === equipo);
  if (!e) return "";
  const p = d.porJugar.find(x => x.liga === e.liga && [x.local, x.visita].includes(equipo));
  if (!p) return "";
  const rival = p.local === equipo ? p.visita : p.local, numero = d.escudos[rival]?.split("/")[1];
  const [r, antes] = [RECIBE[g.metrica] && recibe(d, e.liga, rival, g.metrica), todas.filter(f => f.rival === numero && f.jugo !== false).slice(-3).toReversed()], [, que] = METRICAS[g.metrica];
  return html`<section class="proximo">${rotulo("Su próximo partido", `${fecha(p.inicio.slice(0, 10))}, ${p.local === equipo ? "en casa" : "fuera"}`)}
    <a class="fila contra" href="${p.p ? ir("partido", p.id) : ir("comparar", p.liga, p.local, p.visita)}">${escudo(d, rival)}<span><b>${nombre(d, rival)}</b>
      <small>${r ? `Recibe ${uno(r.x)} ${que} por partido, ${r.puesto}.º de ${r.de}. La media de ${laLiga(e.liga)} es ${uno(r.liga)}.` : "Ver el partido"}</small></span></a>
    ${antes.length > 0 && nota(`Contra ${nombre(d, rival)}: ${antes.map(f => `${f[g.metrica]} el ${fecha(f.dia.slice(0, 10), true)}`).join(", ")}.`)}</section>`;
}

export function jugador(d, id, titulo, g) {
  const datos = partidosDe(d, id, g), { vistas, todas, torneos, estado, banca, revisando } = datos;
  const equipo = equipoDe(d, todas.findLast(f => !f.seleccion)?.equipo);
  const cabeza = html`<div class="ficha">${equipo && escudo(d, equipo)}<div><h1>${titulo}</h1><p>${equipo ? nombre(d, equipo) : "Jugador"}</p></div></div>`;
  if (estado === "buscando") return html`${cabeza}${nota("Buscando sus partidos…")}`;
  if (estado === "fallo") return html`${cabeza}${vacio("No se pudieron pedir sus partidos a ESPN.", "Revisa tu conexión y vuelve a entrar.")}`;
  const linea = lineaDe(g), [, que, [minima, maxima]] = METRICAS[g.metrica], ys = vistas.map(f => f[g.metrica]), n = ys.length;
  const pasaron = ys.filter(y => y > linea).length, ultima = ys.at(-1) > linea, corte = ys.toReversed().findIndex(y => y > linea !== ultima), van = corte < 0 ? n : corte;
  const hay = x => todas.some(f => f.seleccion === x), cuentas = [["", "Todos los torneos"], ...(hay(true) && hay(false) ? [["club", "Solo con su club"], ["seleccion", "Solo con su selección"]] : [])];
  const [tiros, puerta, goles] = ["tiros", "puerta", "goles"].map(k => sumar(vistas.map(f => f[k])));
  return html`${cabeza}
    <div class="mandos">${botones("segmento metricas", "jugador-metrica", "Qué dato", Object.entries(METRICAS).map(([k, [texto]]) => [k, texto]), g.metrica)}
      <div class="filtros">${botones("segmento", "jugador-sede", "Partidos que cuentan", VISTAS, g.sede)}
        ${menu("jugador-cuantos", "Partidos", opciones(CUANTOS, g.cuantos))}${menu("jugador-cuenta", "Cuentan", [opciones(cuentas, g.cuenta), torneos.length > 1 && grupos([["Un torneo", torneos.map(t => [t, t])]], g.cuenta)])}</div>
      <div class="linea"><label for="linea">Más de</label><output id="linea-leida" class="vivo" for="linea"><b>${linea}</b> ${que}<span>Pasó en <b>${pasaron} de ${n}</b>${
        // Mientras llega lo que falta el número se mueve, así que la cuota espera
        pasaron > 0 && estado === "listo" && !revisando && html`, cuota justa <b>${cuotaDeVeces(pasaron, n)}</b>`}</span></output>
        <input type="range" id="linea" data-accion="jugador-linea" min="${minima}" max="${maxima}" step="1" value="${linea}"></div></div>
    <div class="vivo" id="graficas-vivo">
      ${estado === "previa" && nota("Buscando también la temporada pasada…")}
      ${revisando > 0 && nota(`Revisando si jugó en ${contar(revisando, "partido", "partidos")}…`)}
      ${!n ? vacio("No hay partidos así.", "Prueba con otro torneo o con más partidos.") : html`
      ${tira([["Pasó", html`${pasaron}<i>/${n}</i>`, `${pct(pasaron / n)} de las veces`], ["Media", uno(media(ys)), `${que} por partido`],
        ["Ahora", van, `${seguidos(van).replace(/^\d+ /, "")} ${ultima ? "pasando" : "sin pasar"}`]])}
      <div class="rejilla">
        ${grafica("partido-a-partido", "Partido a partido", `más de ${linea}`, barras(d, datos, g))}
        ${proximo(d, datos, g)}
        ${curva(datos, g)}
        ${evolucion("media-jugador", "Cómo viene: tiros", [["app", "Tiros", "tiros"], ["uno", "A puerta", "puerta"]].map(([lado, texto, k]) =>
          ({ lado, nombre: texto, ys: vistas.map(f => f[k]), n })), media(vistas.map(f => f.tiros)), undefined, "Su media de tiros")}
        ${repartido(datos, g)}
        <section>${rotulo("Puntería", contar(tiros, "tiro", "tiros"))}${tira([["A puerta", tiros ? pct(puerta / tiros) : "–", `${puerta} de ${tiros} tiros`],
          ["Es gol", tiros ? pct(goles / tiros) : "–", `${goles} de ${tiros} tiros`], ["Sin tirar", vistas.filter(f => !f.tiros).length, `de ${contar(n, "partido", "partidos")}`]])}</section>
      </div>
      ${nota(`Es lo que ya pasó, no un pronóstico${n < 20 ? `, y son solo ${contar(n, "partido", "partidos")}` : ""}. La cuota justa suma un acierto y un fallo, para que pocos partidos no parezcan algo seguro. ESPN no dice cuántos minutos jugó: cuenta igual si entró de cambio.${
        banca ? ` No cuenta ${contar(banca, "partido", "partidos")} en que se quedó en la banca.` : ""}`)}`}
    </div>`;
}
