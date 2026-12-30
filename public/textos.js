// Nombres de ligas, mercados y rachas; formatos de números y fechas; y la plantilla de HTML.

// Plantilla que escapa todo lo que se inserta, porque los nombres vienen de un CSV ajeno.
class Html {
  constructor(texto) { this.texto = texto; }
}
const escapar = x => String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pintar = x =>
  x instanceof Html ? x.texto
  : Array.isArray(x) ? x.map(pintar).join("")
  : x === null || x === undefined || x === false ? ""
  : escapar(x);
export const html = (partes, ...datos) =>
  new Html(partes.reduce((texto, parte, i) => texto + pintar(datos[i - 1]) + parte));

export const LIGAS = {
  E0: "Premier League", SP1: "LaLiga", I1: "Serie A", D1: "Bundesliga", F1: "Ligue 1", N1: "Eredivisie",
  P1: "Liga Portugal", E1: "Championship", B1: "Liga belga", SC0: "Liga escocesa", I2: "Serie B",
};
// Para usarla en una frase: "de la Serie B", pero "de LaLiga".
export const laLiga = clave => (clave === "SP1" ? "" : "la ") + LIGAS[clave];
export const SIGLAS = { E0: "PL", SP1: "LL", I1: "SA", D1: "BL", F1: "L1", N1: "ED", P1: "PT", E1: "CH", B1: "BE", SC0: "SC", I2: "SB" };

// Dos letras para el círculo de un equipo: "Real Madrid" da RM y "Villarreal", VI.
export function iniciales(nombre) {
  const [a = "?", b] = nombre.normalize("NFD").replace(/[^a-z\s]/gi, "").split(/\s+/).filter(x => x && !/^(de|la)$/i.test(x));
  return (b ? a[0] + b[0] : a.slice(0, 2)).toUpperCase();
}

// Tres letras para el pie de una gráfica: "Man City" da MCI y "Leeds", LEE.
export function siglas(nombre) {
  const x = nombre.normalize("NFD").replace(/[^a-z\s]/gi, "").split(/\s+/).filter(y => y && !/^(de|la)$/i.test(y));
  return (x.length > 1 ? x[0][0] + x.at(-1).slice(0, 2) : (x[0] ?? "?").slice(0, 3)).toUpperCase();
}

// "mas" con 2.5 da "mas25" (Más de 2.5) y "no mas25" (Menos de 2.5).
const masMenos = (base, lineas, que) =>
  [["", "Más"], ["no ", "Menos"]].flatMap(([no, palabra]) =>
    lineas.map(x => [no + base + String(x).replace(".", ""), `${palabra} de ${x} ${que}`]));

export const MERCADOS = [
  ["Resultado", [
    ["1", "Gana el local"], ["X", "Empate"], ["2", "Gana la visita"],
    ["1X", "Local o empate"], ["X2", "Empate o visita"], ["12", "Local o visita"]]],
  ["Quién marca", [
    ["ambos", "Ambos marcan"], ["no ambos", "No marcan los dos"],
    ["marca_local", "Marca el local"], ["no marca_local", "El local no marca"],
    ["marca_visita", "Marca la visita"], ["no marca_visita", "La visita no marca"]]],
  ["Goles", masMenos("mas", [1.5, 2.5, 3.5], "goles")],
  ["Primera mitad", masMenos("mitad", [0.5, 1.5], "goles en la 1.ª mitad")],
  ["Corners", masMenos("corners", [8.5, 9.5, 10.5], "corners")],
  ["Amarillas", masMenos("amarillas", [3.5, 4.5, 5.5], "amarillas")],
];
const MERCADO = new Map(MERCADOS.flatMap(([, lista]) => lista));
export const nombreMercado = m => MERCADO.get(m);

