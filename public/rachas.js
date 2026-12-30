// Rachas: cuántos partidos seguidos lleva un equipo haciendo lo mismo.
// Un tipo es un evento del motor ("marca") o su contrario ("no marca").
import { probabilidad } from "./escenarios.js";

const partir = tipo => (tipo.startsWith("no ") ? [true, tipo.slice(3)] : [false, tipo]);

// El motor guarda [veces, racha] con signo: [4, -5] son 4 veces y 5 seguidos sin que pase.
export function rachaDe(hechos, tipo) {
  const [no, evento] = partir(tipo);
  const [veces, racha] = hechos[evento];
  return { n: hechos.n, veces: no ? hechos.n - veces : veces, seguidos: Math.max(0, no ? -racha : racha) };
}

// Las mismas reglas que EVENTOS en motor/pronosticar.py.
const EVENTOS = {
  gana: (f, c) => f > c, empata: (f, c) => f === c, pierde: (f, c) => f < c,
  marca: f => f > 0, recibe: (f, c) => c > 0, ambos: (f, c) => f > 0 && c > 0,
  mas15: (f, c) => f + c > 1, mas25: (f, c) => f + c > 2, mas35: (f, c) => f + c > 3,
  mitad05: (f, c, mitad) => mitad > 0,
  corners95: (f, c, mitad, corners) => corners > 9,
  amarillas35: (f, c, mitad, corners, amarillas) => amarillas > 3,
};

// ¿Pasó en ese partido? La fila es [fecha, rival, sede, a favor, en contra, 1.ª mitad, corners, amarillas].
export function paso(tipo, fila) {
  const [no, evento] = partir(tipo);
  return EVENTOS[evento](...fila.slice(3)) !== no;
}

// Mercado que le toca al equipo según juegue de local o de visita.
const SEGUN_LADO = {
  local: { gana: "1", empata: "X", pierde: "2", marca: "marca_local", recibe: "marca_visita" },
  visita: { gana: "2", empata: "X", pierde: "1", marca: "marca_visita", recibe: "marca_local" },
};
export function mercadoDe(tipo, lado) {
  const [no, evento] = partir(tipo);
  return (no ? "no " : "") + (SEGUN_LADO[lado][evento] ?? evento);
}

// El próximo partido que cuenta para la racha y lo que la app da a que siga. "otraSede" dice que sí juega, pero en
// una cancha que no cuenta.
export function siguiente(proximos, { liga, equipo }, tipo, vista) {
  const suyos = proximos.filter(p => p.liga === liga && [p.local, p.visita].includes(equipo));
  const p = suyos.find(x => vista === "todos" || (vista === "casa") === (x.local === equipo));
  if (!p) return { otraSede: suyos.length > 0 };
  const lado = p.local === equipo ? "local" : "visita";
  return { p, lado, x: p.p && probabilidad(mercadoDe(tipo, lado), p.p) }; // sin cuotas todavía no hay porcentaje
}
