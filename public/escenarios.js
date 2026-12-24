// Escenarios: leen datos de un partido, comprueban condiciones y miden cómo les fue.

const DOBLE = { "1X": ["1", "X"], "X2": ["X", "2"], "12": ["1", "2"] };

// Probabilidad de un mercado, de 0 a 1, o null si el partido no lo trae.
// Un "no " delante lo invierte: "no mas25" es menos de 2.5 goles.
export function probabilidad(mercado, p) {
  if (mercado.startsWith("no ")) {
    const x = probabilidad(mercado.slice(3), p);
    return x === null ? null : 1 - x;
  }
  if (DOBLE[mercado]) return p[DOBLE[mercado][0]] + p[DOBLE[mercado][1]];
  return p[mercado] ?? null;
}

// Pasa a porcentaje con un decimal. Sin redondear, 100 * 0.58 da 57.99… y no cumpliría "58 o más".
const porcentaje = x => Math.round(1000 * x) / 10;

// Lee un dato del partido: "p.ambos" (%), "local.sede.marca" (% de veces),
// "visita.todos.ambos.racha" (partidos seguidos) o "p.diferencia" (puntos entre el 1 y el 2).
export function valor(partido, campo, minimo = 5) {
  const [quien, vista, evento, racha] = campo.split(".");
  if (campo === "p.diferencia") return porcentaje(Math.abs(partido.p["1"] - partido.p["2"]));
  if (quien === "p") {
    const x = probabilidad(vista, partido.p);
    return x === null ? null : porcentaje(x);
  }
  const h = partido.hechos[quien][vista];
  if (h.n < minimo) return null;
  return racha ? h[evento][1] : (100 * h[evento][0]) / h.n;
}

// Resultado de cada condición; si falta el dato, no se cumple.
export function revisar(partido, escenario) {
  return escenario.condiciones.map(([campo, signo, limite]) => {
    const v = valor(partido, campo, escenario.minimo);
    return { campo, signo, limite, valor: v, ok: v !== null && (signo === ">=" ? v >= limite : v <= limite) };
  });
}

// Pide también que el partido traiga el mercado: sin él, la app no tiene nada que decir.
export const cumple = (partido, escenario) =>
  probabilidad(escenario.mercado, partido.p) !== null && revisar(partido, escenario).every(c => c.ok);

// ¿Se dio el mercado con ese resultado?
export function seDio(mercado, real) {
  if (mercado.startsWith("no ")) return !seDio(mercado.slice(3), real);
  const [l, v] = real.goles;
  const signo = l > v ? "1" : l < v ? "2" : "X";
  if (DOBLE[mercado]) return DOBLE[mercado].includes(signo);
  if (["1", "X", "2"].includes(mercado)) return mercado === signo;
  if (mercado === "ambos") return l > 0 && v > 0;
  if (mercado === "marca_local") return l > 0;
  if (mercado === "marca_visita") return v > 0;
  const [, nombre, cifra] = mercado.match(/^([a-z]+)(\d+)$/);
  return { mas: l + v, mitad: real.mitad, corners: real.corners, amarillas: real.amarillas }[nombre] > cifra / 10;
}

// Cómo le fue al escenario en partidos ya jugados. "casos" trae cada uno, en orden: [fecha, dicho, pasó].
export function historialDe(partidos, escenario) {
  const x = partidos.filter(m => m.real && cumple(m, escenario)).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const media = f => (x.length ? (100 * x.reduce((s, m) => s + f(m), 0)) / x.length : null);
  return {
    n: x.length,
    cumplido: media(m => seDio(escenario.mercado, m.real)),
    dicho: media(m => probabilidad(escenario.mercado, m.p)),
    casos: x.map(m => [m.inicio.slice(0, 10), probabilidad(escenario.mercado, m.p), seDio(escenario.mercado, m.real)]),
  };
}
