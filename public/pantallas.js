// El HTML de cada pantalla. Reciben los datos ya cargados ("d") y lo elegido; no tocan el documento.
import { cumple, historialDe, probabilidad, revisar, seDio } from "./escenarios.js";
import { acumulado, calibracion, delEquipo, duelo as enfrentar, enlaceComparar, filasDe, forma, recientes, tablero } from "./graficas.js";
import { jugadoresDe, pestanasRachas } from "./jugadores.js";
import { clavePick } from "./picks.js";
import {
  botones, cifra, circulo, conPestanas, contar, duelo, escudo, esFavorito, estrella, filaJugado, filaRacha, grupos, idDe, ir, larga, medidor, menu, nombre,
  opciones, partido, pocosDatos, proximoDe, puesto, rotulo, sinDatos, sinPartidos, tira, titulo, unoEquisDos, vacio, VISTAS,
} from "./piezas.js";
import { filaPick, pestanasPicks } from "./mis-picks.js";
import { paso, rachaDe, siguiente } from "./rachas.js";
import { resumen } from "./resumen.js";
import {
  contarRacha, cuando, cuotaJusta, dia, diaCorto, fecha, fraseRacha, hora, html, laLiga, LIGAS, MERCADOS, nombreMercado, nombreRacha,
  pct, RACHAS, seguidos, SIGLAS, temporada, TIPOS,
} from "./textos.js";

// ---------- Partidos ----------

// "★" es una liga más en los filtros: la de tus favoritos.
const FAVORITOS = "★";
const deLiga = (d, liga) => p => (liga === FAVORITOS ? esFavorito(d, p) : !liga || p.liga === liga);
const sinPartidosDe = liga => `No hay partidos de ${liga === FAVORITOS ? "tus equipos" : laLiga(liga)} en los próximos días.`;

// Los que ya se jugaron se van: quedan los de las últimas dos horas, que siguen en la cancha, y los que faltan.
const DURA = 2 * 36e5;

// Los de los últimos tres días con partidos, del más nuevo al más viejo: los que tienen resultado salen de las rachas y
// los que todavía no, de "esperando". El id se arma igual que en con_clave() del motor.
const DIAS_JUGADOS = 3;
function jugados(d) {
  const desde = new Date(d.ahora - 10 * 864e5).toISOString().slice(0, 10);
  const conResultado = d.rachas.flatMap(e => e.ultimos.map((f, i) => ({ f, i })).filter(({ f }) => f[2] === "casa" && f[0] >= desde).map(({ f, i }) => {
    const [dia, visita, , gl, gv, , corners, amarillas] = f, vez = e.ultimos.slice(0, i + 1).filter(x => x[1] === visita && x[2] === "casa").length;
    const t = temporada(dia), id = `${e.liga}-${t.slice(2, 4)}${t.slice(5)}-${e.equipo}-${visita}${vez > 1 ? `-${vez}` : ""}`;
    return { id, dia, liga: e.liga, local: e.equipo, visita, real: { goles: [gl, gv], corners, amarillas } };
  }));
  const hay = new Set(conResultado.map(p => p.id));
  const sinResultado = [...d.esperando, ...d.partidos].filter(p => d.ahora - new Date(p.inicio) >= DURA && !hay.has(p.id))
    .map(({ id, inicio, liga, local, visita }) => ({ id, dia: inicio.slice(0, 10), liga, local, visita, real: null }));
  const lista = [...conResultado, ...sinResultado], dias = [...new Set(lista.map(p => p.dia))].sort().slice(-DIAS_JUGADOS);
  return lista.filter(p => dias.includes(p.dia)).sort((a, b) => b.dia.localeCompare(a.dia) || nombre(d, a.local).localeCompare(nombre(d, b.local)));
}

