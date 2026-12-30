// Piezas de HTML que comparten las pantallas y las gráficas.
import { siguiente } from "./rachas.js";
import { contarRacha, cuotaJusta, hora, html, iniciales, LIGAS } from "./textos.js";

export const ir = (...partes) => `#/${partes.map(encodeURIComponent).join("/")}`;
export const nombre = (d, equipo) => d.nombres[equipo] ?? equipo;
export const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const sinDatos = "sin datos";
export const pocosDatos = n => n < 100 && html`<em class="etiqueta">pocos datos</em>`;
export const idDe = (...partes) => partes.join("-").replace(/[^\w-]/g, "_");

// Título de la pantalla y rótulo de una sección, con un dato opcional a la derecha.
export const titulo = (texto, dato) => html`<div class="titulo"><h1>${texto}</h1>${dato && html`<p>${dato}</p>`}</div>`;
export const rotulo = (texto, dato) => html`<div class="rotulo"><h2>${texto}</h2>${dato && html`<p>${dato}</p>`}</div>`;
export const vacio = (texto, detalle) => html`<div class="vacio"><p>${texto}</p>${detalle && html`<p>${detalle}</p>`}</div>`;
export const sinPartidos = () => vacio("No hay partidos en los próximos días.", "Aquí salen los de hoy y los tres días que siguen.");

// Dos o más pantallas que comparten un título de pestañas: "Mis picks" y "Aciertos".
export const hermanas = (lista, abierta) => html`<h1 class="oculto">${lista.find(([k]) => k === abierta)[1]}</h1>
  <div class="dias">${lista.map(([k, texto]) => html`<a href="${ir(k)}"${k === abierta && html` aria-current="page"`}>${texto}</a>`)}</div>`;

export const opciones = (lista, elegido) =>
  lista.map(([clave, texto]) => html`<option value="${clave}"${clave === elegido && html` selected`}>${texto}</option>`);
export const grupos = (lista, elegido) =>
  lista.map(([grupo, x]) => html`<optgroup label="${grupo}">${opciones(x, elegido)}</optgroup>`);
export const menu = (accion, etiqueta, contenido) => html`
  <label class="campo"><span>${etiqueta}</span><select id="${accion}" data-accion="${accion}">${contenido}</select></label>`;

// Una lista larga: las primeras filas a la vista y el resto detrás de un "Ver más".
export const larga = (id, filas, tope, clase = "lista") => html`<ul class="${clase}">${filas.slice(0, tope)}</ul>
  ${filas.length > tope && html`<details class="mas" id="${id}"><summary>Ver ${filas.length - tope} más</summary>
    <ul class="${clase}">${filas.slice(tope)}</ul></details>`}`;

// Botones de los que se elige uno. La clase decide si se ven como pestañas o como pastillas.
export const botones = (clase, accion, etiqueta, lista, elegido) => html`
  <div class="${clase}" role="group" aria-label="${etiqueta}">${lista.map(([clave, texto], i) => html`
    <button type="button" id="${accion}-${i}" data-accion="${accion}" data-valor="${clave}"
      aria-pressed="${String(clave === elegido)}">${texto}</button>`)}</div>`;
export const VISTAS = [["todos", "Todos"], ["casa", "En casa"], ["fuera", "Fuera"]];

// ---------- Equipos ----------

// Círculo con las iniciales. Los colores van por lado: "uno" es el local y "dos", la visita.
export const circulo = (letras, lado = "") => html`<i class="circulo ${lado}" aria-hidden="true">${letras}</i>`;

// El escudo se pide a ESPN. Mientras baja, o si falla, quedan las iniciales; app.js anota aquí cómo le fue a cada
// uno para que al redibujar no parpadee ni se vuelva a pedir el que falló.
export const escudos = { load: new Set(), error: new Set() };
export function escudo(d, equipo, lado = "") {
  const letras = iniciales(nombre(d, equipo)), ruta = d.escudos[equipo];
  if (!ruta) return circulo(letras, lado);
  const url = `https://a.espncdn.com/combiner/i?w=128&h=128&transparent=true&img=/i/teamlogos/soccer/${ruta}.png`;
  if (escudos.error.has(url)) return circulo(letras, lado);
  const listo = escudos.load.has(url);
  return html`<i class="circulo ${lado}${listo && " listo"}" aria-hidden="true">${letras}<img src="${url}" alt="" crossorigin="anonymous"
    referrerpolicy="no-referrer"${!listo && html` loading="lazy"`}></i>`;
}

export const esFavorito = (d, p) => d.favoritos.has(p.local) || d.favoritos.has(p.visita);
export const estrella = (d, equipo) => html`<button type="button" class="estrella" id="${idDe("favorito", equipo)}" data-accion="favorito"
  data-valor="${equipo}" aria-pressed="${String(d.favoritos.has(equipo))}" aria-label="Favorito: ${nombre(d, equipo)}"><svg viewBox="0 0 20 20"
  aria-hidden="true"><path d="M10 2.6l2.3 4.7 5.2.7-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1L2.5 8l5.2-.7z"/></svg></button>`;

// ---------- Cifras ----------

// Cifra protagonista: el signo de % va más chico y apagado.
export const cifra = x => (x === undefined || x === null ? html`<small>${sinDatos}</small>` : html`${Math.round(100 * x)}<i>%</i>`);

// Tira de cifras: rótulo arriba, número grande y una nota que dice de dónde sale.
export const tira = celdas => html`<dl class="tira">${celdas.map(([texto, numero, nota]) => html`
  <div><dt>${texto}</dt><dd>${numero}${nota && html`<small>${nota}</small>`}</dd></div>`)}</dl>`;

