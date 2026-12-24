// El HTML de cada pantalla. Reciben los datos ya cargados ("d") y lo elegido; no tocan el documento.
import { cumple, historialDe, probabilidad, revisar } from "./escenarios.js";
import { mercadoDe, paso, rachaDe } from "./rachas.js";
import {
  contarRacha, cuando, cuotaJusta, dia, diaCorto, fecha, fraseRacha, hora, html, iniciales, LIGAS, MERCADOS,
  nombreMercado, nombreRacha, pct, RACHAS, seguidos, SIGLAS, TIPOS,
} from "./textos.js";

export const ir = (...partes) => `#/${partes.map(encodeURIComponent).join("/")}`;
const nombre = (d, equipo) => d.nombres[equipo] ?? equipo;
const duelo = (d, p) => `${nombre(d, p.local)} · ${nombre(d, p.visita)}`;
const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const sinDatos = "sin datos";
const pocosDatos = n => n < 100 && html`<em class="etiqueta">pocos datos</em>`;

// ---------- Piezas ----------

// Título de la pantalla y rótulo de una sección, con un dato opcional a la derecha.
export const titulo = (texto, dato) => html`<div class="titulo"><h1>${texto}</h1>${dato && html`<p>${dato}</p>`}</div>`;
const rotulo = (texto, dato) => html`<div class="rotulo"><h2>${texto}</h2>${dato && html`<p>${dato}</p>`}</div>`;

export const opciones = (lista, elegido) =>
  lista.map(([clave, texto]) => html`<option value="${clave}"${clave === elegido && html` selected`}>${texto}</option>`);
export const grupos = (lista, elegido) =>
  lista.map(([grupo, x]) => html`<optgroup label="${grupo}">${opciones(x, elegido)}</optgroup>`);
const menu = (accion, etiqueta, contenido) => html`
  <label class="campo"><span>${etiqueta}</span><select id="${accion}" data-accion="${accion}">${contenido}</select></label>`;

// Botones de los que se elige uno. La clase decide si se ven como pestañas o como pastillas.
const botones = (clase, accion, etiqueta, lista, elegido) => html`
  <div class="${clase}" role="group" aria-label="${etiqueta}">${lista.map(([clave, texto], i) => html`
    <button type="button" id="${accion}-${i}" data-accion="${accion}" data-valor="${clave}"
      aria-pressed="${String(clave === elegido)}">${texto}</button>`)}</div>`;
const VISTAS = [["todos", "Todos"], ["casa", "En casa"], ["fuera", "Fuera"]];

// Círculo con las iniciales. Los colores van por lado: "uno" es el local y "dos", la visita.
const circulo = (letras, lado = "") => html`<i class="circulo ${lado}" aria-hidden="true">${letras}</i>`;
const escudo = (texto, lado) => circulo(iniciales(texto), lado);

// Cifra protagonista: el signo de % va más chico y apagado.
const cifra = x => (x === undefined || x === null ? html`<small>${sinDatos}</small>` : html`${Math.round(100 * x)}<i>%</i>`);

// Barra 1X2 con sus tres cifras debajo. La más probable va en negrita.
const RESULTADOS = [["1", "uno"], ["X", "equis"], ["2", "dos"]];
function unoEquisDos(q, textos, cuota) {
  const mayor = Math.max(q["1"], q.X, q["2"]);
  return html`
    <div class="barra" aria-hidden="true">${RESULTADOS.map(([k, lado]) => html`<i class="${lado}" style="flex-grow:${100 * q[k]}"></i>`)}</div>
    <dl class="tercios resultado">${RESULTADOS.map(([k, lado], i) => html`
      <div class="${lado}${q[k] === mayor && " mayor"}"><dt>${textos[i]}</dt><dd>${cifra(q[k])}</dd>${cuota && html`<dd>justa ${cuotaJusta(q[k])}</dd>`}</div>`)}</dl>`;
}