export function partidos(d, { liga, dia: elegido }) {
  const vigentes = [...d.partidos, ...d.pendientes].filter(p => d.ahora - new Date(p.inicio) < DURA).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const lista = vigentes.filter(deLiga(d, liga));
  const dias = Map.groupBy(lista, p => new Date(p.inicio).toDateString());
  const yaJugados = jugados(d);
  const pestanas = [d.proximos.length && ["resumen", "Resumen"], ...[...dias].map(([k, x]) => [k, diaCorto(new Date(x[0].inicio), d.ahora)]),
    yaJugados.length && ["jugados", "Jugados"]].filter(Boolean);
  // Si el día elegido no tiene partidos de esta liga, se abre el del próximo partido.
  const proximo = lista.find(p => new Date(p.inicio) > d.ahora) ?? lista[0];
  const abierto = pestanas.some(([k]) => k === elegido) ? elegido : proximo && new Date(proximo.inicio).toDateString();
  const encabezado = pestanas.length ? html`<h1 class="oculto">Partidos</h1>${botones("dias", "dia", "Día", pestanas, abierto)}` : titulo("Partidos");
  if (abierto === "resumen") return html`${encabezado}${resumen(d)}`;

  const deJugados = abierto === "jugados", cuentan = deJugados ? yaJugados : vigentes;
  const delDia = dias.get(abierto) ?? [], favoritos = delDia.filter(p => esFavorito(d, p));
  const grupo = (icono, texto, x, aparte) => x.length > 0 && html`<section class="liga"><h2>${icono}${texto} <small>${x.length}</small></h2>
    <ul class="lista doble">${x.map(p => partido(d, p, aparte && LIGAS[p.liga]))}</ul></section>`;
  const filtro = html`<div class="ligas" role="group" aria-label="Liga">${["", FAVORITOS, ...Object.keys(LIGAS)].map(k => {
      const n = cuentan.filter(deLiga(d, k)).length;
      return html`<button type="button" id="liga-${k}" data-accion="liga" data-valor="${k}" aria-pressed="${String(k === liga)}"${!n && html` class="sin"`}>
        ${circulo(k ? SIGLAS[k] ?? k : n)}${k === FAVORITOS ? "Favoritos" : k ? LIGAS[k].replace(" League", "") : "Todas"}</button>`;
    })}</div>`;
  if (deJugados) {
    const suyos = [...Map.groupBy(yaJugados.filter(deLiga(d, liga)), p => p.dia)];
    return html`${encabezado}${filtro}
      ${suyos.map(([k, x]) => html`<section>${rotulo(dia(new Date(`${k}T12:00`)), contar(x.length, "partido", "partidos"))}
        <ul class="lista doble">${x.map(p => filaJugado(d, p))}</ul></section>`)}
      ${suyos.length ? html`<p class="nota">Toca un partido para ver qué daba la app y en qué acertó.</p>`
        : vacio(`No hay partidos recientes de ${liga === FAVORITOS ? "tus equipos" : laLiga(liga)}.`, "Aquí salen los de los últimos tres días con partidos.")}`;
  }
  return html`${encabezado}
    ${filtro}
    ${delDia.length > 0 && html`${rotulo(dia(new Date(delDia[0].inicio)), contar(delDia.length, "partido", "partidos"))}
      ${grupo(circulo(FAVORITOS), "Tus favoritos", favoritos, true)}
      ${Object.keys(LIGAS).map(k => grupo(circulo(SIGLAS[k]), LIGAS[k], delDia.filter(p => p.liga === k && !favoritos.includes(p))))}`}
    ${!lista.length && (liga === FAVORITOS && !d.favoritos.size
      ? vacio("Todavía no tienes favoritos.", "Agrega un equipo aquí o toca la estrella en su página o en un partido.")
      : vigentes.length ? vacio(sinPartidosDe(liga), "Aquí salen los de hoy y los tres días que siguen.") : sinPartidos())}
    ${liga === FAVORITOS && tusEquipos(d)}`;
}

function tusEquipos(d) {
  const tuyos = d.rachas.filter(e => d.favoritos.has(e.equipo));
  const faltan = Object.keys(LIGAS).map(k => [LIGAS[k], d.rachas.filter(e => e.liga === k && !d.favoritos.has(e.equipo)).map(e => [e.equipo, nombre(d, e.equipo)])]);
  return html`<section>${rotulo("Tus equipos", tuyos.length)}
    <ul class="lista doble">${tuyos.map(e => html`<li class="equipo"><a href="${ir("equipo", e.liga, e.equipo)}">${escudo(d, e.equipo)}
      <span><b>${nombre(d, e.equipo)}</b> <small>${LIGAS[e.liga]}</small></span></a>${estrella(d, e.equipo)}</li>`)}</ul>
    <div class="filtros agregar">${menu("favorito", "Agregar un equipo", [html`<option value="">Elige uno</option>`, grupos(faltan)])}</div></section>`;
}

// ---------- Detalle ----------

