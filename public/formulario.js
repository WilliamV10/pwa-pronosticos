// Formulario para crear o editar un escenario propio. El borrador guarda lo que se va eligiendo.
import { grupos, opciones } from "./pantallas.js";
import { html, MERCADOS, RACHAS, TIPOS } from "./textos.js";

// Qué puede mirar una condición, con el signo y el límite que se proponen al elegirla.
const QUE = {
  app: ["La app da", ">=", 60],
  diferencia: ["Distancia entre el 1 y el 2", "<=", 10],
  local: ["El local, % de sus partidos", ">=", 70],
  visita: ["La visita, % de sus partidos", ">=", 70],
  "racha-local": ["Racha del local", ">=", 3],
  "racha-visita": ["Racha de la visita", ">=", 3],
};
const EVENTOS = TIPOS.filter(([tipo]) => !tipo.startsWith("no "));

export const condicionNueva = mercado =>
  ({ que: "app", mercado, evento: "marca", tipo: "marca", vista: "sede", signo: ">=", limite: 60 });

// Convierte entre el escenario guardado y el borrador que edita el formulario.
export function aBorrador(e) {
  return { ...e, condiciones: e.condiciones.map(([campo, signo, limite]) => {
    const base = { ...condicionNueva(e.mercado), signo, limite };
    const [quien, vista, evento, racha] = campo.split(".");
    if (campo === "p.diferencia") return { ...base, que: "diferencia" };
    if (quien === "p") return { ...base, mercado: vista };
    if (!racha) return { ...base, que: quien, vista, evento };
    return { ...base, que: `racha-${quien}`, vista, tipo: signo === ">=" ? evento : `no ${evento}`, limite: Math.abs(limite) };
  }) };
}
export function aEscenario(b) {
  return { ...b, nombre: b.nombre.trim(), condiciones: b.condiciones.map(({ que, mercado, evento, tipo, vista, signo, limite }) => {
    if (que === "app") return [`p.${mercado}`, signo, limite];
    if (que === "diferencia") return ["p.diferencia", signo, limite];
    if (!que.startsWith("racha-")) return [`${que}.${vista}.${evento}`, signo, limite];
    // "3 o más sin ganar" es una racha de "gana" de -3 o menos.
    const lado = que.slice(6);
    return tipo.startsWith("no ") ? [`${lado}.${vista}.${tipo.slice(3)}.racha`, "<=", -limite] : [`${lado}.${vista}.${tipo}.racha`, ">=", limite];
  }) };
}

// Cambia un dato del borrador. Devuelve si hay que volver a dibujar el formulario.
export function cambiar(b, ruta, dato) {
  if (ruta === "mercado") {
    // La primera condición sigue al mercado: la probabilidad de la app va siempre primero.
    if (b.condiciones[0].que === "app" && b.condiciones[0].mercado === b.mercado) b.condiciones[0].mercado = dato;
    b.mercado = dato;
    return true;
  }
  if (!ruta.includes(".")) { b[ruta] = dato; return false; }
  const [i, campo] = ruta.split(".");
  b.condiciones[i][campo] = dato;
  if (campo !== "que") return false;
  [, b.condiciones[i].signo, b.condiciones[i].limite] = QUE[dato];
  return true;
}

const menu = (ruta, etiqueta, contenido) => html`
  <label class="campo"><span>${etiqueta}</span><select id="b-${ruta}" data-borrador="${ruta}">${contenido}</select></label>`;

function condicion(c, i, total) {
  const racha = c.que.startsWith("racha-"), diferencia = c.que === "diferencia";
  const lugar = c.que.endsWith("local") ? "En casa" : "Fuera";
  return html`<fieldset><legend>Condición ${i + 1}</legend>
    ${total > 1 && html`<button type="button" class="enlace" data-accion="quitar" data-valor="${i}" aria-label="Quitar la condición ${i + 1}">Quitar</button>`}
    ${menu(`${i}.que`, "Qué mira", opciones(Object.entries(QUE).map(([k, [texto]]) => [k, texto]), c.que))}
    ${c.que === "app" && menu(`${i}.mercado`, "Mercado", grupos(MERCADOS, c.mercado))}
    ${["local", "visita"].includes(c.que) && menu(`${i}.evento`, "Qué le pasa", opciones(EVENTOS, c.evento))}
    ${racha && menu(`${i}.tipo`, "Racha", grupos(RACHAS, c.tipo))}
    ${c.que !== "app" && !diferencia && menu(`${i}.vista`, "Partidos que cuentan", opciones([["sede", lugar], ["todos", "Todos"]], c.vista))}
    <div class="limite">
      ${racha ? html`<span>Al menos</span>`
        : menu(`${i}.signo`, "Límite", opciones([[">=", "Al menos"], ["<=", "Como máximo"]], c.signo))}
      <label class="campo"><span>${racha ? "Partidos seguidos" : diferencia ? "Puntos" : "Porcentaje"}</span>
        <input type="number" inputmode="numeric" id="b-${i}.limite" data-borrador="${i}.limite" required step="1"
          min="${racha ? 1 : 0}" max="${racha ? 38 : 100}" value="${c.limite}"></label>
    </div>
  </fieldset>`;
}

export const formulario = (b, cumplen) => html`
  <form id="formulario">
    <div class="grupo">
      <label class="campo"><span>Nombre</span><input type="text" id="b-nombre" data-borrador="nombre" required maxlength="40"
        autocomplete="off" value="${b.nombre}"></label>
      ${menu("mercado", "Qué buscas", grupos(MERCADOS, b.mercado))}
      <label class="campo"><span>Mínimo de partidos de cada equipo</span><input type="number" inputmode="numeric" id="b-minimo"
        data-borrador="minimo" required min="1" max="38" step="1" value="${b.minimo}"></label>
      <p class="nota">Si un equipo tiene menos partidos en la vista elegida, la condición no se cumple.</p>
    </div>
    ${b.condiciones.map((c, i) => condicion(c, i, b.condiciones.length))}
    <button type="button" class="boton suave" data-accion="agregar">Agregar otra condición</button>
    <p class="nota" id="cumplen" role="status">${cumplen}</p>
    <button class="boton">Guardar escenario</button>
    <p class="nota">Se guarda solo en este teléfono. Si borras los datos del navegador, se pierde.</p>
  </form>`;