// Barra de 0 a 100 %. "marca" dibuja una raya de referencia.
export const medidor = (x, marca) => html`<span class="medidor" aria-hidden="true"><i style="width:${100 * x}%"></i>${
  marca !== undefined && html`<b style="left:${100 * marca}%"></b>`}</span>`;

// Barra 1X2 con sus tres cifras debajo. La más probable va en negrita.
const RESULTADOS = [["1", "uno"], ["X", "equis"], ["2", "dos"]];
export function unoEquisDos(q, textos, cuota) {
  const mayor = Math.max(q["1"], q.X, q["2"]);
  return html`
    <div class="barra" aria-hidden="true">${RESULTADOS.map(([k, lado]) => html`<i class="${lado}" style="flex-grow:${100 * q[k]}"></i>`)}</div>
    <dl class="tercios resultado">${RESULTADOS.map(([k, lado], i) => html`
      <div class="${lado}${q[k] === mayor && " mayor"}"><dt>${textos[i]}</dt><dd>${cifra(q[k])}</dd>${cuota && html`<dd>justa ${cuotaJusta(q[k])}</dd>`}</div>`)}</dl>`;
}

// ---------- Partidos ----------

export const duelo = (d, p) => `${nombre(d, p.local)} · ${nombre(d, p.visita)}`;

// Un partido en una lista. "aparte" dice la liga o el día cuando la lista mezcla varios.
export const partido = (d, p, aparte) => {
  const inicio = new Date(p.inicio), [reloj, ...mitad] = hora(inicio).split(/\s/);
  const equipo = (clave, lado) => html`<span>${escudo(d, clave, lado)}${nombre(d, clave)}</span>`;
  // Sin cuotas no hay pronóstico: se muestra que se juega y el enlace lleva a comparar a los dos.
  return html`<li><a class="fila partido" href="${p.p ? ir("partido", p.id) : ir("comparar", p.liga, p.local, p.visita)}">
    <p class="hora"><time datetime="${p.inicio}">${reloj} <small>${mitad.join(" ")}</small></time>${
      inicio <= d.ahora && html` <small>ya empezó</small>`}</p>
    ${aparte && html`<small class="aparte">${aparte}</small>`}
    <h3>${equipo(p.local, "uno")} ${equipo(p.visita, "dos")}</h3>
    ${!p.p ? html`<p class="sin-cuotas">Sin porcentajes: todavía no hay cuotas. Toca para comparar a los dos.</p>` : html`${unoEquisDos(p.p, ["1", "X", "2"])}
    <dl class="tercios">${[["+2.5 goles", p.p.mas25], ["Ambos marcan", p.p.ambos], ["+9.5 corners", p.p.corners95]].map(([texto, x]) => html`
      <div><dt>${texto}</dt><dd>${cifra(x)}</dd></div>`)}</dl>`}
  </a></li>`;
};

// Uno que ya se jugó: el marcador, o que todavía falta el resultado.
export const filaJugado = (d, p) => html`<li><a class="fila jugado" href="${ir("partido", p.id)}">
  <span><b>${duelo(d, p)}</b> <small>${LIGAS[p.liga]}${p.real && ` · ${p.real.corners} corners, ${p.real.amarillas} amarillas`}</small></span>
  <strong>${p.real ? p.real.goles.join("–") : html`<small>Esperando el resultado</small>`}</strong></a></li>`;

// Un partido en una sola línea, ordenado por lo que da la app a un mercado.
export const puesto = (d, p, x, texto, primero) => html`<li><a class="fila puesto" href="${ir("partido", p.id)}">${primero}
  <span>${texto}</span><strong>${cifra(x)} <small>justa ${cuotaJusta(x)}</small></strong>${medidor(x)}</a></li>`;

// ---------- Rachas ----------

// Qué se dice del próximo partido de una racha, y lo que da la app a que siga.
export function proximoDe(d, e, tipo, vista) {
  const { p, x, lado, otraSede } = siguiente(d.porJugar, e, tipo, vista);
  if (!p) return { texto: otraSede ? `Su próximo partido es ${vista === "casa" ? "fuera" : "en casa"}` : "Sin próximo partido publicado" };
  return { texto: `${nombre(d, lado === "local" ? p.visita : p.local)}, ${lado === "local" ? "en casa" : "fuera"}`, x };
}

export function filaRacha(d, r, vista) {
  const { texto, x } = proximoDe(d, r.e, r.tipo, vista);
  return html`<li><a class="fila racha" href="${ir("equipo", r.e.liga, r.e.equipo, r.tipo, vista)}">
    <strong>${r.seguidos}</strong>
    <span><b>${escudo(d, r.e.equipo)}${nombre(d, r.e.equipo)}</b>
      <span>${contarRacha(r.seguidos, r.tipo, vista).replace(/^\d+ /, "")} <small>${r.veces} de ${r.n}</small></span></span>
    <small>${x !== undefined && "Sigue: "}${texto}</small>
    ${x !== undefined && html`<strong>${cifra(x)} <small>la app</small></strong>`}</a></li>`;
}

// ---------- Pestañas ----------

// Las partes de una pantalla. En el teléfono se ve la que diga la pestaña; en pantallas anchas, todas.
export const conPestanas = (accion, etiqueta, lista, abierta) => html`
  ${botones("pestanas", accion, etiqueta, lista.map(([clave, texto]) => [clave, texto]), abierta)}
  <div class="partes">${lista.map(([clave, , contenido]) => html`
    <div class="parte ${clave}${clave === abierta && " abierta"}">${contenido}</div>`)}</div>`;