// Tabla de mercados con dos lados: el "sí" con probabilidad x y el "no" con 1 - x. Cada fila trae su texto y sus dos
// mercados. El segundo porcentaje sale de restar el primero, para que siempre sumen 100. Antes de que empiece el
// partido, cada uno es un botón para guardarlo en tus picks.
function dosLados(d, p, encabezado, [si, no], filas) {
  const abierto = new Date(p.inicio) > d.ahora, guardados = new Set(d.picks.map(clavePick));
  const celda = (mercado, y, entero, ok = null) => {
    const clave = clavePick({ partido: p.id, mercado });
    const texto = html`${ok !== null && html`<i class="marca ${ok ? "si" : "no"}" role="img" aria-label="${ok ? "Se dio" : "No se dio"}">${ok ? "✓" : "✗"}</i>`}${
      entero}% <small>${cuotaJusta(y)}</small>`;
    return abierto ? html`<td><button type="button" class="cuota${y >= 0.5 && " mayor"}" id="${idDe("pick", mercado)}" data-accion="pick" data-valor="${clave}"
      aria-pressed="${String(guardados.has(clave))}" aria-label="${nombreMercado(mercado)}, ${entero}%, justa ${cuotaJusta(y)}">${texto}</button></td>`
      : html`<td${y >= 0.5 && html` class="mayor"`}>${texto}</td>`;
  };
  if (filas.every(([, mercado]) => p.p[mercado] === undefined)) {
    return html`<section>${rotulo(encabezado)}<p class="nota">Sin datos: a uno de los dos equipos le falta historial.</p></section>`;
  }
  return html`<section><table class="lados${abierto && " guardar"}">
    <thead><tr><th scope="col">${encabezado}</th><th scope="col">${si}</th><th scope="col">${no}</th></tr></thead>
    <tbody>${filas.map(([texto, mercado, contrario = `no ${mercado}`]) => {
      const x = p.p[mercado], entero = Math.round(100 * x);
      // Con el resultado, la marca va en el lado que la app veía más probable. Es la misma cuenta que en Aciertos.
      const [a, b] = !p.real || x === undefined ? [] : x >= 0.5 ? [seDio(mercado, p.real)] : [undefined, seDio(contrario, p.real)];
      return html`<tr><th scope="row">${texto}</th>${x === undefined ? html`<td colspan="2">${sinDatos}</td>` : [celda(mercado, x, entero, a), celda(contrario, 1 - x, 100 - entero, b)]}</tr>`;
    })}</tbody></table></section>`;
}

// Lo esperado, enfrentado: la barra del local crece hacia la izquierda y la de la visita hacia la derecha.
// El tope de cada barra es fijo, para poder comparar un partido con otro.
const espejo = (local, visita, filas) => html`<table class="espejo">
  <thead class="oculto"><tr><th scope="col">${local}</th><td></td><th scope="col">${visita}</th></tr></thead>
  <tbody>${filas.map(([texto, x, tope]) => {
    const [a, b] = (x ?? []).map(y => html`<span class="carril"><i style="width:${Math.min(100, (100 * y) / tope)}%"></i></span>`);
    return x ? html`<tr><td class="uno"><b>${x[0].toFixed(1)}</b>${a}</td><th scope="row">${texto}</th><td class="dos">${b}<b>${x[1].toFixed(1)}</b></td></tr>`
      : html`<tr><td></td><th scope="row">${texto}</th><td><small>${sinDatos}</small></td></tr>`;
  })}</tbody></table>`;

// "2 seguidos" si viene pasando, "4 sin" si no.
const celdaRacha = (n, [veces, racha]) => html`<td${Math.abs(racha) >= 5 && html` class="mayor"`}>${
  racha > 0 ? seguidos(racha) : racha < 0 ? `${-racha} sin` : "–"} <small>${veces} de ${n}</small></td>`;

