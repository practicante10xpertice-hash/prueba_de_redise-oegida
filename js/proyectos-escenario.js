/* Proyectos: escalera de precios + escenario con foto.
   Al elegir un proyecto cambia la foto, el precio "corre" desde el anterior y el contenido entra escalonado.
   Avance automático cada 6 s solo con la sección en pantalla; se pausa con el mouse o el foco y se detiene un rato al elegir a mano. */
(() => {
  const raiz = document.querySelector("[data-pe]");
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll(".pe-item")];
  const paneles = [...raiz.querySelectorAll(".pe-panel")];
  const lista = raiz.querySelector(".pe-lista");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const valor = (el) => Number(el.textContent.replace(/[^\d]/g, ""));
  const formato = (v) => "S/ " + Math.round(v).toLocaleString("en-US");
  let actual = 0;
  let precioPrevio = valor(paneles[0].querySelector("[data-pe-monto]"));

  const contar = (el, desde) => {
    const hasta = Number(el.dataset.fin || (el.dataset.fin = valor(el)));
    if (quieto || desde === hasta) { el.textContent = formato(hasta); return; }
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / 800);
      el.textContent = formato(desde + (hasta - desde) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };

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
    const monto = p.querySelector("[data-pe-monto]");
    contar(monto, precioPrevio);
    precioPrevio = Number(monto.dataset.fin);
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

  // el precio del primer proyecto cuenta desde 0 cuando la sección aparece
  const primero = paneles[0].querySelector("[data-pe-monto]");
  const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { obs.disconnect(); if (actual === 0) contar(primero, 0); } }, { threshold: 0.6 });
  obs.observe(primero);
})();
