/* Planes (estilo "PricingSection"): aparición FadeUp al entrar en pantalla y borde que sigue al cursor (SpotlightBorder). */
(() => {
  const raiz = document.querySelector(".pc");
  if (!raiz) return;
  // FadeUp: una sola vez, cuando el 30 % del elemento es visible
  const obs = new IntersectionObserver(
    (entradas) => entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("pc-visto"); obs.unobserve(e.target); } }),
    { threshold: 0.3 },
  );
  raiz.querySelectorAll(".pc-fade").forEach((el) => obs.observe(el));
  // SpotlightBorder: las variables --spot-x / --spot-y siguen al puntero dentro de cada tarjeta
  raiz.querySelectorAll(".pc-spot").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", `${e.clientX - r.left}px`);
      el.style.setProperty("--spot-y", `${e.clientY - r.top}px`);
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--spot-x", "-9999px"); el.style.setProperty("--spot-y", "-9999px"); });
  });

  // Carrusel (proyectos): flechas, arrastre con el mouse, teclado, barra de progreso y contador
  const pista = raiz.querySelector("[data-pc-carrusel]");
  if (!pista) return;
  const cartas = [...pista.querySelectorAll(":scope > .pc-spot")];
  const ant = raiz.querySelector("[data-pc-ant]");
  const sig = raiz.querySelector("[data-pc-sig]");
  const barra = raiz.querySelector("[data-pc-barra]");
  const contador = raiz.querySelector("[data-pc-contador]");
  const total = String(cartas.length).padStart(2, "0");
  const paso = () => (cartas[1] ? cartas[1].offsetLeft - cartas[0].offsetLeft : pista.clientWidth);
  const actualizar = () => {
    const max = pista.scrollWidth - pista.clientWidth;
    const x = pista.scrollLeft;
    const visibles = Math.max(1, Math.round(pista.clientWidth / paso()));
    const i = Math.min(cartas.length - 1, Math.round(x / paso()));
    const ancho = (visibles / cartas.length) * 100;
    barra.style.width = `${ancho}%`;
    barra.style.marginLeft = `${max > 0 ? (x / max) * (100 - ancho) : 0}%`;
    contador.textContent = `${String(i + 1).padStart(2, "0")} / ${total}`;
    ant.disabled = x <= 4;
    sig.disabled = x >= max - 4;
    const izq = pista.getBoundingClientRect().left;
    const der = izq + pista.clientWidth;
    cartas.forEach((c) => {
      const r = c.getBoundingClientRect();
      c.classList.toggle("pc-fuera", r.left < izq - 20 || r.right > der + 20);
    });
  };
  // clics seguidos suman tarjetas aunque el desplazamiento anterior no haya terminado
  let destino = null;
  let destinoT = 0;
  const mover = (dir) => {
    const max = Math.round((pista.scrollWidth - pista.clientWidth) / paso());
    const base = destino !== null && performance.now() - destinoT < 700 ? destino : Math.round(pista.scrollLeft / paso());
    destino = Math.max(0, Math.min(max, base + dir));
    destinoT = performance.now();
    pista.scrollTo({ left: destino * paso(), behavior: "smooth" });
  };
  ant.addEventListener("click", () => mover(-1));
  sig.addEventListener("click", () => mover(1));
  pista.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); mover(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); mover(-1); }
  });
  let cuadro = 0;
  pista.addEventListener("scroll", () => { cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(actualizar); }, { passive: true });
  window.addEventListener("resize", actualizar);
  // arrastre con el mouse (en táctil se usa el desplazamiento nativo)
  let inicio = null;
  let arrastro = false;
  // tras arrastrar no se abre el enlace de la tarjeta soltada
  pista.addEventListener("click", (e) => { if (arrastro) { e.preventDefault(); e.stopPropagation(); } }, true);
  pista.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    inicio = { x: e.clientX, scroll: pista.scrollLeft, movio: false };
  });
  window.addEventListener("pointermove", (e) => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x;
    if (!inicio.movio && Math.abs(dx) > 6) { inicio.movio = true; pista.classList.add("pc-arrastrando"); }
    if (inicio.movio) pista.scrollLeft = inicio.scroll - dx;
  });
  window.addEventListener("pointerup", () => {
    if (!inicio) return;
    const movio = inicio.movio;
    inicio = null;
    if (!movio) return;
    arrastro = true;
    setTimeout(() => { arrastro = false; }, 0);
    pista.classList.remove("pc-arrastrando");
    // encaja en la tarjeta más cercana
    const i = Math.round(pista.scrollLeft / paso());
    pista.scrollTo({ left: i * paso(), behavior: "smooth" });
  });
  actualizar();

  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // precios que cuentan desde 0 la primera vez que la tarjeta aparece
  const formato = (v) => "S/ " + Math.round(v).toLocaleString("en-US");
  const contar = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (!e.isIntersecting) return;
    contar.unobserve(e.target);
    const el = e.target;
    const fin = Number(el.textContent.replace(/[^\d]/g, ""));
    if (!fin || quieto) return;
    const t0 = performance.now();
    const dur = 1300;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = formato(fin * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }), { threshold: 0.6 });
  pista.querySelectorAll(".pc-precio__monto").forEach((el) => contar.observe(el));

  // avance automático suave: solo con la sección en pantalla y se pausa al interactuar
  if (quieto) return;
  let enPantalla = false;
  let pausa = false;
  let ultimoToque = 0;
  new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; }, { threshold: 0.4 }).observe(pista);
  pista.addEventListener("pointerenter", () => { pausa = true; });
  pista.addEventListener("pointerleave", () => { pausa = false; });
  pista.addEventListener("focusin", () => { pausa = true; });
  pista.addEventListener("focusout", () => { pausa = false; });
  ["pointerdown", "touchstart", "wheel"].forEach((ev) => pista.addEventListener(ev, () => { ultimoToque = performance.now(); }, { passive: true }));
  [ant, sig].forEach((b) => b.addEventListener("click", () => { ultimoToque = performance.now(); }));
  setInterval(() => {
    if (!enPantalla || pausa || document.hidden || performance.now() - ultimoToque < 8000) return;
    if (sig.disabled) { destino = 0; destinoT = performance.now(); pista.scrollTo({ left: 0, behavior: "smooth" }); }
    else mover(1);
  }, 4200);
})();