export function detalle(d, p, { parte, hechos: vista, graficas, ordenJugadores, recientes: deQuien }) {
  const [local, visita] = [nombre(d, p.local), nombre(d, p.visita)];
  const inicio = new Date(p.inicio), suyos = d.picks.filter(x => x.partido === p.id);
  const lineas = (base, cifras, sufijo = "") => cifras.map(x => [x + sufijo, base + String(x).replace(".", "")]);
  const mercados = (...x) => dosLados(d, p, ...x);
  const { goles, corners, amarillas } = p.esperados;
  const sedes = accion => botones("segmento", accion, "Partidos que cuentan", [["todos", "Todos"], ["sede", "En casa y fuera"]], vista);
  // De un partido que ya se jugó, las gráficas solo cuentan lo que había antes.
  const hasta = p.real ? p.inicio.slice(0, 10) : undefined;
  const ultimos = clave => forma(filasDe(d.rachas.find(e => e.liga === p.liga && e.equipo === clave), "todos", hasta).slice(-5));
  return html`
    <div class="cabecera">
      <p class="etiqueta-liga">${LIGAS[p.liga]}</p><p>${dia(inicio)}, ${hora(inicio)}</p>
      <h1 class="cruce"><span>${escudo(d, p.local, "uno")}${local} <small>En casa</small>${ultimos(p.local)}</span>
        ${p.real ? html`<b>${p.real.goles.join("–")}</b>` : html`<small>vs</small>`}
        <span>${escudo(d, p.visita, "dos")}${visita} <small>Fuera</small>${ultimos(p.visita)}</span></h1>
      ${estrella(d, p.local)}${estrella(d, p.visita)}
      ${p.real && html`<p class="final">Terminó ${p.real.goles.join("-")}, con ${p.real.corners} corners y ${
        p.real.amarillas} amarillas. El pronóstico es el de antes del partido.</p>`}
      ${!p.real && inicio <= d.ahora && html`<p class="final">Ya empezó. El resultado sale cuando llegue a los datos.</p>`}
    </div>
    ${suyos.length > 0 && html`<section>${rotulo("Tus picks en este partido", suyos.length)}<ul class="lista doble">${suyos.map(x => filaPick(d, x))}</ul></section>`}
    ${conPestanas("parte", "Partes del partido", [
      ["resumen", "Resumen", html`
        <section>${rotulo("Pronóstico 1X2")}${unoEquisDos(p.p, [`Gana ${local}`, "Empate", `Gana ${visita}`], true)}</section>
        ${recientes(d, p, hasta, deQuien)}
        <section>${rotulo("Marcadores más probables")}<ul class="casillas">${p.marcadores.map(([texto, x]) => html`
          <li><b>${texto}</b> <small>${pct(x)}</small></li>`)}</ul>${tablero(p, local, visita)}</section>
        <section>${rotulo("Lo esperado por equipo")}${espejo(local, visita, [["Goles", goles, 4], ["Corners", corners, 10], ["Amarillas", amarillas, 4]])}</section>
`],
      ["graficas", "Gráficas", html`
        ${rotulo("Gráficas")}${sedes("graficas-sede")}
        ${enfrentar(d, { liga: p.liga, equipos: [p.local, p.visita], partido: p, hasta }, graficas, vista)}`],
      ["mercados", "Mercados", html`
        <p class="nota">${inicio > d.ahora && "Toca un porcentaje para guardarlo en tus picks. "}Junto a cada uno va su cuota justa: 1 dividido entre la probabilidad.${
          p.real && " La marca dice si se dio el lado que la app veía más probable."}</p>
        ${mercados("Resultado", ["Sí", "No"], [[`Gana ${local}`, "1", "X2"], ["Empate", "X", "12"], [`Gana ${visita}`, "2", "1X"]])}
        ${mercados("Goles", ["Más", "Menos"], [...lineas("mas", [1.5, 2.5, 3.5]), ...lineas("mitad", [0.5, 1.5], " en la 1.ª mitad")])}
        ${mercados("Quién marca", ["Sí", "No"], [["Ambos", "ambos"], [local, "marca_local"], [visita, "marca_visita"]])}
        ${p.p.ambos === undefined && html`<p class="nota">En ${laLiga(p.liga)} la app no da “ambos marcan”: en tres temporadas acertó menos que decir siempre que sí.</p>`}
        ${mercados("Corners", ["Más", "Menos"], lineas("corners", [8.5, 9.5, 10.5]))}
        ${mercados("Amarillas", ["Más", "Menos"], lineas("amarillas", [3.5, 4.5, 5.5]))}`],
      ["rachas", "Rachas", html`
        ${rotulo("Rachas")}${sedes("hechos")}
        <table class="lados comparar">
          <thead><tr><td></td>${[[p.local, local, "uno"], [p.visita, visita, "dos"]].map(([clave, texto, lado]) => html`
            <th scope="col"><a href="${ir("equipo", p.liga, clave)}">${escudo(d, clave, lado)}${texto}</a></th>`)}</tr></thead>
          <tbody>${TIPOS.filter(([tipo]) => !tipo.startsWith("no ")).map(([tipo, texto]) => html`
            <tr><th scope="row">${texto}</th>${[p.hechos.local[vista], p.hechos.visita[vista]].map(h => celdaRacha(h.n, h[tipo]))}</tr>`)}</tbody>
        </table>
        <p class="nota">“4 sin” son 4 partidos seguidos en los que no pasó. ${vista === "sede"
          ? `Cuenta los de ${local} en casa y los de ${visita} fuera.` : "Cuenta los de liga de esta temporada."}</p>`],
      ["jugadores", "Jugadores", jugadoresDe(d, [{ liga: p.liga, equipo: p.local, lado: "uno", rival: p.visita }, { liga: p.liga, equipo: p.visita, lado: "dos", rival: p.local }],
        ordenJugadores, parte === "jugadores", "parte")],
    ], parte)}`;
}

