/* Planes mensuales: selector por etapa + 3 tarjetas de entrada (los 3 planes avanzados se despliegan con una franja)
   + un solo panel con el detalle del plan elegido.
   Datos: <script id="pl-datos"> en planes.html. También resalta la columna del plan en el comparativo. */
(() => {
  const raiz = document.querySelector("[data-pl]");
  const datos = document.getElementById("pl-datos");
  if (!raiz || !datos) return;
  const P = JSON.parse(datos.textContent);
  const panel = raiz.querySelector("[data-pl-panel]");
  const contEntrada = raiz.querySelector("[data-pl-ofertas]");
  const contPro = raiz.querySelector("[data-pl-pro]");
  const mas = raiz.querySelector("[data-pl-mas]");
  const avanzados = raiz.querySelector("[data-pl-avanzados]");
  const VISIBLES = 3; // planes de entrada que se ven siempre
  const DESTACADO = 2; // "Más elegido"
  const chips = [...raiz.querySelectorAll(".pl__chips button")];
  const tabla = document.querySelector(".comparativo table");
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const miles = (n) => n.toLocaleString("en-US");
  const flecha = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9" /></svg>';
  const abajo = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg>';
  const MAX = { consultas: 30, contratos: 10, descuento: 30 };
  let actual = -1;
  let abierto = false;
  let precioMostrado = P[DESTACADO].valor;

  // ── Tarjetas de oferta ──
  const tarjeta = (p, i) => `
    <button type="button" role="tab" class="pl__card${i >= VISIBLES ? " pl__card--pro" : ""}${i === DESTACADO ? " pl__card--top" : ""}"
      id="pl-t${i}" aria-controls="pl-panel" aria-selected="false" tabindex="-1" data-pl-ir="${i}" style="--k: ${i % VISIBLES}">
      ${i === DESTACADO ? '<span class="pl__card-sello">Más elegido</span>' : ""}
      <span class="pl__card-tope"><small>Nivel ${p.num}</small><span>${esc(p.etapa)}</span></span>
      <span class="pl__card-nombre"><small>Égida</small>${esc(p.corto)}</span>
      <span class="pl__card-lema">${esc(p.lema)}</span>
      <span class="pl__card-precio"><em>S/</em><b>${miles(p.valor)}</b><small>al mes<br />+ IGV</small></span>
      <span class="pl__card-claves">${p.claves.map((c) => `<span>${esc(c)}</span>`).join("")}</span>
      <span class="pl__card-ver">
        <span class="pl__card-ver-no">Ver todo lo que incluye</span>
        <span class="pl__card-ver-si">Detalle del plan abajo</span>
        <i aria-hidden="true">${abajo}</i>
      </span>
    </button>`;
  contEntrada.innerHTML = P.slice(0, VISIBLES).map((p, i) => tarjeta(p, i)).join("");
  contPro.innerHTML = P.slice(VISIBLES).map((p, k) => tarjeta(p, k + VISIBLES)).join("");
  const tarjetas = [...raiz.querySelectorAll(".pl__card")];

  // ── Panel de detalle ──
  const medidor = (titulo, valor, texto, max) => `
    <div class="pl__medidor" style="--v: ${Math.max(0.04, valor / max)}">
      <span class="pl__medidor-tit">${titulo}</span>
      <b class="pl__medidor-num">${texto}</b>
      <span class="pl__medidor-pista"><i></i></span>
    </div>`;

  const ficha = (titulo, valor) => `<li class="${valor === "—" ? "no" : ""}"><small>${titulo}</small><b>${valor}</b></li>`;

  const render = (i) => {
    const p = P[i];
    const contratos = p.estandar + p.especial;
    panel.innerHTML = `
      <div class="pl__izq">
        <span class="pl__nivel">Nivel ${p.num} <i>de 06</i></span>
        <h3 class="pl__titulo">${esc(p.nombre)}</h3>
        <p class="pl__lema">${esc(p.lema)}</p>
        <div class="pl__precio"><span>S/</span><b data-pl-precio>${miles(precioMostrado)}</b><small>+ IGV<br />al mes</small></div>
        <p class="pl__para"><small>Dirigido a</small>${esc(p.para)}</p>
        <a class="pildora pildora--cobre pildora--grande" href="${p.href}">Quiero ${esc(p.nombre)} ${flecha}</a>
        ${p.cita ? `<blockquote class="pl__cita">${esc(p.cita)}</blockquote>` : ""}
      </div>
      <div class="pl__der">
        <div class="pl__medidores">
          ${medidor("Consultas al mes", p.consultas, `${p.consultas}`, MAX.consultas)}
          ${medidor("Contratos al mes", contratos, contratos ? `${p.estandar}<small> + ${p.especial} esp.</small>` : "—", MAX.contratos)}
          ${medidor("Descuento en adicionales", p.descuento, `${p.descuento}<small>%</small>`, MAX.descuento)}
        </div>
        <ul class="pl__fichas">
          ${ficha("Matriz de riesgos", p.matriz)}
          ${ficha("Dashboard", p.dashboard)}
          ${ficha("Reuniones", p.reunion)}
          ${ficha("Presencial Huancayo", p.presencial ? "Mensual" : "—")}
        </ul>
        ${p.problema ? `<p class="pl__problema"><small>¿Qué problema resolvemos?</small>${esc(p.problema)}</p>` : ""}
        <h4 class="pl__incluye-t">${esc(p.incluyeT)}</h4>
        <ul class="pl__lista">${p.incluye.map((x, k) => `<li style="--k: ${k}">${esc(x)}</li>`).join("")}</ul>
        ${p.cierre ? `<p class="pl__cierre"><small>${esc(p.cierreT)}</small>${esc(p.cierre)}</p>` : ""}
      </div>`;
    // medidores: arrancan en 0 y crecen
    const meds = panel.querySelectorAll(".pl__medidor");
    meds.forEach((m) => m.classList.add("pl__medidor--cero"));
    requestAnimationFrame(() => requestAnimationFrame(() => meds.forEach((m) => m.classList.remove("pl__medidor--cero"))));
    // precio: cuenta desde el anterior hasta el nuevo
    const el = panel.querySelector("[data-pl-precio]");
    const desde = precioMostrado;
    const hasta = p.valor;
    if (reducido || desde === hasta) {
      el.textContent = miles(hasta);
    } else {
      const t0 = performance.now();
      const paso = (t) => {
        const k = Math.min(1, (t - t0) / 700);
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = miles(Math.round(desde + (hasta - desde) * e));
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
    precioMostrado = hasta;
  };

  // Abre o cierra los planes avanzados. Al cerrar, si el plan elegido era avanzado, vuelve al destacado.
  const abrir = (si) => {
    abierto = si;
    raiz.classList.toggle("pl--abierto", si);
    mas.setAttribute("aria-expanded", String(si));
    avanzados.inert = !si;
    if (!si && actual >= VISIBLES) elegir(DESTACADO);
  };

  const elegir = (i, enfocar = false) => {
    if (i >= VISIBLES && !abierto) abrir(true);
    if (i === actual) return;
    actual = i;
    const otroGrupo = i < VISIBLES ? VISIBLES : 0; // cada grupo de tarjetas tiene un solo punto de entrada con Tab
    tarjetas.forEach((b, k) => {
      b.setAttribute("aria-selected", String(k === i));
      b.tabIndex = k === i || k === otroGrupo ? 0 : -1;
    });
    chips.forEach((c, k) => c.classList.toggle("activo", k === i));
    panel.setAttribute("aria-labelledby", `pl-t${i}`);
    if (enfocar) tarjetas[i].focus({ preventScroll: true });
    panel.classList.remove("pl__panel--entra");
    void panel.offsetWidth;
    panel.classList.add("pl__panel--entra");
    render(i);
    if (tabla) {
      tabla.querySelectorAll("tr").forEach((tr) => [...tr.children].forEach((c, k) => c.classList.toggle("pl-col", k === i + 1)));
    }
  };

  const ir = (el, bloque = "start") => el.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: bloque });

  raiz.addEventListener("click", (e) => {
    if (e.target.closest("[data-pl-mas]")) {
      const abrirlos = !abierto;
      abrir(abrirlos);
      if (abrirlos) setTimeout(() => ir(avanzados, "nearest"), reducido ? 0 : 250);
      return;
    }
    const b = e.target.closest("[data-pl-ir]");
    if (!b) return;
    const i = Number(b.dataset.plIr);
    elegir(i);
    if (b.closest(".pl__chips")) {
      // la etapa lleva a su tarjeta
      setTimeout(() => ir(tarjetas[i], "center"), i >= VISIBLES && !reducido ? 300 : 0);
    } else if (panel.getBoundingClientRect().top > innerHeight * 0.7) {
      // la tarjeta lleva al detalle
      ir(panel);
    }
  });

  tarjetas.forEach((b, k) =>
    b.addEventListener("keydown", (e) => {
      const total = abierto ? tarjetas.length : VISIBLES;
      const mapa = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: total - 1 };
      if (!(e.key in mapa)) return;
      e.preventDefault();
      elegir((mapa[e.key] + total) % total, true);
    }),
  );
  elegir(DESTACADO);
})();
