// Arranque de la app: baja los datos, decide qué pantalla va y responde a los toques.
import { cumple } from "./escenarios.js";
import { aBorrador, aEscenario, cambiar, condicionNueva, formulario } from "./formulario.js";
import { ocultar } from "./globo.js";
import * as espn from "./espn.js";
import { claveLinea } from "./graficas.js";
import { copia, guardar, leer, restaurar } from "./guardado.js";
import { buscador, guardarLinea, jugador, partidosDe } from "./jugadores.js";
import { cuadroPick, misPicks } from "./mis-picks.js";
import * as pantallas from "./pantallas.js";
import { clavePick, nuevoPick, resolver } from "./picks.js";
import { contar, escudos, ir, titulo, vacio } from "./piezas.js";
import { cuando, html } from "./textos.js";

const main = document.querySelector("main");
const volver = document.getElementById("volver");
const cuadro = Object.assign(document.createElement("dialog"), { id: "cuadro" });
cuadro.setAttribute("aria-labelledby", "cuadro-titulo");
cuadro.setAttribute("closedby", "any"); // se cierra también al tocar fuera
document.body.append(cuadro);

// ---------- Datos ----------

let datos = null, cargadoEn = 0;
let aparte = {}; // historial, aciertos y temporadas anteriores: se bajan solo al abrir la pantalla que los usa

async function bajar(ruta) {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
}

async function cargar() {
  const [pronosticos, rachas, escenarios, nombres, escudos] = await Promise.all(
    ["datos/pronosticos.json", "datos/rachas.json", "escenarios.json", "equipos.json", "escudos.json"].map(bajar));
  datos = { generado: new Date(pronosticos.generado), partidos: pronosticos.partidos, pendientes: pronosticos.pendientes ?? [], esperando: pronosticos.esperando ?? [], rachas: rachas.equipos, escenarios, nombres, escudos };
  aparte = {};
  cargadoEn = Date.now();
  resolverPicks();
}

function resolverPicks() {
  const picks = leer("picks");
  if (picks.length) guardar("picks", resolver(picks, datos.rachas));
}

// Devuelve el archivo si ya se bajó. Si no, lo pide y vuelve a dibujar al llegar.
// undefined quiere decir que viene en camino; null, que falló.
function pedir(nombre) {
  const lote = aparte;
  if (!(nombre in lote)) {
    lote[nombre] = undefined;
    bajar(`datos/${nombre}.json`).catch(() => null).then(x => {
      lote[nombre] = x;
      if (lote === aparte) dibujar();
    });
  }
  return lote[nombre];
}

// ---------- Pantallas ----------

const estado = {
  liga: "", dia: "resumen", parte: "resumen", parteEquipo: "racha", hechos: "todos", aciertos: "1X2", recientes: "", borrador: null, aviso: "",
  graficas: { metrica: "goles", de: "total", cuantos: "10", lineas: {} },
  rachas: { tipo: "", vista: "todos", liga: "", minimo: 5, juegan: "si" },
  ranking: { mercado: "ambos", liga: "" },
  ordenJugadores: "tiros", busqueda: "", buscado: "",
  jugador: { metrica: "tiros", cuantos: "10", cuenta: "", sede: "todos", lineas: {} },
};

const ruta = () => {
  try {
    return location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  } catch {
    return [""];
  }
};
const noEsta = vacio("Esto ya no está aquí.", html`<a href="#/">Ver los próximos partidos</a>`);
const cumplen = d => {
  const n = d.proximos.filter(p => cumple(p, aEscenario(estado.borrador))).length;
  return `${n === 1 ? "Lo cumple 1" : `Lo cumplen ${n}`} de los ${d.proximos.length} partidos próximos.`;
};

// Las gráficas piden también las dos temporadas anteriores de esa liga.
const conAnteriores = (d, liga) => ({ ...d, anteriores: pedir(`anteriores-${liga}`) });

// Los últimos jugadores que se vieron, para no tener que buscarlos otra vez.
function recordar(d, id, nombre) {
  const vistos = leer("jugadores"), numero = partidosDe(d, id, estado.jugador).todas.findLast(f => !f.seleccion)?.equipo;
  const club = numero && espn.equipoDe(d, numero);
  if (!nombre || !numero || vistos[0]?.id === id) return;
  guardar("jugadores", [{ id, nombre, equipo: club ? d.nombres[club] ?? club : "" }, ...vistos.filter(x => x.id !== id)].slice(0, 8));
}

