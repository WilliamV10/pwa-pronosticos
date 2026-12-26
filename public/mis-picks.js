// La pantalla de tus picks y el cuadro para guardar o cambiar uno.
import { acumulado, ganado } from "./graficas.js";
import { acerto, balance, clavePick, ganancia, porMercado, terminados } from "./picks.js";
import { cifra, contar, idDe, ir, larga, medidor, nombre, pocosDatos, rotulo, tira, vacio } from "./piezas.js";
import { conSigno, cuando, cuotaJusta, fecha, html, nombreMercado, pct } from "./textos.js";

export const pestanasPicks = abierta => {
  const pestanas = [["picks", "Mis picks"], ["aciertos", "Aciertos"]];
  return html`<h1 class="oculto">${pestanas.find(([k]) => k === abierta)[1]}</h1>
    <div class="dias">${pestanas.map(([k, texto]) => html`<a href="${ir(k)}"${k === abierta && html` aria-current="page"`}>${texto}</a>`)}</div>`;
};

// "Gana el local" con sus equipos: "Gana Arsenal".
const mercadoConEquipos = (d, x) => nombreMercado(x.mercado).replace(/(el |la )?(local|visita)/gi, (...[, , lado]) => nombre(d, x[lado.toLowerCase()]));
const dinero = x => html`<span class="${x > 0.005 ? "gana" : x < -0.005 && "pierde"}">${conSigno(x)}</span>`;

export function filaPick(d, x) {
  const ok = x.real && acerto(x), empezo = new Date(x.inicio) <= d.ahora;
  const equipos = `${nombre(d, x.local)} ${x.real ? x.real.goles.join("–") : "·"} ${nombre(d, x.visita)}`;
  return html`<li><button type="button" class="fila pick" id="${idDe("fila", clavePick(x))}" data-accion="pick" data-valor="${clavePick(x)}">
    ${x.real ? html`<i class="marca ${ok ? "si" : "no"}" role="img" aria-label="${ok ? "Se dio" : "No se dio"}">${ok ? "✓" : "✗"}</i>` : html`<i class="marca espera" aria-hidden="true"></i>`}
    <span><b>${mercadoConEquipos(d, x)}</b> <small>${equipos}</small>
      <small>${x.real ? fecha(x.inicio.slice(0, 10), true) : empezo ? "Esperando el resultado" : cuando(new Date(x.inicio))}</small></span>
    <strong>${x.cuota ? (x.real ? dinero(ganancia(x)) : x.cuota.toFixed(2)) : cifra(x.prob)} <small>${
      !x.cuota ? "la app" : x.real ? `a ${x.cuota.toFixed(2)}` : `la app ${pct(x.prob)}`}</small></strong></button></li>`;
}

export function misPicks(d, aviso) {
  const hechos = terminados(d.picks), { n, aciertos, dicho, conCuota, ganancia: total } = balance(d.picks);
  const pendientes = d.picks.filter(x => !x.real).sort((a, b) => a.inicio.localeCompare(b.inicio));
  return html`${pestanasPicks("picks")}
    ${!d.picks.length && vacio("Todavía no tienes picks.", "Abre un partido, entra en Mercados y toca un porcentaje. Cuando el partido termine, la app lo marca sola.")}
    ${n > 0 && html`<section>${rotulo("Cómo te ha ido", contar(n, "terminado", "terminados"))}
      ${tira([["Acertaste", html`${aciertos}<i>/${n}</i>`, `${pct(aciertos / n)} de las veces`], ["La app decía", cifra(dicho), "en promedio"],
        ["Ganancia", total === null ? "–" : dinero(total), !conCuota ? "sin cuotas guardadas" : `apostando 1 en ${conCuota < n ? `los ${conCuota} con cuota` : "cada uno"}`]])}
      ${n < 100 && html`<p class="nota">${pocosDatos(n)} Con menos de 100 picks, la suerte todavía pesa más que el acierto.</p>`}</section>`}
    ${pendientes.length > 0 && html`<section>${rotulo("Pendientes", pendientes.length)}<ul class="lista doble">${pendientes.map(x => filaPick(d, x))}</ul></section>`}
    ${n > 0 && html`<div class="columnas">
      <div>${ganado(hechos.filter(x => x.cuota).map(x => ({ dia: x.inicio.slice(0, 10), texto: `${mercadoConEquipos(d, x)} ${acerto(x) ? "✓" : "✗"}`, ganancia: ganancia(x) })))}
        ${acumulado(hechos.map(x => [x.inicio.slice(0, 10), x.prob, acerto(x)]), "Cuánto aciertas")}</div>
      <section>${rotulo("Por mercado")}
        <p class="clave"><span><i class="lleno"></i>Lo que se dio</span><span><i class="raya"></i>Lo que decía la app</span></p>
        <table class="tramos por-mercado"><thead><tr><th scope="col">Mercado</th><th scope="col">Decía</th><th scope="col">Se dio</th><th scope="col">Ganancia</th></tr></thead>
          <tbody>${porMercado(d.picks).map(m => html`<tr><th scope="row">${nombreMercado(m.mercado)}${medidor(m.aciertos / m.n, m.dicho)}</th>
            <td>${pct(m.dicho)}</td><td class="mayor">${m.aciertos} de ${m.n}</td><td>${m.ganancia === null ? "–" : dinero(m.ganancia)}</td></tr>`)}</tbody></table></section></div>
      <section>${rotulo("Terminados", n)}${larga("mas-picks", hechos.toReversed().map(x => filaPick(d, x)), 10, "lista doble")}</section>`}
    <section>${rotulo("Copia de seguridad")}
      <p class="nota">Tus picks, favoritos y escenarios se guardan solo en este teléfono. Baja una copia para no perderlos o para pasarlos a otro.</p>
      <div class="acciones"><button type="button" class="boton suave" id="copia" data-accion="copia">Bajar una copia</button>
        <label class="boton suave">Restaurar una copia<input type="file" class="oculto" id="restaurar" accept="application/json,.json" data-accion="restaurar"></label></div>
      <p class="nota" role="status">${aviso}</p></section>`;
}

// El cuadro que sale al tocar un porcentaje o un pick guardado. El valor del botón dice qué hacer al cerrarlo.
export function cuadroPick(d, x, { guardado, conEnlace }) {
  return html`<form method="dialog">
    <p>${nombre(d, x.local)} – ${nombre(d, x.visita)}, ${cuando(new Date(x.inicio))}</p>
    <h2 id="cuadro-titulo">${mercadoConEquipos(d, x)}</h2>
    ${tira([[guardado ? "La app daba" : "La app da", cifra(x.prob)], ["Justa", cuotaJusta(x.prob)],
      ...(x.real ? [["Resultado", x.real.goles.join("–"), acerto(x) ? "✓ se dio" : "✗ no se dio"]] : [])])}
    <label class="campo"><span>Cuota que te pagan (opcional)</span><input type="number" inputmode="decimal" id="cuota" min="1.01" max="1000" step="any"
      value="${x.cuota ?? ""}" placeholder="Por ejemplo, 1.85" autocomplete="off"></label>
    <div class="acciones"><button class="boton" value="guardar" autofocus>Guardar</button>
      <button class="boton suave" value="" formnovalidate>Cancelar</button></div>
    ${guardado && html`<div class="acciones"><button class="boton suave" value="quitar" formnovalidate>Quitar pick</button>${
      conEnlace && html`<a class="boton suave" href="${ir("partido", x.partido)}">Ver el partido</a>`}</div>`}
  </form>`;
}
