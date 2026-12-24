// El globo que explica una marca de una gráfica. Sale al señalarla con el mouse, al tocarla, al pasar el
// dedo por encima o con las flechas del teclado.

const globo = document.createElement("div");
globo.id = "globo";
globo.role = "status";
globo.hidden = true;
document.body.append(globo);
let activa = null;

const crear = (etiqueta, texto, clase = "") => Object.assign(document.createElement(etiqueta), { textContent: texto, className: clase });

export function ocultar() {
  activa?.classList.remove("activa");
  activa = null;
  globo.hidden = true;
}

function mostrar(marca) {
  if (marca === activa) return;
  ocultar();
  if (!marca) return;
  activa = marca;
  marca.classList.add("activa");
  const [titulo, filas] = JSON.parse(marca.dataset.globo);
  globo.replaceChildren(crear("p", titulo), ...filas.map(([lado, texto, dato]) => {
    const fila = crear("div", "", lado);
    fila.append(crear("i", ""), crear("span", texto), crear("b", dato));
    return fila;
  }));
  globo.hidden = false;
  // Arriba de la marca y sin salirse de la pantalla; si no cabe arriba, debajo.
  const zoom = globo.currentCSSZoom ?? 1, r = marca.getBoundingClientRect(), g = globo.getBoundingClientRect();
  const x = Math.max(8, Math.min(r.left + r.width / 2 - g.width / 2, document.documentElement.clientWidth - g.width - 8));
  const y = r.top - g.height - 30;
  globo.style.left = `${x / zoom}px`;
  globo.style.top = `${(y < 56 ? r.bottom + 48 : y) / zoom}px`;
}

const debajo = e => document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-globo]") ?? null;
document.addEventListener("pointerdown", e => mostrar(debajo(e)));
document.addEventListener("pointermove", e => {
  // Con el dedo, solo si empezó sobre una gráfica; al levantarlo, el globo se queda.
  if (e.pointerType === "mouse" || activa) mostrar(debajo(e) ?? (e.pointerType === "mouse" ? null : activa));
});
document.addEventListener("pointercancel", ocultar);
document.documentElement.addEventListener("pointerleave", e => e.pointerType === "mouse" && ocultar());
addEventListener("scroll", ocultar, { passive: true });

document.addEventListener("keydown", e => {
  if (e.key === "Escape") return ocultar();
  const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  const marcas = paso && e.target.tabIndex === 0 ? [...e.target.querySelectorAll("[data-globo]")] : [];
  if (!marcas.length) return;
  e.preventDefault();
  const i = marcas.indexOf(activa); // al entrar se empieza por la última, que es la más reciente
  mostrar(marcas[i < 0 ? marcas.length - 1 : Math.max(0, Math.min(marcas.length - 1, i + paso))]);
});
// Al tocar otra gráfica el foco cambia después de abrir el globo nuevo: ese no se cierra.
document.addEventListener("focusout", e => e.target.contains(activa) && ocultar());
