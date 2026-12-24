// Lo que da la app para cualquier línea, no solo para las publicadas. Rehace el reparto completo a partir
// de "esperados", con las mismas fórmulas que matriz() y mas_de() en motor/pronosticar.py.

const RHO = -0.1, PRIMERA_MITAD = 0.447, DISPERSION = { corners: 0.015, amarillas: 0 };
const PUBLICADO = { goles: "mas", mitad: "mitad", corners: "corners", amarillas: "amarillas" };
const sumar = lista => lista.reduce((a, b) => a + b, 0);

// Probabilidad de que salgan exactamente 0, 1, 2…: Poisson, o binomial negativa si hay dispersión.
function conteo(mu, disp, n) {
  let x = disp ? (1 + disp * mu) ** (-1 / disp) : Math.exp(-mu);
  return Array.from({ length: n }, (_, k) => {
    const este = x;
    x *= disp ? ((1 / disp + k) * disp * mu) / (1 + disp * mu) / (k + 1) : mu / (k + 1);
    return este;
  });
}

// Probabilidad de cada marcador: m[goles del local][goles de la visita]
export function matriz([gl, gv]) {
  const local = conteo(gl, 0, 11), visita = conteo(gv, 0, 11);
  const m = local.map(a => visita.map(b => a * b));
  m[0][0] *= 1 - gl * gv * RHO;
  m[0][1] *= 1 + gl * RHO;
  m[1][0] *= 1 + gv * RHO;
  m[1][1] *= 1 - RHO;
  const total = sumar(m.flat());
  return m.map(fila => fila.map(x => x / total));
}

// Probabilidad de cada cantidad (posición 0, 1, 2…), o null si la app no lo calcula. Por equipo solo hay
// goles: los corners y amarillas de cada uno por separado no se cumplieron al compararlos con la temporada.
export function reparto(p, metrica, de, lado) {
  const { goles, [metrica]: pareja } = p.esperados;
  if (metrica === "goles") {
    const m = matriz(goles);
    if (de === "total") return Array.from({ length: 21 }, (_, k) => sumar(m.map((fila, i) => fila[k - i] ?? 0)));
    const delLocal = (de === "favor") === (lado === "uno");
    return m.map((fila, i) => sumar(delLocal ? fila : m.map(x => x[i])));
  }
  if (de !== "total") return null;
  if (metrica === "mitad") return conteo(sumar(goles) * PRIMERA_MITAD, 0, 21);
  return pareja ? conteo(sumar(pareja), DISPERSION[metrica], 41) : null;
}

// Probabilidad de pasar de una línea. Si está publicada se usa esa, para que coincida con la tabla de mercados.
export function masDe(p, metrica, de, lado, linea) {
  const publicada = de === "total" && p.p[PUBLICADO[metrica] + String(linea).replace(".", "")];
  if (publicada) return publicada;
  const x = reparto(p, metrica, de, lado);
  return x && sumar(x.slice(Math.ceil(linea)));
}
