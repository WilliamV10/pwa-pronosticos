// Lo que se pide a ESPN desde el teléfono: plantillas, historial de jugadores y el buscador. No es un servicio oficial.
// Para gastar lo mínimo, cada respuesta se reduce a lo que usa la app y se guarda aquí: mientras siga fresca no se
// vuelve a pedir, y sin conexión sale la última que hubo.

const SITIO = "https://site.web.api.espn.com/apis/", NUCLEO = "https://sports.core.api.espn.com/v2/sports/soccer/leagues/all/events/";
const SLUGS = {
  E0: "eng.1", SP1: "esp.1", I1: "ita.1", D1: "ger.1", F1: "fra.1", N1: "ned.1", P1: "por.1", E1: "eng.2", B1: "bel.1", SC0: "sco.1", I2: "ita.2",
};
const PREFIJO = "espn ", GUARDADOS = 90, A_LA_VEZ = 4, HORA = 36e5;

// ---------- Lo guardado ----------

const memoria = new Map(); // clave: { x: lo reducido, t: cuándo llegó, pidiendo, fallo }

function guardado(clave) {
  if (!memoria.has(clave)) {
    let x = null;
    try {
      x = JSON.parse(localStorage.getItem(PREFIJO + clave));
    } catch { /* ilegible: se pide otra vez */ }
    memoria.set(clave, x ?? {});
  }
  return memoria.get(clave);
}

// Se quedan los más nuevos, para no quitarle espacio a tus picks.
function limpiar(cuantos) {
  const claves = Object.keys(localStorage).filter(k => k.startsWith(PREFIJO));
  if (claves.length <= cuantos) return;
  const edad = k => JSON.parse(localStorage.getItem(k)).t;
  for (const k of claves.sort((a, b) => edad(b) - edad(a)).slice(cuantos)) localStorage.removeItem(k);
}

function anotar(clave, { x, t }) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify({ x, t }));
    limpiar(GUARDADOS);
  } catch {
    limpiar(GUARDADOS / 3); // sin espacio: queda en la memoria y se libera para lo que sigue
  }
}

// ---------- Peticiones ----------

let alLlegar = () => {};
export const avisar = f => { alLlegar = f; };

let activas = 0;
const cola = [];
function seguir() {
  while (activas < A_LA_VEZ && cola.length) {
    activas++;
    cola.shift()().finally(() => { activas--; seguir(); });
  }
}
const enTurno = tarea => new Promise((si, no) => { cola.push(() => tarea().then(si, no)); seguir(); });

async function bajar(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20e3), referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

// Devuelve lo que haya. undefined quiere decir que viene en camino; null, que falló y no hay nada guardado.
function consultar(clave, horas, url, reducir) {
  const hay = guardado(clave);
  if (!hay.pidiendo && !hay.fallo && !(hay.t + horas * HORA > Date.now())) {
    hay.pidiendo = true;
    enTurno(() => bajar(url)).then(r => {
      hay.x = reducir(r, hay.x);
      hay.t = Date.now();
      anotar(clave, hay);
    }).catch(error => {
      console.warn("ESPN:", error.message);
      hay.fallo = true;
    }).finally(() => {
      hay.pidiendo = false;
      alLlegar();
    });
  }
  return hay.x ?? (hay.fallo ? null : undefined);
}

export function reintentar() {
  for (const hay of memoria.values()) delete hay.fallo;
  for (const [k, x] of revisando) if (x === "fallo") revisando.delete(k);
}

// ---------- Plantilla de un equipo ----------

const numeroDe = (d, equipo) => d.escudos[equipo]?.split("/")[1];
// El equipo de la app que tiene ese número en ESPN.
export const equipoDe = (d, numero) => Object.keys(d.escudos).find(e => numeroDe(d, e) === numero);

// Los que ya jugaron en la liga esta temporada: { id, nombre, puesto, jugados, tiros, puerta, goles }.
export function plantilla(d, liga, equipo) {
  const numero = numeroDe(d, equipo);
  if (!numero) return null;
  return consultar(`plantilla ${numero}`, 6, `${SITIO}site/v2/sports/soccer/${SLUGS[liga]}/teams/${numero}/roster?lang=es&region=mx`, r =>
    r.athletes.map(a => {
      const x = Object.fromEntries((a.statistics?.splits?.categories ?? []).flatMap(c => c.stats.map(s => [s.name, s.value])));
      return { id: a.id, nombre: a.displayName, puesto: a.position?.id, jugados: x.appearances ?? 0, tiros: x.totalShots ?? 0,
        puerta: x.shotsOnTarget ?? 0, goles: x.totalGoals ?? 0 };
    }).filter(a => a.jugados > 0 && a.puesto !== "1"));
}