// Tira de cifras: rótulo arriba, número grande y una nota que dice de dónde sale.
const tira = celdas => html`<dl class="tira">${celdas.map(([texto, numero, nota]) => html`
  <div><dt>${texto}</dt><dd>${numero}${nota && html`<small>${nota}</small>`}</dd></div>`)}</dl>`;

// Barra de 0 a 100 %. "marca" dibuja una raya de referencia.
const medidor = (x, marca) => html`<span class="medidor" aria-hidden="true"><i style="width:${100 * x}%"></i>${
  marca !== undefined && html`<b style="left:${100 * marca}%"></b>`}</span>`;

export const vacio = (texto, detalle) => html`<div class="vacio"><p>${texto}</p>${detalle && html`<p>${detalle}</p>`}</div>`;
const sinPartidos = antes => vacio(`${antes ?? ""}Los próximos partidos salen el viernes.`,
  "Si hay jornada entre semana, esos salen el martes.");

// ---------- Partidos ----------

const partido = (d, p) => {
  const inicio = new Date(p.inicio), [reloj, ...mitad] = hora(inicio).split(/\s/);
  const equipo = (clave, lado) => html`<span>${escudo(nombre(d, clave), lado)}${nombre(d, clave)}</span>`;
  return html`<li><a class="fila partido" href="${ir("partido", p.id)}">
    <p class="hora"><time datetime="${p.inicio}">${reloj} <small>${mitad.join(" ")}</small></time>${
      inicio <= d.ahora && html` <small>ya empezó</small>`}</p>
    <h3>${equipo(p.local, "uno")} ${equipo(p.visita, "dos")}</h3>
    ${unoEquisDos(p.p, ["1", "X", "2"])}
    <dl class="tercios">${[["+2.5 goles", p.p.mas25], ["Ambos marcan", p.p.ambos], ["+9.5 corners", p.p.corners95]].map(([texto, x]) => html`
      <div><dt>${texto}</dt><dd>${cifra(x)}</dd></div>`)}</dl>
  </a></li>`;
};

export function partidos(d, { liga, dia: elegido }) {
  const lista = d.partidos.filter(p => !liga || p.liga === liga);
  const dias = Map.groupBy(lista, p => new Date(p.inicio).toDateString());
  // Si el día elegido no tiene partidos de esta liga, se abre el del próximo partido.
  const proximo = lista.find(p => new Date(p.inicio) > d.ahora) ?? lista[0];
  const abierto = dias.has(elegido) ? elegido : proximo && new Date(proximo.inicio).toDateString();
  const delDia = dias.get(abierto) ?? [];
  return html`
    ${lista.length ? html`<h1 class="oculto">Partidos</h1>${botones("dias", "dia", "Día",
      [...dias].map(([k, x]) => [k, diaCorto(new Date(x[0].inicio), d.ahora)]), abierto)}` : titulo("Partidos")}
    <div class="ligas" role="group" aria-label="Liga">${["", ...Object.keys(LIGAS)].map(k => {
      const n = d.partidos.filter(p => !k || p.liga === k).length;
      return html`<button type="button" id="liga-${k}" data-accion="liga" data-valor="${k}" aria-pressed="${String(k === liga)}"${!n && html` class="sin"`}>
        ${circulo(k ? SIGLAS[k] : n)}${k ? LIGAS[k].replace(" League", "") : "Todas"}</button>`;
    })}</div>
    ${lista.length ? html`${rotulo(dia(new Date(delDia[0].inicio)), contar(delDia.length, "partido", "partidos"))}
      ${Object.keys(LIGAS).map(k => [k, delDia.filter(p => p.liga === k)]).filter(([, x]) => x.length).map(([k, x]) => html`
        <section class="liga"><h2>${circulo(SIGLAS[k])}${LIGAS[k]} <small>${x.length}</small></h2>
          <ul class="lista doble">${x.map(p => partido(d, p))}</ul></section>`)}`
      : sinPartidos(liga && d.partidos.length ? `No hay partidos de ${LIGAS[liga]} por ahora. ` : "")}`;
}

