// Tus picks: pronósticos que guardas y que se marcan solos cuando llega el resultado.
import { probabilidad, seDio } from "./escenarios.js";
import { temporada } from "./textos.js";

const sumar = lista => lista.reduce((a, b) => a + b, 0);
const media = lista => (lista.length ? sumar(lista) / lista.length : null);

export const clavePick = x => `${x.partido}|${x.mercado}`;

// Guarda lo que decía la app en ese momento, no lo que diga después.
export const nuevoPick = (p, mercado) => ({
  partido: p.id, liga: p.liga, inicio: p.inicio, local: p.local, visita: p.visita, mercado,
  prob: probabilidad(mercado, p.p), cuota: null, real: null,
});

// Busca el resultado entre los partidos del local de esta temporada. Se vuelve a buscar aunque ya lo tenga, por si
// la fuente corrigió un dato. Los tres días de margen son por los partidos que se adelantan; si se aplaza, vale
// cuando se juegue, pero no el mismo cruce de la temporada siguiente.
export const resolver = (picks, equipos) => picks.map(x => {
  const desde = new Date(new Date(x.inicio) - 3 * 864e5).toISOString().slice(0, 10);
  const f = equipos.find(e => e.liga === x.liga && e.equipo === x.local)?.ultimos
    .find(([dia, rival, sede]) => rival === x.visita && sede === "casa" && dia >= desde && temporada(dia) === temporada(x.inicio));
  return f ? { ...x, real: { goles: [f[3], f[4]], mitad: f[5], corners: f[6], amarillas: f[7] } } : x;
});

export const acerto = x => seDio(x.mercado, x.real);
// Con 1 apostado: si se dio se cobra la cuota menos lo apostado; si no, se pierde.
export const ganancia = x => (acerto(x) ? x.cuota - 1 : -1);

// Los que ya tienen resultado, del más viejo al más nuevo.
export const terminados = picks => picks.filter(x => x.real).sort((a, b) => a.inicio.localeCompare(b.inicio));

export function balance(picks) {
  const hechos = terminados(picks), conCuota = hechos.filter(x => x.cuota);
  return {
    n: hechos.length, aciertos: hechos.filter(acerto).length, dicho: media(hechos.map(x => x.prob)),
    conCuota: conCuota.length, ganancia: conCuota.length ? sumar(conCuota.map(ganancia)) : null,
  };
}

// El balance de cada mercado, del que más has usado al que menos.
export const porMercado = picks => [...Map.groupBy(terminados(picks), x => x.mercado)]
  .map(([mercado, lista]) => ({ mercado, ...balance(lista) })).sort((a, b) => b.n - a.n || b.aciertos - a.aciertos);