// ---------- Escenarios ----------

// Qué mira una condición, con los nombres de los equipos si se conocen.
function describir({ campo, signo }, local = "El local", visita = "La visita") {
  const [quien, vista, evento, racha] = campo.split(".");
  if (campo === "p.diferencia") return "Distancia entre el 1 y el 2";
  if (quien === "p") return `${nombreMercado(vista)}, según la app`;
  const equipo = quien === "local" ? local : visita;
  const lugar = vista === "todos" ? "" : quien === "local" ? " en casa" : " fuera";
  if (racha) return `${equipo}${lugar}, seguidos ${fraseRacha(signo === ">=" ? evento : `no ${evento}`)}`;
  const texto = nombreRacha(evento);
  return ["gana", "empata", "pierde", "marca", "recibe"].includes(evento)
    ? `${equipo} ${texto.toLowerCase()}${lugar}` : `${texto} con ${equipo.replace(/^(El|La) /, x => x.toLowerCase())}${lugar}`;
}

const pide = ({ campo, signo, limite }) =>
  campo.endsWith(".racha") ? `${Math.abs(limite)} o más`
  : `${limite}${campo === "p.diferencia" ? " puntos" : "%"} o ${signo === ">=" ? "más" : "menos"}`;

function dato({ campo, valor }, p) {
  const [quien, vista, evento] = campo.split(".");
  if (campo === "p.diferencia") return `${valor} puntos`;
  if (campo.endsWith(".racha")) return Math.abs(valor);
  if (quien === "p") return `${Math.round(valor)}%`;
  const h = p.hechos[quien][vista];
  return html`${Math.round(valor)}% <small>${h[evento][0]} de ${h.n}</small>`;
}

const partes = e => e.condiciones.map(([campo, signo, limite]) => ({ campo, signo, limite }));

export function escenarios(d) {
  // La raya de la izquierda se enciende si hay partidos que lo cumplen.
  const fila = e => {
    const n = d.proximos.filter(p => cumple(p, e)).length;
    const [primera, ...resto] = partes(e);
    return html`<li><a class="fila senal${n > 0 && " hay"}" href="${ir("escenario", e.id)}">
      <span><b>${e.nombre}</b> <small>${describir(primera)}: ${pide(primera)}${
        resto.length > 0 && (resto.length === 1 ? ", y otra condición" : `, y otras ${resto.length} condiciones`)}</small></span>
      <strong>${n} <small>${n === 1 ? "partido" : "partidos"}</small></strong></a></li>`;
  };
  return html`
    ${titulo("Escenarios", contar(d.proximos.length, "partido próximo", "partidos próximos"))}
    <p class="nota">${d.proximos.length
      ? "Cuántos de los partidos próximos cumplen todas las condiciones de cada escenario."
      : "Ahora no hay partidos próximos. Mientras tanto puedes ver cómo le ha ido a cada escenario."}</p>
    ${d.propios.length > 0 && html`<section>${rotulo("Los tuyos")}<ul class="lista doble">${d.propios.map(fila)}</ul></section>`}
    <section>${rotulo("Los de la app")}<ul class="lista doble">${d.escenarios.map(fila)}</ul></section>
    <a class="boton" href="${ir("crear")}">Crear un escenario</a>`;
}

