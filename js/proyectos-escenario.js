/* Proyectos: lista de proyectos + escenario con foto (sin precios: se cotizan).
   Al elegir un proyecto cambia la foto y el contenido entra escalonado.
   Avance automático cada 6 s solo con la sección en pantalla; se pausa con el mouse o el foco y se detiene un rato al elegir a mano. */
(() => {
  const raiz = document.querySelector("[data-pe]");
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll(".pe-item")];
  const paneles = [...raiz.querySelectorAll(".pe-panel")];
  const lista = raiz.querySelector(".pe-lista");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 0;

  const elegir = (i, enfocar) => {
    if (i === actual) return;
    const anterior = actual;
    actual = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => {
      const si = k === actual;
      t.classList.toggle("activo", si);
      t.setAttribute("aria-selected", si);
      t.tabIndex = si ? 0 : -1;
    });
    paneles[anterior].classList.remove("activo");
    paneles[anterior].hidden = true;
    const p = paneles[actual];
    p.hidden = false;
    void p.offsetWidth; // reinicia las animaciones de entrada
    p.classList.add("activo");
    const tab = tabs[actual];
    if (enfocar) tab.focus();
    // en móvil la lista es horizontal: lleva la pestaña elegida a la vista sin mover la página
    if (lista.scrollWidth > lista.clientWidth + 4) lista.scrollTo({ left: tab.parentElement.offsetLeft - 16, behavior: quieto ? "auto" : "smooth" });
  };

  // avance automático
  let enPantalla = false;
  let detenido = false;
  let espera = 0;
  const estado = () => raiz.classList.toggle("corriendo", !quieto && enPantalla && !detenido);
  new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; estado(); }, { threshold: 0.35 }).observe(raiz);
  const tomarControl = () => {
    detenido = true;
    estado();
    clearTimeout(espera);
    espera = setTimeout(() => { detenido = false; estado(); }, 12000);
  };
  raiz.addEventListener("animationend", (e) => {
    if (e.animationName === "pe-tiempo" && e.target.closest(".pe-item") === tabs[actual]) elegir(actual + 1);
  });
  raiz.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") raiz.classList.add("pausado"); });
  raiz.addEventListener("pointerleave", () => raiz.classList.remove("pausado"));
  raiz.addEventListener("focusin", () => raiz.classList.add("pausado"));
  raiz.addEventListener("focusout", () => raiz.classList.remove("pausado"));

  tabs.forEach((t, i) => t.addEventListener("click", () => { tomarControl(); elegir(i); }));
  lista.addEventListener("keydown", (e) => {
    const mapa = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let i = null;
    if (e.key in mapa) i = actual + mapa[e.key];
    if (e.key === "Home") i = 0;
    if (e.key === "End") i = tabs.length - 1;
    if (i === null) return;
    e.preventDefault();
    tomarControl();
    elegir(Math.max(0, Math.min(tabs.length - 1, i)), true);
  });
  lista.addEventListener("touchstart", tomarControl, { passive: true });
})();
