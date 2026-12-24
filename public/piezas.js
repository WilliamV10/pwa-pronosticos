// Piezas de HTML que comparten las pantallas y las gráficas.
import { html, iniciales } from "./textos.js";

export const ir = (...partes) => `#/${partes.map(encodeURIComponent).join("/")}`;
export const nombre = (d, equipo) => d.nombres[equipo] ?? equipo;
export const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const sinDatos = "sin datos";
export const pocosDatos = n => n < 100 && html`<em class="etiqueta">pocos datos</em>`;

// Título de la pantalla y rótulo de una sección, con un dato opcional a la derecha.
export const titulo = (texto, dato) => html`<div class="titulo"><h1>${texto}</h1>${dato && html`<p>${dato}</p>`}</div>`;
export const rotulo = (texto, dato) => html`<div class="rotulo"><h2>${texto}</h2>${dato && html`<p>${dato}</p>`}</div>`;
export const vacio = (texto, detalle) => html`<div class="vacio"><p>${texto}</p>${detalle && html`<p>${detalle}</p>`}</div>`;

export const opciones = (lista, elegido) =>
  lista.map(([clave, texto]) => html`<option value="${clave}"${clave === elegido && html` selected`}>${texto}</option>`);
export const grupos = (lista, elegido) =>
  lista.map(([grupo, x]) => html`<optgroup label="${grupo}">${opciones(x, elegido)}</optgroup>`);
export const menu = (accion, etiqueta, contenido) => html`
  <label class="campo"><span>${etiqueta}</span><select id="${accion}" data-accion="${accion}">${contenido}</select></label>`;

// Botones de los que se elige uno. La clase decide si se ven como pestañas o como pastillas.
export const botones = (clase, accion, etiqueta, lista, elegido) => html`
  <div class="${clase}" role="group" aria-label="${etiqueta}">${lista.map(([clave, texto], i) => html`
    <button type="button" id="${accion}-${i}" data-accion="${accion}" data-valor="${clave}"
      aria-pressed="${String(clave === elegido)}">${texto}</button>`)}</div>`;
export const VISTAS = [["todos", "Todos"], ["casa", "En casa"], ["fuera", "Fuera"]];

// Círculo con las iniciales. Los colores van por lado: "uno" es el local y "dos", la visita.
export const circulo = (letras, lado = "") => html`<i class="circulo ${lado}" aria-hidden="true">${letras}</i>`;
export const escudo = (texto, lado) => circulo(iniciales(texto), lado);

// Cifra protagonista: el signo de % va más chico y apagado.
export const cifra = x => (x === undefined || x === null ? html`<small>${sinDatos}</small>` : html`${Math.round(100 * x)}<i>%</i>`);

// Tira de cifras: rótulo arriba, número grande y una nota que dice de dónde sale.
export const tira = celdas => html`<dl class="tira">${celdas.map(([texto, numero, nota]) => html`
  <div><dt>${texto}</dt><dd>${numero}${nota && html`<small>${nota}</small>`}</dd></div>`)}</dl>`;

// Las partes de una pantalla. En el teléfono se ve la que diga la pestaña; en pantallas anchas, todas.
export const conPestanas = (accion, etiqueta, lista, abierta) => html`
  ${botones("pestanas", accion, etiqueta, lista.map(([clave, texto]) => [clave, texto]), abierta)}
  <div class="partes">${lista.map(([clave, , contenido]) => html`
    <div class="parte ${clave}${clave === abierta && " abierta"}">${contenido}</div>`)}</div>`;