function comoLeFue(e, historial) {
  if (historial === undefined) return html`<p class="nota">Calculando su historial…</p>`;
  if (historial === null) return html`<p class="nota">No se pudo bajar el historial. Revisa tu conexión y vuelve a entrar.</p>`;
  const { n, cumplido, dicho, casos } = historialDe(Object.values(historial), e);
  if (!n) return html`<p class="nota">Ningún partido terminado de esta temporada lo ha cumplido.</p>`;
  return html`${tira([["Se dio", html`${cumplido.toFixed(1)}<i>%</i>`], ["La app decía", html`${dicho.toFixed(1)}<i>%</i>`], ["Partidos", n]])}
    ${n < 100 && html`<p class="nota">${pocosDatos(n)} Con menos de 100 partidos, siempre hay alguna combinación que acertó por suerte. No muevas los límites por este número.</p>`}
    ${acumulado(casos)}`;
}

export function escenario(d, e, historial, propio) {
  const lista = d.proximos.filter(p => cumple(p, e));
  return html`
    ${titulo(e.nombre)}
    <div class="columnas">
      <section>${rotulo("Condiciones")}
        <ul class="condiciones pedidas">${partes(e).map(c => html`<li><span>${describir(c)}</span> <b>${pide(c)}</b></li>`)}</ul></section>
      <section>${rotulo("Cómo le ha ido esta temporada")}${comoLeFue(e, historial)}</section>
    </div>
    ${propio && html`<div class="acciones"><a class="boton suave" href="${ir("crear", e.id)}">Editar</a>
      <button type="button" class="boton suave" data-accion="borrar" data-valor="${e.id}">Borrar</button></div>`}
    <section>${rotulo(lista.length === 1 ? "1 partido lo cumple" : `${lista.length} partidos lo cumplen`)}
      ${lista.length ? html`<ul class="lista doble">${lista.map(p => html`
        <li><a class="fila senal hay" href="${ir("partido", p.id)}">
          <span><small>${LIGAS[p.liga]} · ${cuando(new Date(p.inicio))}</small> <b>${duelo(d, p)}</b></span>
          <strong>${cifra(probabilidad(e.mercado, p.p))} <small>la app</small></strong>
          <ul class="condiciones">${revisar(p, e).map(c => html`<li><i class="marca si">✓</i>
            <span>${describir(c, nombre(d, p.local), nombre(d, p.visita))} <small>pide ${pide(c)}</small></span> <b>${dato(c, p)}</b></li>`)}</ul>
        </a></li>`)}</ul>`
        : d.proximos.length ? vacio("Ninguno de los partidos próximos cumple todas las condiciones.") : sinPartidos()}
    </section>`;
}

// ---------- Rachas ----------

const LIGAS_FILTRO = [["", "Todas"], [FAVORITOS, "★ Tus favoritos"], ...Object.entries(LIGAS)];

export function rachas(d, { tipo, vista, liga, minimo, juegan }) {
  const tipos = tipo ? [tipo] : TIPOS.map(t => t[0]);
  const lista = d.rachas.filter(e => (liga === FAVORITOS ? d.favoritos.has(e.equipo) : !liga || e.liga === liga))
    .flatMap(e => tipos.map(t => ({ e, tipo: t, ...rachaDe(e[vista], t) })))
    .filter(r => r.seguidos >= minimo && (!juegan || siguiente(d.porJugar, r.e, r.tipo, vista).p))
    .sort((a, b) => b.seguidos - a.seguidos || b.veces / b.n - a.veces / a.n || a.e.equipo.localeCompare(b.e.equipo));
  return html`
    ${pestanasRachas("rachas")}
    <div class="filtros">
      ${menu("rachas-tipo", "Racha", [html`<option value="">Todas</option>`, grupos(RACHAS, tipo)])}
      ${menu("rachas-liga", "Liga", opciones(LIGAS_FILTRO, liga))}
      ${menu("rachas-minimo", "Seguidos", opciones(Array.from({ length: 14 }, (_, i) => [i + 2, `${i + 2} o más`]), minimo))}
      ${botones("segmento", "rachas-juegan", "Equipos", [["si", "Los que juegan"], ["", "Todos los equipos"]], juegan)}
      ${botones("segmento", "rachas-vista", "Partidos que cuentan", VISTAS, vista)}
    </div>
    ${rotulo("Rachas en curso", contar(lista.length, "racha", "rachas"))}
    ${lista.length ? larga("mas-rachas", lista.map(r => filaRacha(d, r, vista)), 50)
      : juegan ? vacio("Ningún equipo con una racha así juega en los próximos días.", "Elige “Todos los equipos” o baja el mínimo de partidos seguidos.")
      : vacio("Ningún equipo tiene una racha así.", "Baja el mínimo de partidos seguidos o cambia los filtros.")}`;
}