// Tipos de racha: clave, nombre en los menús y cómo se dice después de "9 seguidos".
const rachaMasMenos = (...x) => masMenos(...x).map(([clave, nombre]) => [clave, nombre, `con ${nombre.toLowerCase()}`]);
export const RACHAS = [
  ["Resultado", [
    ["gana", "Gana", "ganando"], ["empata", "Empata", "empatando"], ["pierde", "Pierde", "perdiendo"],
    ["no pierde", "Invicto", "sin perder"], ["no gana", "Sin ganar", "sin ganar"],
    ["no empata", "Sin empatar", "sin empatar"]]],
  ["Goles del equipo", [
    ["marca", "Marca", "marcando"], ["no marca", "Sin marcar", "sin marcar"],
    ["recibe", "Recibe gol", "recibiendo gol"], ["no recibe", "Portería a cero", "sin recibir gol"]]],
  ["Goles del partido", [
    ["ambos", "Ambos marcan", "con ambos marcan"], ["no ambos", "No marcan los dos", "sin que marquen los dos"],
    ...rachaMasMenos("mas", [1.5, 2.5, 3.5], "goles"),
    ["mitad05", "Gol en la 1.ª mitad", "con gol en la 1.ª mitad"]]],
  ["Corners y amarillas", [
    ...rachaMasMenos("corners", [9.5], "corners"), ...rachaMasMenos("amarillas", [3.5], "amarillas")]],
];
export const TIPOS = RACHAS.flatMap(([, lista]) => lista);
const RACHA = new Map(TIPOS.map(t => [t[0], t]));
export const nombreRacha = tipo => RACHA.get(tipo)[1];
export const fraseRacha = tipo => RACHA.get(tipo)[2];

// "9 seguidos fuera con ambos marcan"
const LUGAR = { todos: "", casa: " en casa", fuera: " fuera" };
export const seguidos = n => `${n} ${n === 1 ? "seguido" : "seguidos"}`;
export const contarRacha = (n, tipo, vista = "todos") => `${seguidos(n)}${LUGAR[vista]} ${fraseRacha(tipo)}`;

export const pct = x => `${Math.round(100 * x)}%`;
export const cuotaJusta = x => (x > 0 ? (1 / x).toFixed(2) : "–");
// La cuota justa de algo que pasó "veces" de n. Suma un acierto y un fallo (regla de Laplace): 10 de 10 da 1.09 y no 1.00.
export const cuotaDeVeces = (veces, n) => cuotaJusta((veces + 1) / (n + 2));
// Ganancia o pérdida: el signo va siempre, para no depender del color.
export const conSigno = x => (Math.abs(x) < 0.005 ? "0.00" : `${x > 0 ? "+" : "−"}${Math.abs(x).toFixed(2)}`);

// Los formatos usan la zona horaria del teléfono.
const formato = opciones => new Intl.DateTimeFormat("es-SV", opciones);
const HORA = formato({ hour: "numeric", minute: "2-digit" });
const DIA = formato({ weekday: "long", day: "numeric", month: "long" }); // "viernes, 18 de diciembre"
const DIA_SEMANA = formato({ weekday: "long", day: "numeric" });
const DIA_CORTO = formato({ weekday: "short", day: "numeric" });
const FECHA = formato({ day: "numeric", month: "short" });
const FECHA_LARGA = formato({ day: "numeric", month: "short", year: "numeric" });
export const hora = d => HORA.format(d).replace(/\s/g, "\u00a0"); // para que "a. m." no se parta en dos líneas
export const cuando = d => `${DIA_CORTO.format(d)}, ${hora(d)}`;
export const fecha = (texto, conAnio) => (conAnio ? FECHA_LARGA : FECHA).format(new Date(`${texto}T12:00`));

// "2025-09-14" es de la temporada 2025/26: cambian en julio, igual que en el motor.
export function temporada(texto) {
  const a = texto.slice(0, 4) - (texto.slice(5, 7) < "07");
  return `${a}/${String(a + 1).slice(2)}`;
}

export const dia = d => DIA.format(d).replace(",", "");
// "Hoy", "Mañana" o "Domingo 20"
const medianoche = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export function diaCorto(d, ahora) {
  const faltan = Math.round((medianoche(d) - medianoche(ahora)) / 864e5);
  const texto = DIA_SEMANA.format(d).replace(",", "");
  return ["Hoy", "Mañana"][faltan] ?? texto[0].toUpperCase() + texto.slice(1);
}