// Cada ruta: título, pestaña a la que pertenece y qué se dibuja.
const RUTAS = {
  "": ["Partidos", "", d => pantallas.partidos(d, estado)],
  partido: ["Partido", "", (d, id) => {
    const p = d.partidos.find(x => x.id === id);
    if (p) return pantallas.detalle(conAnteriores(d, p.liga), p, estado);
    const historial = pedir("historial"); // ya empezó: queda en el historial, con su resultado si terminó
    if (historial === undefined) return vacio("Buscando el partido…");
    const jugado = historial?.[id];
    return jugado ? pantallas.detalle(conAnteriores(d, jugado.liga), { id, ...jugado }, estado) : noEsta;
  }],
  escenarios: ["Escenarios", "escenarios", d => pantallas.escenarios(d)],
  escenario: ["Escenario", "escenarios", (d, id) => {
    const mio = d.propios.find(e => e.id === id), e = mio ?? d.escenarios.find(x => x.id === id);
    return e ? pantallas.escenario(d, e, pedir("historial"), Boolean(mio)) : noEsta;
  }],
  crear: ["Tu escenario", "escenarios", (d, id) => {
    const e = d.propios.find(x => x.id === id);
    if (estado.borrador?.id !== e?.id || !estado.borrador) {
      estado.borrador = e ? aBorrador(e) : { nombre: "", mercado: "ambos", minimo: 5, condiciones: [condicionNueva("ambos")] };
    }
    return html`${titulo("Tu escenario")}${formulario(estado.borrador, cumplen(d))}`;
  }],
  rachas: ["Rachas", "rachas", d => pantallas.rachas(d, estado.rachas)],
  equipo: ["Equipo", "rachas", (d, liga, equipo, tipo = "ambos", vista = "todos") => {
    const e = d.rachas.find(x => x.liga === liga && x.equipo === equipo);
    return e ? pantallas.equipo(conAnteriores(d, liga), e, tipo, vista, estado) : noEsta;
  }],
  comparar: ["Comparar", "rachas", (d, liga, a, b) => {
    const esta = equipo => d.rachas.some(x => x.liga === liga && x.equipo === equipo);
    return esta(a) && esta(b) && a !== b ? pantallas.comparar(conAnteriores(d, liga), liga, a, b, estado) : noEsta;
  }],
  jugadores: ["Jugadores", "rachas", d => buscador(d, estado, leer("jugadores"))],
  jugador: ["Jugador", "rachas", (d, id, nombre) => {
    if (!/^\d+$/.test(id)) return noEsta;
    recordar(d, id, nombre);
    return jugador(d, id, nombre ?? "Jugador", estado.jugador);
  }],
  ranking: ["Ranking", "ranking", d => pantallas.ranking(d, estado.ranking)],
  picks: ["Picks", "picks", d => misPicks(d, estado.aviso)],
  aciertos: ["Aciertos", "picks", () => pantallas.aciertos(pedir("aciertos"), estado.aciertos)],
};
const SIN_VOLVER = ["", "escenarios", "rachas", "jugadores", "ranking", "picks", "aciertos"];

const actual = () => RUTAS[ruta()[0]] ?? RUTAS[""];
function contenido() {
  const ahora = new Date(), porJugar = p => new Date(p.inicio) > ahora;
  return actual()[2]({
    ...datos, ahora, proximos: datos.partidos.filter(porJugar),
    // Con los que todavía no tienen cuotas, y por eso tampoco pronóstico
    porJugar: [...datos.partidos, ...datos.pendientes].filter(porJugar).sort((a, b) => a.inicio.localeCompare(b.inicio)),
    propios: leer("escenarios"), picks: leer("picks"), favoritos: new Set(leer("favoritos")),
  }, ...ruta().slice(1));
}

// Las tablas "Ver en números" que estaban abiertas siguen abiertas al redibujar.
function conservarAbiertas(cambiar) {
  const abiertas = [...main.querySelectorAll("details[open]")].map(x => x.id);
  ocultar();
  cambiar();
  for (const id of abiertas) document.getElementById(id)?.setAttribute("open", "");
}