export function equipo(d, e, tipo, vista, { parteEquipo, graficas, ordenJugadores }) {
  const jugados = e.ultimos.filter(fila => vista === "todos" || fila[2] === vista);
  const { n, veces, seguidos: racha } = rachaDe(e[vista], tipo);
  const { texto, x } = proximoDe(d, e, tipo, vista);
  const casilla = fila => paso(tipo, fila) ? html`<i class="marca si" role="img" aria-label="Sí">✓</i>` : html`<i class="marca no" role="img" aria-label="No">✗</i>`;
  return html`
    <div class="ficha">${escudo(d, e.equipo)}<div><h1>${nombre(d, e.equipo)}</h1>
      <p>${LIGAS[e.liga]} · ${contar(e.todos.n, "partido", "partidos")}</p>${forma(e.ultimos.slice(-5))}</div>${estrella(d, e.equipo)}</div>
    <div class="filtros">${botones("segmento", "equipo-vista", "Partidos que cuentan", VISTAS, vista)}</div>
    ${n ? conPestanas("parte-equipo", "Partes del equipo", [
      ["racha", "Racha", html`<div class="filtros">${menu("equipo-tipo", "Racha", grupos(RACHAS, tipo))}</div>
      <ol class="cuadros" aria-label="Últimos partidos, del más viejo al más nuevo">${jugados.slice(-10).map(fila => html`<li>${casilla(fila)}</li>`)}</ol>
      ${tira([["Seguidos", racha, racha ? contarRacha(racha, tipo, vista).replace(/^\d+ seguidos? /, "") : "no se dio en el último"],
        ["Esta temporada", html`${veces}<i>/${n}</i>`, `${pct(veces / n)} de las veces`],
        ["La app da", x === undefined ? "–" : cifra(x), texto]])}`],
      ["graficas", "Gráficas", html`${rotulo("Gráficas")}${delEquipo(d, e, graficas, vista)}${enlaceComparar(e.liga, e.equipo, rival(d, e))}`],
      ["jugados", "Partidos", html`${rotulo("Partidos de la temporada", jugados.length)}<table class="temporada">
      <thead><tr><td></td><th scope="col">Rival</th><th scope="col">Goles</th>
        <th scope="col"><abbr title="Goles en la primera mitad">1.ª</abbr></th><th scope="col"><abbr title="Corners de los dos equipos">Cor</abbr></th>
        <th scope="col"><abbr title="Amarillas de los dos equipos">Am</abbr></th></tr></thead>
      <tbody>${jugados.toReversed().map(fila => {
        const [cuandoFue, rival, sede, favor, contra, mitad, corners, amarillas] = fila;
        return html`<tr><td>${casilla(fila)}</td><th scope="row">${nombre(d, rival)} <small>${fecha(cuandoFue)} · ${sede}</small></th>
          <td>${favor}-${contra}</td><td>${mitad}</td><td>${corners}</td><td>${amarillas}</td></tr>`;
      })}</tbody></table>
      <p class="nota">Goles del equipo primero. 1.ª son los goles de la primera mitad; corners y amarillas suman los dos equipos.</p>`],
      ["jugadores", "Jugadores", jugadoresDe(d, [{ liga: e.liga, equipo: e.equipo, lado: "uno" }], ordenJugadores, parteEquipo === "jugadores", "parte-equipo")],
    ], parteEquipo)
    : html`<p class="nota">Todavía no ha jugado partidos así esta temporada.</p>`}`;
}

// Con quién se compara de entrada: su próximo rival o, si no hay, el último.
function rival(d, { liga, equipo, ultimos }) {
  const p = d.porJugar.find(x => x.liga === liga && [x.local, x.visita].includes(equipo));
  return p ? (p.local === equipo ? p.visita : p.local) : ultimos.at(-1)[1];
}

export function comparar(d, liga, a, b, { graficas }) {
  const lista = sin => opciones(d.rachas.filter(e => e.liga === liga && e.equipo !== sin).map(e => [e.equipo, nombre(d, e.equipo)]), sin === a ? b : a);
  return html`
    ${titulo("Comparar", LIGAS[liga])}
    <div class="filtros">${menu("comparar-a", "Primer equipo", lista(b))}${menu("comparar-b", "Segundo equipo", lista(a))}</div>
    ${enfrentar(d, { liga, equipos: [a, b] }, graficas, "todos")}`;
}

// ---------- Ranking ----------