// ---------- Historial de un jugador ----------

const DATOS = { tiros: "totalShots", puerta: "shotsOnTarget", goles: "totalGoals", faltas: "foulsCommitted" };

// Todo lo de una temporada en una sola petición, con liga, copas y selección. Del más viejo al más nuevo.
export function historial(id, anio, esLaActual) {
  const url = `${SITIO}common/v3/sports/soccer/athletes/${encodeURIComponent(id)}/gamelog?league=all&season=${anio}&lang=es&region=mx`;
  return consultar(`historial ${id} ${anio}`, esLaActual ? 3 : 24 * 30, url, (r, antes = []) => {
    const yaRevisados = new Map(antes.map(x => [x.evento, x.jugo]));
    const columna = Object.fromEntries(Object.entries(DATOS).map(([k, nombre]) => [k, (r.names ?? []).indexOf(nombre)]));
    return (r.seasonTypes ?? []).flatMap(t => t.categories ?? []).flatMap(c => c.events ?? []).filter(x => r.events[x.eventId]).map(({ eventId, stats }) => {
      const e = r.events[eventId], enCasa = e.homeTeamId === e.team.id, goles = [Number(e.homeTeamScore), Number(e.awayTeamScore)];
      return {
        evento: eventId, dia: e.gameDate, sede: enCasa ? "casa" : "fuera", marcador: enCasa ? goles : goles.toReversed(),
        equipo: e.team.id, rival: e.opponent?.id, contra: e.opponent?.displayName ?? "?", torneo: e.leagueName ?? "",
        seleccion: /\/countries\//.test(e.opponent?.logo ?? ""), vacio: stats.every(x => !Number(x)), jugo: yaRevisados.get(eventId),
        ...Object.fromEntries(Object.entries(columna).map(([k, i]) => [k, i < 0 ? 0 : Number(stats[i]) || 0])),
      };
    }).sort((a, b) => a.dia.localeCompare(b.dia));
  });
}

// ESPN mete en el historial los partidos en que se quedó en la banca, con todo en cero. Esto dice si de verdad jugó:
// true, false o undefined si viene en camino. Queda anotado en el mismo partido, así que se pide una sola vez. Si no se
// pudo saber, cuenta como jugado.
const revisando = new Map(); // "jugador evento": "pidiendo" o "fallo"
export function jugo(id, anio, fila) {
  if (!fila.vacio) return true;
  if (fila.jugo !== undefined) return fila.jugo;
  const clave = `${id} ${fila.evento}`;
  if (!revisando.has(clave)) {
    revisando.set(clave, "pidiendo");
    enTurno(() => bajar(`${NUCLEO}${fila.evento}/competitions/${fila.evento}/competitors/${fila.equipo}/roster/${encodeURIComponent(id)}`)).then(r => {
      fila.jugo = Boolean(r.starter || r.subbedIn?.didSub);
      anotar(`historial ${id} ${anio}`, guardado(`historial ${id} ${anio}`));
      revisando.delete(clave);
    }).catch(() => revisando.set(clave, "fallo")).finally(() => alLlegar());
  }
  return revisando.get(clave) === "fallo" ? true : undefined;
}

// ---------- Buscador ----------

export const LETRAS = 3; // con menos no se busca
export function buscar(texto) {
  const limpio = texto.trim().toLowerCase();
  if (limpio.length < LETRAS) return [];
  return consultar(`buscar ${limpio}`, 24, `${SITIO}search/v2?query=${encodeURIComponent(limpio)}&limit=20&type=player`, r =>
    (r.results ?? []).flatMap(g => g.contents ?? []).filter(x => x.sport === "soccer").map(x => ({
      id: x.uid?.match(/a:(\d+)/)?.[1], nombre: x.displayName, equipo: x.subtitle ?? "",
    })).filter(x => x.id));
}
