/* Planes mensuales: selector por etapa + escalera de 6 niveles + un solo panel con el detalle del plan elegido.
   Datos: <script id="pl-datos"> en planes.html. También resalta la columna del plan en el comparativo. */
(() => {
  const raiz = document.querySelector("[data-pl]");
  const datos = document.getElementById("pl-datos");
  if (!raiz || !datos) return;
  const P = JSON.parse(datos.textContent);
  const panel = raiz.querySelector("[data-pl-panel]");
  const escalones = [...raiz.querySelectorAll(".pl__escalon")];
  const chips = [...raiz.querySelectorAll(".pl__chips button")];
  const tabla = document.querySelector(".comparativo table");
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const miles = (n) => n.toLocaleString("en-US");
  const flecha = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9" /></svg>';
  const MAX = { consultas: 30, contratos: 10, descuento: 30 };
  let actual = -1;
  let precioMostrado = P[2].valor;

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

  const elegir = (i, enfocar = false) => {
    if (i === actual) return;
    actual = i;
    raiz.style.setProperty("--sel", i);
    escalones.forEach((b, k) => {
      const si = k === i;
      b.setAttribute("aria-selected", String(si));
      b.tabIndex = si ? 0 : -1;
      b.classList.toggle("pl__escalon--bajo", k < i);
    });
    chips.forEach((c, k) => c.classList.toggle("activo", k === i));
    panel.setAttribute("aria-labelledby", `pl-t${i}`);
    if (enfocar) escalones[i].focus();
    panel.classList.remove("pl__panel--entra");
    void panel.offsetWidth;
    panel.classList.add("pl__panel--entra");
    render(i);
    if (tabla) {
      tabla.querySelectorAll("tr").forEach((tr) => [...tr.children].forEach((c, k) => c.classList.toggle("pl-col", k === i + 1)));
    }
  };

  raiz.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pl-ir]");
    if (!b) return;
    elegir(Number(b.dataset.plIr));
    if (b.closest(".pl__chips") && panel.getBoundingClientRect().top > innerHeight * 0.75) {
      raiz.querySelector(".pl__escalera").scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
    }
  });
  escalones.forEach((b, k) =>
    b.addEventListener("keydown", (e) => {
      const mapa = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: escalones.length - 1 };
      if (!(e.key in mapa)) return;
      e.preventDefault();
      elegir((mapa[e.key] + escalones.length) % escalones.length, true);
    }),
  );
  elegir(2);
})();