function dibujar() {
  if (!datos) return;
  const nombre = ruta()[0], [pantalla, pestana] = actual();
  const ahora = new Date();
  const foco = document.activeElement?.id;

  const todo = html`${ahora - datos.generado > 864e5 && html`<p class="aviso"><b>Los datos tienen más de 24 horas.</b> Son del ${
    cuando(datos.generado)}, así que puede que no tengas conexión o que la tarea de GitHub no haya corrido.</p>`}${contenido()}`.texto;
  conservarAbiertas(() => { main.innerHTML = todo; });

  document.title = `${pantalla} · Pronósticos`;
  document.getElementById("generado").textContent = `Datos del ${cuando(datos.generado)}`;
  volver.hidden = SIN_VOLVER.includes(nombre) || !RUTAS[nombre];
  volver.href = `#/${pestana}`;
  // Con pasos atrás la flecha regresa a la pantalla anterior, que puede ser de otra pestaña
  volver.lastChild.textContent = profundidad > 0 ? "Volver" : RUTAS[pestana][0];
  document.getElementById("nombre").hidden = !volver.hidden;
  for (const a of document.querySelectorAll("nav a")) {
    if (a.getAttribute("href") === `#/${pestana}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  // Al redibujar se pierde el foco y el desplazamiento de los días y las ligas: se devuelven a su lugar.
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
  for (const x of main.querySelectorAll(":is(.dias, .ligas, .metricas, .pestanas) [aria-pressed=true]")) {
    x.parentElement.scrollLeft = x.offsetLeft - (x.parentElement.clientWidth - x.offsetWidth) / 2;
  }
}

// Al arrastrar un control solo se cambia lo que depende de él: si se redibujara todo, se soltaría. Los cambios
// seguidos se juntan en uno, para que no se trabe en un teléfono lento.
let enCola;
function refrescar() {
  cancelAnimationFrame(enCola);
  enCola = requestAnimationFrame(() => {
    const nuevo = document.createElement("template");
    nuevo.innerHTML = contenido().texto;
    conservarAbiertas(() => {
      for (const x of main.querySelectorAll(".vivo")) x.replaceWith(nuevo.content.getElementById(x.id) ?? x);
    });
  });
}

async function abrir() {
  escudos.error.clear(); // los que fallaron, por ejemplo sin conexión, se vuelven a pedir
  try {
    await cargar();
    dibujar();
  } catch (error) {
    console.error(error);
    if (datos) dibujar(); // sin conexión, al menos se van los partidos que ya se jugaron
    else {
      main.innerHTML = html`${vacio("No se pudieron cargar los datos.", "Revisa tu conexión.")}
        <button type="button" class="boton" data-accion="reintentar">Reintentar</button>`.texto;
    }
  }
}

// El escudo tapa las iniciales cuando termina de bajar; si falla, se quita y quedan ellas.
for (const tipo of ["load", "error"]) {
  document.addEventListener(tipo, e => {
    if (!e.target.matches?.(".circulo img")) return;
    escudos[tipo].add(e.target.src);
    if (tipo === "load") e.target.parentElement.classList.add("listo");
    else e.target.remove();
  }, true); // estos eventos no suben por el documento: hay que oírlos al bajar
}

// ---------- Picks ----------

let abierto = null; // el pick que se ve en el cuadro
function abrirPick(clave) {
  const guardado = leer("picks").find(x => clavePick(x) === clave), corte = clave.lastIndexOf("|");
  const p = datos.partidos.find(x => x.id === clave.slice(0, corte));
  if (!guardado && !p) return;
  abierto = guardado ?? nuevoPick(p, clave.slice(corte + 1));
  cuadro.innerHTML = cuadroPick(datos, abierto, { guardado: Boolean(guardado), conEnlace: ruta()[0] !== "partido" }).texto;
  cuadro.returnValue = "";
  cuadro.showModal();
}

cuadro.addEventListener("close", () => {
  const { returnValue } = cuadro;
  if (!returnValue) return;
  const lista = leer("picks"), i = lista.findIndex(x => clavePick(x) === clavePick(abierto));
  if (returnValue === "guardar") lista[i < 0 ? lista.length : i] = { ...abierto, cuota: Number(document.getElementById("cuota").value) || null };
  else if (i >= 0) lista.splice(i, 1);
  guardar("picks", lista);
  dibujar();
});

// ---------- Copia de seguridad ----------

function bajarCopia() {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([copia()], { type: "application/json" }));
  enlace.download = `pronosticos-${new Date().toLocaleDateString("sv")}.json`; // en Suecia la fecha se escribe 2026-12-25
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60e3);
}

async function subirCopia(archivo) {
  try {
    const { picks, favoritos, escenarios } = restaurar(await archivo.text());
    resolverPicks();
    estado.aviso = picks + favoritos + escenarios
      ? `Se agregaron ${contar(picks, "pick", "picks")}, ${contar(favoritos, "favorito", "favoritos")} y ${contar(escenarios, "escenario", "escenarios")}.`
      : "Todo lo que trae esa copia ya estaba aquí.";
  } catch {
    estado.aviso = "Ese archivo no es una copia de esta app.";
  }
  dibujar();
}

// ---------- Navegación ----------

// Al ir hacia adelante se empieza arriba; al volver, donde se había quedado.
history.scrollRestoration = "manual";
const alturas = new Map();
let anterior = location.hash, adelante = false, profundidad = 0;

addEventListener("hashchange", () => {
  alturas.set(anterior, scrollY);
  anterior = location.hash;
  profundidad = adelante ? profundidad + 1 : Math.max(0, profundidad - 1);
  for (const k in aparte) if (aparte[k] === null) delete aparte[k]; // lo que falló se vuelve a pedir
  espn.reintentar();
  if (ruta()[0] !== "crear") estado.borrador = null;
  estado.aviso = "";
  cuadro.close();
  dibujar();
  scrollTo(0, adelante ? 0 : alturas.get(anterior) ?? 0);
  if (adelante) main.focus({ preventScroll: true });
  adelante = false;
});

// ---------- Toques ----------

// Cambia el equipo que se ve sin sumar pasos al botón de atrás.
function verEquipo(tipo, vista) {
  const [, liga, equipo, tipoActual = "ambos", vistaActual = "todos"] = ruta();
  history.replaceState(null, "", ir("equipo", liga, equipo, tipo ?? tipoActual, vista ?? vistaActual));
  anterior = location.hash;
}

function verDuelo(cambio) {
  const [, liga, a, b] = ruta(), nuevo = { a, b, ...cambio };
  history.replaceState(null, "", ir("comparar", liga, nuevo.a, nuevo.b));
  anterior = location.hash;
}

const ACCIONES = {
  liga: x => { estado.liga = x; },
  dia: x => { estado.dia = x; },
  parte: x => { estado.parte = x; },
  hechos: x => { estado.hechos = x; },
  "graficas-sede": x => { estado.hechos = x; },
  "parte-equipo": x => { estado.parteEquipo = x; },
  metrica: x => { estado.graficas.metrica = x; },
  de: x => { estado.graficas.de = x; },
  cuantos: x => { estado.graficas.cuantos = x; },
  linea: x => { estado.graficas.lineas[claveLinea(estado.graficas)] = Number(x); },
  "comparar-a": a => verDuelo({ a }),
  "comparar-b": b => verDuelo({ b }),
  ranking: x => { estado.ranking.mercado = x; },
  "ranking-liga": x => { estado.ranking.liga = x; },
  aciertos: x => { estado.aciertos = x; },
  "rachas-tipo": x => { estado.rachas.tipo = x; },
  "rachas-liga": x => { estado.rachas.liga = x; },
  "rachas-vista": x => { estado.rachas.vista = x; },
  "rachas-minimo": x => { estado.rachas.minimo = Number(x); },
  "rachas-juegan": x => { estado.rachas.juegan = x; },
  recientes: x => { estado.recientes = x; },
  "equipo-tipo": x => verEquipo(x),
  "equipo-vista": x => verEquipo(undefined, x),
  agregar: () => { estado.borrador.condiciones.push(condicionNueva(estado.borrador.mercado)); },
  quitar: i => { estado.borrador.condiciones.splice(i, 1); },
  borrar: id => {
    if (!confirm("¿Borrar este escenario?")) return;
    guardar("escenarios", leer("escenarios").filter(e => e.id !== id));
    if (profundidad) history.back(); else location.replace("#/escenarios");
  },
  favorito: equipo => {
    const lista = leer("favoritos");
    if (equipo) guardar("favoritos", lista.includes(equipo) ? lista.filter(x => x !== equipo) : [...lista, equipo]);
  },
  "orden-jugadores": x => { estado.ordenJugadores = x; },
  "jugador-metrica": x => { estado.jugador.metrica = x; },
  "jugador-cuantos": x => { estado.jugador.cuantos = x; },
  "jugador-cuenta": x => { estado.jugador.cuenta = x; },
  "jugador-sede": x => { estado.jugador.sede = x; },
  "jugador-linea": x => guardarLinea(estado.jugador, Number(x)),
  "elegir-favoritos": () => { Object.assign(estado, { liga: "★", dia: "" }); },
  reintentar: abrir,
};

document.addEventListener("click", e => {
  const enlace = e.target.closest("a[href^='#']");
  if (enlace === volver && profundidad > 0) {
    e.preventDefault();
    history.back();
  } else if (enlace && enlace.getAttribute("href") !== location.hash) {
    adelante = true;
  }
  const boton = e.target.closest("button[data-accion]");
  if (!boton) return;
  const { accion, valor } = boton.dataset;
  if (accion === "pick") abrirPick(valor);
  else if (accion === "copia") bajarCopia();
  else {
    ACCIONES[accion](valor);
    dibujar();
  }
});

main.addEventListener("change", e => {
  if (e.target.type === "file") subirCopia(e.target.files[0]);
  if (e.target.matches("select[data-accion]")) {
    ACCIONES[e.target.dataset.accion](e.target.value);
    dibujar();
  }
});

// El buscador espera a que se deje de escribir: así se pide una vez y no con cada letra.
let escribiendo;
function escribir(texto) {
  estado.busqueda = texto;
  clearTimeout(escribiendo);
  escribiendo = setTimeout(() => { estado.buscado = texto; refrescar(); }, 400);
}

// Cuando llega algo de ESPN se vuelve a dibujar; en el buscador o al mover la línea, solo lo que cambia, para no soltar
// el teclado ni el control.
let porDibujar;
espn.avisar(() => {
  if (!datos || !["partido", "equipo", "jugador", "jugadores"].includes(ruta()[0])) return;
  if (ruta()[0] === "jugadores" || document.activeElement?.type === "range") return refrescar();
  cancelAnimationFrame(porDibujar);
  porDibujar = requestAnimationFrame(dibujar);
});

main.addEventListener("input", e => {
  if (e.target.id === "buscar-jugador") return escribir(e.target.value);
  const { borrador, accion } = e.target.dataset;
  if (e.target.type === "range") {
    ACCIONES[accion](e.target.value);
    return refrescar();
  }
  if (!borrador) return;
  const redibujar = cambiar(estado.borrador, borrador, e.target.type === "number" ? Number(e.target.value) : e.target.value);
  if (redibujar) return dibujar();
  const ahora = new Date();
  document.getElementById("cumplen").textContent = cumplen({ proximos: datos.partidos.filter(p => new Date(p.inicio) > ahora) });
});

main.addEventListener("submit", e => {
  e.preventDefault();
  const nuevo = aEscenario(estado.borrador);
  nuevo.id ??= `propio-${Date.now()}`;
  const lista = leer("escenarios"), i = lista.findIndex(x => x.id === nuevo.id);
  if (i < 0) lista.push(nuevo); else lista[i] = nuevo;
  guardar("escenarios", lista);
  // El escenario ocupa el lugar del formulario: "atrás" vuelve a la lista, no a editar.
  adelante = true;
  profundidad--;
  location.replace(ir("escenario", nuevo.id));
});

// La app instalada puede quedar abierta por días: al volver a ella, pide datos nuevos.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - cargadoEn > 10 * 60e3) abrir();
});

// Cuando se publica una versión nueva, la página que está abierta es la de antes: se recarga sola una vez.
if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener("controllerchange", () => location.reload());
navigator.serviceWorker?.register("sw.js");
abrir();