export function ranking(d, { mercado, liga }) {
  const deEsta = d.proximos.filter(deLiga(d, liga));
  const lista = deEsta.map(p => [p, probabilidad(mercado, p.p)]).filter(([, x]) => x !== null).sort((a, b) => b[1] - a[1]);
  const faltan = deEsta.length - lista.length;
  return html`
    ${titulo("Ranking", contar(lista.length, "partido", "partidos"))}
    <div class="filtros">${menu("ranking", "Mercado", grupos(MERCADOS, mercado))}${menu("ranking-liga", "Liga", opciones(LIGAS_FILTRO, liga))}</div>
    ${lista.length ? html`<ol class="lista">${lista.map(([p, x], i) =>
      puesto(d, p, x, html`<b>${duelo(d, p)}</b> <small>${LIGAS[p.liga]} · ${cuando(new Date(p.inicio))}</small>`, html`<i>${i + 1}</i>`))}</ol>`
      : !d.proximos.length ? sinPartidos() : !deEsta.length && vacio(sinPartidosDe(liga))}
    ${faltan > 0 && html`<p class="nota">${faltan === 1 ? "Falta 1 partido" : `Faltan ${faltan} partidos`} sin datos de este mercado.</p>`}`;
}

// ---------- Aciertos ----------

const lineas = (base, cifras, que) => cifras.map(x => [base + String(x).replace(".", ""), `Más o menos de ${x} ${que}`]);
const COMPARADOS = [
  ["1X2", "1X2, el resultado más probable"], ["ambos", "Ambos marcan, sí o no"],
  ["marca_local", "Marca el local, sí o no"], ["marca_visita", "Marca la visita, sí o no"],
  ...lineas("mas", [1.5, 2.5, 3.5], "goles"), ...lineas("mitad", [0.5, 1.5], "goles en la 1.ª mitad"),
  ...lineas("corners", [8.5, 9.5, 10.5], "corners"), ...lineas("amarillas", [3.5, 4.5, 5.5], "amarillas"),
];

export function aciertos(a, mercado) {
  if (a === undefined) return html`${pestanasPicks("aciertos")}${vacio("Cargando aciertos…")}`;
  if (a === null) return html`${pestanasPicks("aciertos")}${vacio("No se pudieron bajar los aciertos.", "Revisa tu conexión y vuelve a entrar.")}`;
  const tramos = a.tramos.filter(t => t.mercado === mercado);
  const n = tramos.reduce((s, t) => s + t.n, 0);
  const media = campo => html`${(tramos.reduce((s, t) => s + t.n * t[campo], 0) / n).toFixed(1)}<i>%</i>`;
  return html`
    ${pestanasPicks("aciertos")}
    ${rotulo("Los pronósticos de la app", contar(a.partidos, "partido", "partidos"))}
    <div class="filtros">${menu("aciertos", "Mercado", opciones(COMPARADOS, mercado))}</div>
    ${n ? html`${tira([["Acertó", media("cumplido")], ["La app decía", media("dicho")], ["Partidos", n]])}
      ${pocosDatos(n) && html`<p class="nota">${pocosDatos(n)}</p>`}
      <div class="columnas"><section>${rotulo("Dicho contra cumplido")}${calibracion(tramos)}</section>
      <section>${rotulo("Por tramos")}
        <p class="clave"><span><i class="lleno"></i>Lo que pasó</span><span><i class="raya"></i>Lo que dijo la app</span></p>
        <table class="tramos"><thead><tr><th scope="col">Cuando la app dijo</th><th scope="col">Dijo</th><th scope="col">Pasó</th><th scope="col">Partidos</th></tr></thead>
          <tbody>${tramos.map(t => html`<tr><th scope="row">${t.desde}–${t.desde === 90 ? 100 : t.desde + 9}% ${pocosDatos(t.n)}${medidor(t.cumplido / 100, t.dicho / 100)}</th>
            <td>${t.dicho.toFixed(1)}%</td><td class="mayor">${t.cumplido.toFixed(1)}%</td><td>${t.n}</td></tr>`)}</tbody></table>
        <p class="nota">Mientras más cerca quede la barra de la raya, más confiable es el porcentaje.</p></section></div>`
      : vacio("Todavía no hay partidos terminados.")}
    <p class="nota">${a.reconstruidos} de los ${a.partidos} partidos terminados son reconstruidos: se calcularon después de jugarse, solo con datos anteriores a ese día.</p>`;
}
