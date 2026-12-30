// El resumen: lo que más llama la atención del próximo día con partidos. Lo primero que se ve al abrir.
import { cumple, probabilidad } from "./escenarios.js";
import { filaPick } from "./mis-picks.js";
import { contar, duelo, esFavorito, filaRacha, ir, partido, puesto, rotulo } from "./piezas.js";
import { rachaDe } from "./rachas.js";
import { dia, diaCorto, hora, html, LIGAS, nombreMercado, TIPOS } from "./textos.js";

const sumar = lista => lista.reduce((a, b) => a + b, 0);
const mayor = (lista, valor) => lista.reduce((a, b) => (a && valor(a) >= valor(b) ? a : b), null);
const verTodo = (texto, ...ruta) => html`<a href="${ir(...ruta)}">${texto}</a>`;

// De cada mercado, el partido y el lado con el porcentaje más alto. Se dejan fuera los que casi siempre ganarían,
// como doble oportunidad o más de 1.5.
const LADOS = [["1", "X", "2"], ["mas25", "no mas25"], ["ambos", "no ambos"], ["corners95", "no corners95"], ["amarillas35", "no amarillas35"]];
const masProbables = partidos => LADOS.map(lados => mayor(
  partidos.flatMap(p => lados.map(mercado => ({ p, mercado, x: probabilidad(mercado, p.p) }))).filter(c => c.x !== null), c => c.x)).filter(Boolean);

// Las rachas más raras de los equipos que juegan: 4 seguidos empatando dice más que 10 seguidos marcando. Lo rara
// que es sale de qué tan seguido pasa eso en su liga. Una por equipo, para que no se repitan.
const MINIMO = 4;
function rachasRaras(d, partidos) {
  const frecuencias = new Map();
  const frecuencia = (liga, tipo) => {
    const clave = `${liga} ${tipo}`;
    if (!frecuencias.has(clave)) {
      const x = d.rachas.filter(e => e.liga === liga).map(e => rachaDe(e.todos, tipo));
      frecuencias.set(clave, sumar(x.map(r => r.veces)) / sumar(x.map(r => r.n)));
    }
    return frecuencias.get(clave);
  };
  const juegan = new Set(partidos.flatMap(p => [`${p.liga} ${p.local}`, `${p.liga} ${p.visita}`]));
  return d.rachas.filter(e => juegan.has(`${e.liga} ${e.equipo}`))
    .map(e => mayor(TIPOS.map(([tipo]) => ({ e, tipo, ...rachaDe(e.todos, tipo) })).filter(r => r.seguidos >= MINIMO)
      .map(r => ({ ...r, rareza: -r.seguidos * Math.log(frecuencia(e.liga, r.tipo)) })), r => r.rareza))
    .filter(Boolean).sort((a, b) => b.rareza - a.rareza).slice(0, 5);
}

export function resumen(d) {
  const primero = new Date(d.proximos[0].inicio), esEseDia = p => new Date(p.inicio).toDateString() === primero.toDateString();
  const delDia = d.proximos.filter(esEseDia), favoritos = d.porJugar.filter(p => esFavorito(d, p));
  const picks = d.picks.filter(x => new Date(x.inicio) > d.ahora).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const escenarios = [...d.propios, ...d.escenarios].map(e => [e, delDia.filter(p => cumple(p, e))]).filter(([, x]) => x.length);
  const probables = masProbables(delDia), rachas = rachasRaras(d, delDia);
  return html`
    ${favoritos.length > 0 && html`<section>${rotulo("Tus favoritos", contar(favoritos.length, "partido", "partidos"))}
      <ul class="lista doble">${favoritos.map(p => partido(d, p, `${LIGAS[p.liga]} · ${diaCorto(new Date(p.inicio), d.ahora)}`))}</ul></section>`}
    ${!d.favoritos.size && html`<p class="nota invita">Elige tus equipos y sus partidos saldrán aquí primero.
      <button type="button" class="enlace-texto" data-accion="elegir-favoritos">Elegir favoritos</button></p>`}
    ${picks.length > 0 && html`<section>${rotulo("Tus picks por jugarse", verTodo("Ver todos", "picks"))}<ul class="lista doble">${picks.map(x => filaPick(d, x))}</ul></section>`}
    <section>${rotulo(dia(primero), contar(d.porJugar.filter(esEseDia).length, "partido", "partidos"))}</section>
    <div class="columnas">
      <section>${rotulo("Lo más probable", verTodo("Ver ranking", "ranking"))}
        <ol class="lista">${probables.map(({ p, mercado, x }) => puesto(d, p, x,
          html`<b>${nombreMercado(mercado)}</b> <small>${duelo(d, p)}</small> <small>${LIGAS[p.liga]} · ${hora(new Date(p.inicio))}</small>`))}</ol>
        <p class="nota">El partido con el porcentaje más alto de cada mercado, según la app.</p></section>
      ${rachas.length > 0 && html`<section>${rotulo("Rachas que se juegan", verTodo("Ver todas", "rachas"))}
        <ol class="lista">${rachas.map(r => filaRacha(d, r, "todos"))}</ol>
        <p class="nota">Las más raras para su liga, una por equipo. Que una racha sea larga no la hace más probable: a la derecha, lo que da la app a que siga.</p></section>`}
    </div>
    ${escenarios.length > 0 && html`<section>${rotulo("Escenarios que se cumplen", verTodo("Ver todos", "escenarios"))}
      <ul class="lista doble">${escenarios.map(([e, x]) => html`<li><a class="fila senal hay" href="${ir("escenario", e.id)}">
        <span><b>${e.nombre}</b> <small>${x.slice(0, 2).map(p => duelo(d, p)).join(", ")}${x.length > 2 && ` y ${x.length - 2} más`}</small></span>
        <strong>${x.length} <small>${x.length === 1 ? "partido" : "partidos"}</small></strong></a></li>`)}</ul></section>`}`;
}
