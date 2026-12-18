/* Anuncio de entrada: presenta el Diagnóstico Égida 360° y lleva al formulario (diagnostico-360.html).
   Sale una vez por visita (sessionStorage), poco después de cargar la página. No sale en la propia página
   del diagnóstico. Para verlo de nuevo en pruebas: agregar ?anuncio=1 a la dirección. */
(() => {
  const CLAVE = "egida-anuncio-360";
  const forzar = new URLSearchParams(location.search).has("anuncio");
  if (/diagnostico-360\.html$/.test(location.pathname)) return;
  try {
    if (!forzar && sessionStorage.getItem(CLAVE)) return;
  } catch (e) {
    /* sin sessionStorage: se muestra igual */
  }

  const flecha = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9" /></svg>';
  // Anillo de 7 segmentos (las 7 áreas que revisa el diagnóstico)
  const R = 70;
  const C = 2 * Math.PI * R;
  const seg = C / 7;
  const HUECO = 18; // espacio entre segmentos (incluye las puntas redondeadas)
  const anillo = Array.from({ length: 7 }, (_, i) =>
    `<circle cx="90" cy="90" r="${R}" stroke-dasharray="${seg - HUECO} ${C - seg + HUECO}" stroke-dashoffset="${-i * seg}" style="--i: ${i}" />`,
  ).join("");
  const AREAS = ["Societario", "Laboral", "Contractual", "Patrimonial", "Tributario", "Gestión", "Riesgos"];
  const chips = AREAS.map((a, i) => `<li style="--i: ${i}">${a}</li>`).join("");

  const capa = document.createElement("div");
  capa.className = "anuncio";
  capa.innerHTML = `
    <div class="anuncio__fondo" data-cerrar></div>
    <div class="anuncio__caja" role="dialog" aria-modal="true" aria-labelledby="anuncio-titulo" aria-describedby="anuncio-texto">
      <button type="button" class="anuncio__x" data-cerrar aria-label="Cerrar anuncio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      <div class="anuncio__visual" aria-hidden="true">
        <img class="anuncio__foto" src="img/stock/estrategica-ajedrez.webp" alt="" decoding="async" />
        <span class="anuncio__velo"></span>
        <span class="anuncio__marca">Égida Jurídica</span>
        <div class="anuncio__aro">
          <svg class="anuncio__anillo" viewBox="0 0 180 180">
            <defs><linearGradient id="anuncio-cobre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6cba6" /><stop offset="1" stop-color="#c56f3a" /></linearGradient></defs>
            <circle class="anuncio__pista" cx="90" cy="90" r="${R}" />
            <g class="anuncio__segmentos">${anillo}</g>
          </svg>
          <div class="anuncio__centro"><b>360°</b><small>Diagnóstico</small></div>
        </div>
        <div class="anuncio__areas">
          <small>Revisamos 7 áreas</small>
          <ul>${chips}</ul>
        </div>
      </div>
      <div class="anuncio__cuerpo">
        <span class="anuncio__eyebrow"><i></i>Diagnóstico Égida 360°</span>
        <h2 id="anuncio-titulo">¿Tu negocio está <span class="resaltado">protegido</span> legalmente?</h2>
        <p id="anuncio-texto">Cuéntanos tu caso en unos minutos y un abogado de Égida identifica tus riesgos legales y los pasos a seguir.</p>
        <div class="anuncio__opciones">
          <a class="anuncio__op" href="diagnostico-360.html?tipo=natural#diagnostico">
            <span class="anuncio__op-txt"><small>Persona natural</small><b>Quiero formalizar mi negocio</b></span>
            <span class="anuncio__op-precio anuncio__op-precio--gratis">Gratis</span>
            <i>${flecha}</i>
          </a>
          <a class="anuncio__op" href="diagnostico-360.html?tipo=juridica#diagnostico">
            <span class="anuncio__op-txt"><small>Empresa</small><b>Diagnóstico de 7 áreas clave</b></span>
            <span class="anuncio__op-precio">S/ 100</span>
            <i>${flecha}</i>
          </a>
        </div>
        <button type="button" class="anuncio__luego" data-cerrar>Ahora no, gracias</button>
      </div>
    </div>`;

  let antes = null;
  const cerrar = () => {
    capa.classList.remove("abierto");
    document.removeEventListener("keydown", teclas);
    setTimeout(() => capa.remove(), 450);
    antes?.focus?.();
  };
  const teclas = (e) => {
    if (e.key === "Escape") return cerrar();
    if (e.key !== "Tab") return;
    // mantener el foco dentro del anuncio
    const f = [...capa.querySelectorAll("a, button")];
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  };
  capa.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]")) cerrar(); });

  const abrir = () => {
    try { sessionStorage.setItem(CLAVE, "1"); } catch (e) { /* nada */ }
    document.body.appendChild(capa);
    antes = document.activeElement;
    requestAnimationFrame(() => requestAnimationFrame(() => capa.classList.add("abierto")));
    document.addEventListener("keydown", teclas);
    setTimeout(() => capa.querySelector(".anuncio__op")?.focus({ preventScroll: true }), 400);
  };

  const iniciar = () => setTimeout(abrir, forzar ? 300 : 1800);
  if (document.readyState === "complete") iniciar();
  else addEventListener("load", iniciar, { once: true });
})();