// ---------- Detalle ----------

// Tabla de mercados con dos lados: el "sí" con probabilidad x y el "no" con 1 - x.
// El segundo porcentaje sale de restar el primero, para que siempre sumen 100.
const dosLados = (encabezado, [si, no], filas) => html`
  <section>${filas.every(([, x]) => x === undefined)
    ? html`${rotulo(encabezado)}<p class="nota">Sin datos: a uno de los dos equipos le falta historial.</p>`
    : html`<table class="lados">
      <thead><tr><th scope="col">${encabezado}</th><th scope="col">${si}</th><th scope="col">${no}</th></tr></thead>
      <tbody>${filas.map(([texto, x]) => html`<tr><th scope="row">${texto}</th>${[[x, Math.round(100 * x)], [1 - x, 100 - Math.round(100 * x)]].map(([y, entero]) => html`
        <td${y >= 0.5 && html` class="mayor"`}>${entero}% <small>${cuotaJusta(y)}</small></td>`)}</tr>`)}</tbody>
    </table>`}</section>`;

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

export function detalle(d, p, { parte, hechos: vista }) {
  const q = p.p;
  const [local, visita] = [nombre(d, p.local), nombre(d, p.visita)];
  const inicio = new Date(p.inicio);
  const lineas = (base, cifras, sufijo = "") => cifras.map(x => [x + sufijo, q[base + String(x).replace(".", "")]]);
  const { goles, corners, amarillas } = p.esperados;
  // En pantallas anchas se ven las tres partes a la vez; en el teléfono, la que diga la pestaña.
  const seccion = (clave, contenido) => html`<div class="parte ${clave}${clave === parte && " abierta"}">${contenido}</div>`;
  return html`
    <div class="cabecera">
      <p class="etiqueta-liga">${LIGAS[p.liga]}</p><p>${dia(inicio)}, ${hora(inicio)}</p>
      <h1 class="cruce"><span>${escudo(local, "uno")}${local} <small>En casa</small></span>
        ${p.real ? html`<b>${p.real.goles.join("–")}</b>` : html`<small>vs</small>`}
        <span>${escudo(visita, "dos")}${visita} <small>Fuera</small></span></h1>
      ${p.real && html`<p class="final">Terminó ${p.real.goles.join("-")}, con ${p.real.corners} corners y ${
        p.real.amarillas} amarillas. El pronóstico es el de antes del partido.</p>`}
    </div>
    ${botones("pestanas", "parte", "Partes del partido", [["resumen", "Resumen"], ["mercados", "Mercados"], ["rachas", "Rachas"]], parte)}
    <div class="partes">
      ${seccion("resumen", html`
        <section>${rotulo("Pronóstico 1X2")}${unoEquisDos(q, [`Gana ${local}`, "Empate", `Gana ${visita}`], true)}</section>
        <section>${rotulo("Doble oportunidad")}${tira([["1X", q["1"] + q.X], ["12", q["1"] + q["2"]], ["X2", q.X + q["2"]]]
          .map(([texto, x]) => [texto, cifra(x), `justa ${cuotaJusta(x)}`]))}</section>
        <section>${rotulo("Marcadores más probables")}<ul class="casillas">${p.marcadores.map(([texto, x]) => html`
          <li><b>${texto}</b> <small>${pct(x)}</small></li>`)}</ul></section>
        <section>${rotulo("Lo esperado por equipo")}${espejo(local, visita, [["Goles", goles, 4], ["Corners", corners, 10], ["Amarillas", amarillas, 4]])}</section>`)}
      ${seccion("mercados", html`
        ${dosLados("Goles", ["Más", "Menos"], [...lineas("mas", [1.5, 2.5, 3.5]), ...lineas("mitad", [0.5, 1.5], " en la 1.ª mitad")])}
        ${dosLados("Quién marca", ["Sí", "No"], [["Ambos", q.ambos], [local, q.marca_local], [visita, q.marca_visita]])}
        ${dosLados("Corners", ["Más", "Menos"], lineas("corners", [8.5, 9.5, 10.5]))}
        ${dosLados("Amarillas", ["Más", "Menos"], lineas("amarillas", [3.5, 4.5, 5.5]))}
        <p class="nota">Junto a cada porcentaje va su cuota justa: 1 dividido entre la probabilidad.</p>`)}
      ${seccion("rachas", html`
        ${rotulo("Rachas")}
        ${botones("segmento", "hechos", "Partidos que cuentan", [["todos", "Todos"], ["sede", "En casa y fuera"]], vista)}
        <table class="lados comparar">
          <thead><tr><td></td>${[[p.local, local, "uno"], [p.visita, visita, "dos"]].map(([clave, texto, lado]) => html`
            <th scope="col"><a href="${ir("equipo", p.liga, clave)}">${escudo(texto, lado)}${texto}</a></th>`)}</tr></thead>
          <tbody>${TIPOS.filter(([tipo]) => !tipo.startsWith("no ")).map(([tipo, texto]) => html`
            <tr><th scope="row">${texto}</th>${[p.hechos.local[vista], p.hechos.visita[vista]].map(h => celdaRacha(h.n, h[tipo]))}</tr>`)}</tbody>
        </table>
        <p class="nota">“4 sin” son 4 partidos seguidos en los que no pasó. ${vista === "sede"
          ? `Cuenta los de ${local} en casa y los de ${visita} fuera.` : "Cuenta los de liga de esta temporada."}</p>`)}
    </div>`;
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

export function escenarios(d, propios) {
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
      : "Ahora no hay partidos próximos: salen el viernes. Mientras tanto puedes ver cómo le ha ido a cada escenario."}</p>
    ${propios.length > 0 && html`<section>${rotulo("Los tuyos")}<ul class="lista doble">${propios.map(fila)}</ul></section>`}
    <section>${rotulo("Los de la app")}<ul class="lista doble">${d.escenarios.map(fila)}</ul></section>
    <a class="boton" href="${ir("crear")}">Crear un escenario</a>`;
}

function comoLeFue(e, historial) {
  if (historial === undefined) return html`<p class="nota">Calculando su historial…</p>`;
  if (historial === null) return html`<p class="nota">No se pudo bajar el historial. Revisa tu conexión y vuelve a entrar.</p>`;
  const { n, cumplido, dicho } = historialDe(Object.values(historial), e);
  if (!n) return html`<p class="nota">Ningún partido terminado de esta temporada lo ha cumplido.</p>`;
  return html`${tira([["Se dio", html`${cumplido.toFixed(1)}<i>%</i>`], ["La app decía", html`${dicho.toFixed(1)}<i>%</i>`], ["Partidos", n]])}
    ${n < 100 && html`<p class="nota">${pocosDatos(n)} Con menos de 100 partidos, siempre hay alguna combinación que acertó por suerte. No muevas los límites por este número.</p>`}`;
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

// El próximo partido que cuenta para la racha y lo que la app da a que siga.
function siguiente(d, { liga, equipo }, tipo, vista) {
  const suyos = d.proximos.filter(p => p.liga === liga && [p.local, p.visita].includes(equipo));
  const p = suyos.find(x => vista === "todos" || (vista === "casa") === (x.local === equipo));
  if (!p) return { texto: suyos.length ? `Su próximo partido es ${vista === "casa" ? "fuera" : "en casa"}` : "Sin próximo partido publicado" };
  const lado = p.local === equipo ? "local" : "visita";
  const x = probabilidad(mercadoDe(tipo, lado), p.p);
  return { texto: `${nombre(d, lado === "local" ? p.visita : p.local)}, ${lado === "local" ? "en casa" : "fuera"}`, x };
}

export function rachas(d, { tipo, vista, liga, minimo }) {
  const tipos = tipo ? [tipo] : TIPOS.map(t => t[0]);
  const lista = d.rachas.filter(e => !liga || e.liga === liga)
    .flatMap(e => tipos.map(t => ({ e, tipo: t, ...rachaDe(e[vista], t) })))
    .filter(r => r.seguidos >= minimo)
    .sort((a, b) => b.seguidos - a.seguidos || b.veces / b.n - a.veces / a.n || a.e.equipo.localeCompare(b.e.equipo));
  return html`
    ${titulo("Rachas", contar(lista.length, "racha", "rachas"))}
    <div class="filtros">
      ${menu("rachas-tipo", "Racha", [html`<option value="">Todas</option>`, grupos(RACHAS, tipo)])}
      ${menu("rachas-liga", "Liga", opciones([["", "Todas"], ...Object.entries(LIGAS)], liga))}
      ${menu("rachas-minimo", "Seguidos", opciones(Array.from({ length: 14 }, (_, i) => [i + 2, `${i + 2} o más`]), minimo))}
      ${botones("segmento", "rachas-vista", "Partidos que cuentan", VISTAS, vista)}
    </div>
    ${lista.length ? html`<ol class="lista">${lista.map(r => {
      const { texto, x } = siguiente(d, r.e, r.tipo, vista);
      return html`<li><a class="fila racha" href="${ir("equipo", r.e.liga, r.e.equipo, r.tipo, vista)}">
        <strong>${r.seguidos}</strong>
        <span><b>${nombre(d, r.e.equipo)}</b>
          <span>${contarRacha(r.seguidos, r.tipo, vista).replace(/^\d+ /, "")} <small>${r.veces} de ${r.n}</small></span></span>
        <small>${x !== undefined && "Sigue: "}${texto}</small>
        ${x !== undefined && html`<strong>${cifra(x)} <small>la app</small></strong>`}</a></li>`;
    })}</ol>` : vacio("Ningún equipo tiene una racha así.", "Baja el mínimo de partidos seguidos o cambia los filtros.")}`;
}

export function equipo(d, e, tipo, vista) {
  const jugados = e.ultimos.filter(fila => vista === "todos" || fila[2] === vista);
  const { n, veces, seguidos: racha } = rachaDe(e[vista], tipo);
  const { texto, x } = siguiente(d, e, tipo, vista);
  const casilla = fila => paso(tipo, fila) ? html`<i class="marca si" role="img" aria-label="Sí">✓</i>` : html`<i class="marca no" role="img" aria-label="No">✗</i>`;
  return html`
    <div class="ficha">${escudo(nombre(d, e.equipo))}<div><h1>${nombre(d, e.equipo)}</h1>
      <p>${LIGAS[e.liga]} · ${contar(e.todos.n, "partido", "partidos")}</p></div></div>
    <div class="filtros">${menu("equipo-tipo", "Racha", grupos(RACHAS, tipo))}${botones("segmento", "equipo-vista", "Partidos que cuentan", VISTAS, vista)}</div>
    ${n ? html`<section>
      <ol class="cuadros" aria-label="Últimos partidos, del más viejo al más nuevo">${jugados.slice(-10).map(fila => html`<li>${casilla(fila)}</li>`)}</ol>
      ${tira([["Seguidos", racha, racha ? contarRacha(racha, tipo, vista).replace(/^\d+ seguidos? /, "") : "no se dio en el último"],
        ["Esta temporada", html`${veces}<i>/${n}</i>`, `${pct(veces / n)} de las veces`],
        ["La app da", x === undefined ? "–" : cifra(x), texto]])}
    </section>
    <section>${rotulo("Partidos de la temporada", jugados.length)}<table class="temporada">
      <thead><tr><td></td><th scope="col">Rival</th><th scope="col">Goles</th>
        <th scope="col"><abbr title="Goles en la primera mitad">1.ª</abbr></th><th scope="col"><abbr title="Corners de los dos equipos">Cor</abbr></th>
        <th scope="col"><abbr title="Amarillas de los dos equipos">Am</abbr></th></tr></thead>
      <tbody>${jugados.toReversed().map(fila => {
        const [cuandoFue, rival, sede, favor, contra, mitad, corners, amarillas] = fila;
        return html`<tr><td>${casilla(fila)}</td><th scope="row">${nombre(d, rival)} <small>${fecha(cuandoFue)} · ${sede}</small></th>
          <td>${favor}-${contra}</td><td>${mitad}</td><td>${corners}</td><td>${amarillas}</td></tr>`;
      })}</tbody></table>
      <p class="nota">Goles del equipo primero. 1.ª son los goles de la primera mitad; corners y amarillas suman los dos equipos.</p></section>`
    : html`<p class="nota">Todavía no ha jugado partidos así esta temporada.</p>`}`;
}

// ---------- Ranking ----------

export function ranking(d, mercado) {
  const lista = d.proximos.map(p => [p, probabilidad(mercado, p.p)]).filter(([, x]) => x !== null).sort((a, b) => b[1] - a[1]);
  const faltan = d.proximos.length - lista.length;
  return html`
    ${titulo("Ranking", contar(lista.length, "partido", "partidos"))}
    <div class="filtros">${menu("ranking", "Mercado", grupos(MERCADOS, mercado))}</div>
    ${lista.length ? html`<ol class="lista">${lista.map(([p, x], i) => html`
      <li><a class="fila puesto" href="${ir("partido", p.id)}"><i>${i + 1}</i>
        <span><b>${duelo(d, p)}</b> <small>${LIGAS[p.liga]} · ${cuando(new Date(p.inicio))}</small></span>
        <strong>${cifra(x)} <small>justa ${cuotaJusta(x)}</small></strong>${medidor(x)}</a></li>`)}</ol>` : !d.proximos.length && sinPartidos()}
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
  if (a === undefined) return html`${titulo("Aciertos")}${vacio("Cargando aciertos…")}`;
  if (a === null) return html`${titulo("Aciertos")}${vacio("No se pudieron bajar los aciertos.", "Revisa tu conexión y vuelve a entrar.")}`;
  const tramos = a.tramos.filter(t => t.mercado === mercado);
  const n = tramos.reduce((s, t) => s + t.n, 0);
  const media = campo => html`${(tramos.reduce((s, t) => s + t.n * t[campo], 0) / n).toFixed(1)}<i>%</i>`;
  return html`
    ${titulo("Aciertos", contar(a.partidos, "partido", "partidos"))}
    <div class="filtros">${menu("aciertos", "Mercado", opciones(COMPARADOS, mercado))}</div>
    ${n ? html`${tira([["Acertó", media("cumplido")], ["La app decía", media("dicho")], ["Partidos", n]])}
      ${pocosDatos(n) && html`<p class="nota">${pocosDatos(n)}</p>`}
      <section>${rotulo("Por tramos")}
        <p class="clave"><span><i class="lleno"></i>Lo que pasó</span><span><i class="raya"></i>Lo que dijo la app</span></p>
        <table class="tramos"><thead><tr><th scope="col">Cuando la app dijo</th><th scope="col">Dijo</th><th scope="col">Pasó</th><th scope="col">Partidos</th></tr></thead>
          <tbody>${tramos.map(t => html`<tr><th scope="row">${t.desde}–${t.desde === 90 ? 100 : t.desde + 9}% ${pocosDatos(t.n)}${medidor(t.cumplido / 100, t.dicho / 100)}</th>
            <td>${t.dicho.toFixed(1)}%</td><td class="mayor">${t.cumplido.toFixed(1)}%</td><td>${t.n}</td></tr>`)}</tbody></table>
        <p class="nota">Mientras más cerca quede la barra de la raya, más confiable es el porcentaje.</p></section>`
      : vacio("Todavía no hay partidos terminados.")}
    <p class="nota">${a.reconstruidos} de los ${a.partidos} partidos terminados son reconstruidos: se calcularon después de jugarse, solo con datos anteriores a ese día.</p>`;
}
