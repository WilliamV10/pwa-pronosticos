// Arranque de la app: baja los datos, decide qué pantalla va y responde a los toques.
import { cumple } from "./escenarios.js";
import { aBorrador, aEscenario, cambiar, condicionNueva, formulario } from "./formulario.js";
import { ocultar } from "./globo.js";
import { claveLinea } from "./graficas.js";
import * as pantallas from "./pantallas.js";
import { ir, titulo, vacio } from "./piezas.js";
import { cuando, html } from "./textos.js";

const main = document.querySelector("main");
const volver = document.getElementById("volver");

// ---------- Datos ----------

let datos = null, cargadoEn = 0;
let aparte = {}; // historial y aciertos: se bajan solo al abrir la pantalla que los usa

async function bajar(ruta) {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
}

async function cargar() {
  const [pronosticos, rachas, escenarios, nombres] = await Promise.all(
    ["datos/pronosticos.json", "datos/rachas.json", "escenarios.json", "equipos.json"].map(bajar));
  datos = { generado: new Date(pronosticos.generado), partidos: pronosticos.partidos, rachas: rachas.equipos, escenarios, nombres };
  aparte = {};
  cargadoEn = Date.now();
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

function propios() {
  try {
    return JSON.parse(localStorage.getItem("escenarios")) ?? [];
  } catch {
    return [];
  }
}
const guardarPropios = lista => localStorage.setItem("escenarios", JSON.stringify(lista));

// ---------- Pantallas ----------

const estado = {
  liga: "", dia: "", parte: "resumen", parteEquipo: "racha", hechos: "todos", ranking: "ambos", aciertos: "1X2", borrador: null,
  graficas: { metrica: "goles", de: "total", cuantos: "10", lineas: {} },
  rachas: { tipo: "", vista: "todos", liga: "", minimo: 5 },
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

// Cada ruta: título, pestaña a la que pertenece y qué se dibuja.
const RUTAS = {
  "": ["Partidos", "", d => pantallas.partidos(d, estado)],
  partido: ["Partido", "", (d, id) => {
    const p = d.partidos.find(x => x.id === id);
    if (p) return pantallas.detalle(d, p, estado);
    const historial = pedir("historial"); // ya empezó: queda en el historial, con su resultado si terminó
    if (historial === undefined) return vacio("Buscando el partido…");
    return historial?.[id] ? pantallas.detalle(d, { id, ...historial[id] }, estado) : noEsta;
  }],
  escenarios: ["Escenarios", "escenarios", d => pantallas.escenarios(d, propios())],
  escenario: ["Escenario", "escenarios", (d, id) => {
    const mio = propios().find(e => e.id === id), e = mio ?? d.escenarios.find(x => x.id === id);
    return e ? pantallas.escenario(d, e, pedir("historial"), Boolean(mio)) : noEsta;
  }],
  crear: ["Tu escenario", "escenarios", (d, id) => {
    const e = propios().find(x => x.id === id);
    if (estado.borrador?.id !== e?.id || !estado.borrador) {
      estado.borrador = e ? aBorrador(e) : { nombre: "", mercado: "ambos", minimo: 5, condiciones: [condicionNueva("ambos")] };
    }
    return html`${titulo("Tu escenario")}${formulario(estado.borrador, cumplen(d))}`;
  }],
  rachas: ["Rachas", "rachas", d => pantallas.rachas(d, estado.rachas)],
  equipo: ["Equipo", "rachas", (d, liga, equipo, tipo = "ambos", vista = "todos") => {
    const e = d.rachas.find(x => x.liga === liga && x.equipo === equipo);
    return e ? pantallas.equipo(d, e, tipo, vista, estado) : noEsta;
  }],
  comparar: ["Comparar", "rachas", (d, liga, a, b) => {
    const esta = equipo => d.rachas.some(x => x.liga === liga && x.equipo === equipo);
    return esta(a) && esta(b) && a !== b ? pantallas.comparar(d, liga, a, b, estado) : noEsta;
  }],
  ranking: ["Ranking", "ranking", d => pantallas.ranking(d, estado.ranking)],
  aciertos: ["Aciertos", "aciertos", () => pantallas.aciertos(pedir("aciertos"), estado.aciertos)],
};

const actual = () => RUTAS[ruta()[0]] ?? RUTAS[""];
function contenido() {
  const ahora = new Date();
  return actual()[2]({ ...datos, ahora, proximos: datos.partidos.filter(p => new Date(p.inicio) > ahora) }, ...ruta().slice(1));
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
  volver.hidden = nombre === pestana;
  volver.href = `#/${pestana}`;
  volver.lastChild.textContent = RUTAS[pestana][0];
  document.getElementById("nombre").hidden = !volver.hidden;
  for (const a of document.querySelectorAll("nav a")) {
    if (a.getAttribute("href") === `#/${pestana}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  // Al redibujar se pierde el foco y el desplazamiento de los días y las ligas: se devuelven a su lugar.
  if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
  for (const x of main.querySelectorAll(":is(.dias, .ligas, .metricas) [aria-pressed=true]")) {
    x.parentElement.scrollLeft = x.offsetLeft - (x.parentElement.clientWidth - x.offsetWidth) / 2;
  }
}

// Al arrastrar un control solo se cambia lo que depende de él: si se redibujara todo, se soltaría.
function refrescar() {
  const nuevo = document.createElement("template");
  nuevo.innerHTML = contenido().texto;
  conservarAbiertas(() => {
    for (const x of main.querySelectorAll(".vivo")) x.replaceWith(nuevo.content.getElementById(x.id));
  });
}

async function abrir() {
  try {
    await cargar();
    dibujar();
  } catch (error) {
    console.error(error);
    if (!datos) {
      main.innerHTML = html`${vacio("No se pudieron cargar los datos.", "Revisa tu conexión.")}
        <button type="button" class="boton" data-accion="reintentar">Reintentar</button>`.texto;
    }
  }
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
  if (ruta()[0] !== "crear") estado.borrador = null;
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
  ranking: x => { estado.ranking = x; },
  aciertos: x => { estado.aciertos = x; },
  "rachas-tipo": x => { estado.rachas.tipo = x; },
  "rachas-liga": x => { estado.rachas.liga = x; },
  "rachas-vista": x => { estado.rachas.vista = x; },
  "rachas-minimo": x => { estado.rachas.minimo = Number(x); },
  "equipo-tipo": x => verEquipo(x),
  "equipo-vista": x => verEquipo(undefined, x),
  agregar: () => { estado.borrador.condiciones.push(condicionNueva(estado.borrador.mercado)); },
  quitar: i => { estado.borrador.condiciones.splice(i, 1); },
  borrar: id => {
    if (!confirm("¿Borrar este escenario?")) return;
    guardarPropios(propios().filter(e => e.id !== id));
    if (profundidad) history.back(); else location.replace("#/escenarios");
  },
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
  if (boton) {
    ACCIONES[boton.dataset.accion](boton.dataset.valor);
    dibujar();
  }
});

main.addEventListener("change", e => {
  if (e.target.matches("select[data-accion]")) {
    ACCIONES[e.target.dataset.accion](e.target.value);
    dibujar();
  }
});

main.addEventListener("input", e => {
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
  const lista = propios(), i = lista.findIndex(x => x.id === nuevo.id);
  if (i < 0) lista.push(nuevo); else lista[i] = nuevo;
  guardarPropios(lista);
  // El escenario ocupa el lugar del formulario: "atrás" vuelve a la lista, no a editar.
  adelante = true;
  profundidad--;
  location.replace(ir("escenario", nuevo.id));
});

// La app instalada puede quedar abierta por días: al volver a ella, pide datos nuevos.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && Date.now() - cargadoEn > 10 * 60e3) abrir();
});

navigator.serviceWorker?.register("sw.js");
abrir();
