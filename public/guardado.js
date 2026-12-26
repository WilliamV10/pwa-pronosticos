// Lo que vive solo en este teléfono: tus escenarios, tus picks y tus favoritos. Y la copia de seguridad de los tres.
import { clavePick } from "./picks.js";
import { LIGAS, nombreMercado, TIPOS } from "./textos.js";

export function leer(clave) {
  try {
    return JSON.parse(localStorage.getItem(clave)) ?? [];
  } catch {
    return [];
  }
}

export function guardar(clave, lista) {
  localStorage.setItem(clave, JSON.stringify(lista));
  navigator.storage?.persist?.(); // pide al navegador que no lo borre si le falta espacio
}

// ---------- Copia de seguridad ----------

const texto = x => typeof x === "string" && x.length > 0 && x.length < 200;
const cantidad = x => Number.isInteger(x) && x >= 0;
const entre = (x, minimo, maximo) => Number.isFinite(x) && x >= minimo && x <= maximo;
const EVENTOS = TIPOS.map(([tipo]) => tipo).filter(tipo => !tipo.startsWith("no "));

function campoValido(campo) {
  const [quien, vista, evento, racha] = String(campo).split(".");
  if (quien === "p") return vista === "diferencia" || nombreMercado(vista) !== undefined;
  return ["local", "visita"].includes(quien) && ["todos", "sede"].includes(vista) && EVENTOS.includes(evento) && [undefined, "racha"].includes(racha);
}
const resultadoValido = r => Array.isArray(r.goles) && r.goles.length === 2 && [...r.goles, r.mitad, r.corners, r.amarillas].every(cantidad);

// Cómo se reconoce cada cosa y cuándo sirve. El archivo pudo editarse a mano: lo que no cuadre se ignora.
const PARTES = {
  picks: {
    clave: clavePick,
    sirve: x => [x.partido, x.inicio, x.local, x.visita].every(texto) && Object.hasOwn(LIGAS, x.liga) && !isNaN(new Date(x.inicio))
      && nombreMercado(x.mercado) !== undefined && entre(x.prob, 0, 1) && (x.cuota === null || entre(x.cuota, 1.01, 1000))
      && (x.real === null || resultadoValido(x.real)),
  },
  favoritos: { clave: x => x, sirve: texto },
  escenarios: {
    clave: x => x.id,
    sirve: x => texto(x.id) && texto(x.nombre) && nombreMercado(x.mercado) !== undefined && entre(x.minimo, 1, 100) && x.condiciones.length > 0
      && x.condiciones.every(([campo, signo, limite]) => campoValido(campo) && [">=", "<="].includes(signo) && Number.isFinite(limite)),
  },
};

export const copia = () => JSON.stringify(Object.fromEntries(Object.keys(PARTES).map(k => [k, leer(k)])), null, 1);

// Suma lo de la copia a lo que ya hay, sin borrar ni cambiar nada. Devuelve cuánto agregó de cada cosa.
export function restaurar(archivo) {
  const datos = JSON.parse(archivo), agregado = {};
  if (!Object.keys(PARTES).some(k => Array.isArray(datos?.[k]))) throw new Error("no es una copia de esta app");
  for (const [k, { clave, sirve }] of Object.entries(PARTES)) {
    const hay = leer(k), vistos = new Set(hay.map(clave));
    const nuevos = (datos[k] ?? []).filter(x => {
      try {
        return sirve(x) && !vistos.has(clave(x)) && vistos.add(clave(x));
      } catch {
        return false;
      }
    });
    if (nuevos.length) guardar(k, [...hay, ...nuevos]);
    agregado[k] = nuevos.length;
  }
  return agregado;
}
