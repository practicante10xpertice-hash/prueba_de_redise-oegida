/* Servicios › Áreas de práctica: explorador de áreas.
   Al elegir un área en el índice se muestra su detalle (especialidades) con entrada escalonada.
   Teclado: flechas, Inicio y Fin. En móvil el índice es una fila deslizable. */
(() => {
  const raiz = document.querySelector("[data-ax]");
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll(".ax-item")];
  const paneles = [...raiz.querySelectorAll(".ax-panel")];
  const lista = raiz.querySelector(".ax-lista");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let actual = 0;

  const elegir = (i, enfocar) => {
    i = Math.max(0, Math.min(tabs.length - 1, i));
    if (i === actual) return;
    paneles[actual].classList.remove("activo");
    paneles[actual].hidden = true;
    actual = i;
    tabs.forEach((t, k) => {
      const si = k === actual;
      t.classList.toggle("activo", si);
      t.setAttribute("aria-selected", si);
      t.tabIndex = si ? 0 : -1;
    });
    const p = paneles[actual];
    p.hidden = false;
    void p.offsetWidth; // reinicia las animaciones de entrada
    p.classList.add("activo");
    if (enfocar) tabs[actual].focus();
    const movil = lista.scrollWidth > lista.clientWidth + 4;
    if (movil) {
      // lleva la pestaña a la vista dentro de la fila, sin mover la página
      lista.scrollTo({ left: tabs[actual].parentElement.offsetLeft - 16, behavior: quieto ? "auto" : "smooth" });
    } else {
      // en PC, si el detalle quedó arriba fuera de la vista, lo acerca
      const r = raiz.querySelector(".ax-detalle").getBoundingClientRect();
      // (deja espacio para el menú y la barra de pestañas que quedan fijos arriba)
      if (r.top < 150) window.scrollBy({ top: r.top - 180, behavior: quieto ? "auto" : "smooth" });
    }
  };

  tabs.forEach((t, i) => t.addEventListener("click", () => elegir(i)));
  lista.addEventListener("keydown", (e) => {
    const mapa = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let i = null;
    if (e.key in mapa) i = actual + mapa[e.key];
    if (e.key === "Home") i = 0;
    if (e.key === "End") i = tabs.length - 1;
    if (i === null) return;
    e.preventDefault();
    elegir(i, true);
  });
})();
