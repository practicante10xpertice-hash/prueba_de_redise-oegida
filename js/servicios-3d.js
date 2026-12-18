// Égida Jurídica · Servicios en 3 actos (inspirado en el prompt "Woofle", adaptado: expedientes 3D con CSS).
// 1) Carrusel en arco con color por servicio · 2) Sección fija donde el expediente gira en cada paso + tormenta
// 3) El expediente aterriza en su tarjeta. Un solo expediente "viajero" recorre las tres secciones.
(() => {
  const datosEl = document.getElementById("sv-datos");
  const hero = document.querySelector("[data-sv]");
  if (!datosEl || !hero) return;

  const S = JSON.parse(datosEl.textContent);
  const N = S.length;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const entraSale = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const deslizar = (t) => 1 - Math.pow(1 - t, 3.2); // arranque rápido y frenado largo (mitad del camino en ~20 %)
  const seno = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  const mod = (j) => ((j % N) + N) % N;
  const n2 = (i) => String(i + 1).padStart(2, "0");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const W = 300;
  const H = 430;
  const HS = 0.84;

  // precarga y decodifica las 6 fotos: así un expediente que cambia de servicio no se ve oscuro ni un instante
  S.forEach((s) => {
    const im = new Image();
    im.src = s.foto;
    im.decode?.().catch(() => {});
  });

  // ── expediente (frente con foto, reverso con lo que incluye) ──
  const expHTML = (i) => {
    const s = S[i];
    return `<div class="exp__cara exp__cara--frente"><img src="${s.foto}" alt="" decoding="sync" /><span class="exp__pestana">Égida · Expediente ${n2(i)}</span><span class="exp__area">${esc(s.para)}</span><b class="exp__nombre">${esc(s.nombre)}</b></div><div class="exp__cara exp__cara--reverso"><b class="exp__rev-tit">Qué incluye</b><span class="exp__rev-sub">Expediente ${n2(i)} · ${esc(s.nombre)}</span><ul class="exp__rev-lista">${s.incluye.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><div class="exp__rev-pie"><span>Égida Jurídica<br />Agenda tu consulta</span><span class="exp__sello">É</span></div></div>`;
  };
  const crearExp = (i) => {
    const el = document.createElement("div");
    el.className = "exp";
    el.style.setProperty("--c", S[i].color);
    el.innerHTML = expHTML(i);
    el.dataset.i = i;
    return el;
  };
  const sombra = () => {
    const d = document.createElement("div");
    d.className = "sv-sombra";
    return d;
  };

  // aplica un estado {x, y, h, rz, ry, rx, z, op, sh} (x, y = centro en px dentro de su capa)
  const aplicar = (el, sb, st) => {
    const visible = st.op > 0.01;
    el.style.visibility = visible ? "visible" : "hidden";
    sb.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;
    const k = st.h / H;
    el.style.opacity = Math.min(1, st.op).toFixed(3);
    el.style.transform = `translate3d(${(st.x - W / 2).toFixed(1)}px, ${(st.y - H / 2).toFixed(1)}px, ${(st.z || 0).toFixed(1)}px) rotateZ(${st.rz.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg) rotateX(${(st.rx || 0).toFixed(2)}deg) scale(${k.toFixed(4)})`;
    const ancho = Math.max(0.3, Math.abs(Math.cos((st.ry * Math.PI) / 180)));
    sb.style.opacity = (0.5 * st.op * (st.sh ?? 1)).toFixed(3);
    sb.style.transform = `translate3d(${(st.x - 150).toFixed(1)}px, ${(st.y + st.h * 0.46).toFixed(1)}px, ${((st.z || 0) - 2).toFixed(1)}px) scale(${(k * ancho * 1.05).toFixed(3)}, ${k.toFixed(3)})`;
  };

  // ── 1. Carrusel en arco ──
  const arco = $("[data-sv-arco]");
  const titulo = $("[data-sv-titulo]");
  const contador = $("[data-sv-num]");
  const revela = $("[data-sv-revela]");
  const btnSig = $("[data-sv-sig]");
  const btnAuto = $("[data-sv-auto]");
  const SLOTS = [
    [0, 0, 430, 0, 0],
    [245, 24, 330, 4, 16],
    [452, 44, 312, 8, 26],
    [660, 80, 296, 12, 34],
    [860, 118, 280, 15, 40],
  ];
  // dos expedientes fijos por servicio (en la ventana visible un servicio puede aparecer dos veces, a ±6 lugares).
  // Nunca se rehace su contenido: solo se mueven, así sus fotos ya están pintadas y no parpadean.
  const pool = [];
  for (let copia = 0; copia < 2; copia++)
    for (let i = 0; i < N; i++) {
      const sb = sombra();
      const ex = crearExp(i);
      arco.append(sb, ex);
      pool.push({ ex, sb, i, copia, j: null });
    }
  const nodoPara = (j) => pool[(((Math.floor(j / N) % 2) + 2) % 2) * N + mod(j)];

  let pos = reducido ? 0 : -2.6; // índice (fraccional) que está al centro
  let target = 0;
  let tween = null; // {de, a, t0, dur, curva}
  let ultimaInteraccion = performance.now();
  let auto = !reducido;
  btnAuto.setAttribute("aria-pressed", String(auto));

  const geoHero = () => {
    const vw = window.innerWidth;
    const hh = hero.offsetHeight;
    const movil = vw < 820;
    const u = movil ? Math.min(vw / 560, hh / 980) : Math.min(vw / 1440, hh / 900);
    return { vw, hh, movil, u, spread: movil ? 1.02 : 1, cx: vw / 2, cy: movil ? hh * 0.4 : hh / 2 - 78 * u };
  };
  const estadoArco = (k, j, g, ahora) => {
    const a = Math.min(4, Math.abs(k));
    const i = Math.floor(a);
    const f = a - i;
    const s0 = SLOTS[i];
    const s1 = SLOTS[Math.min(4, i + 1)];
    const v = (n) => lerp(s0[n], s1[n], f);
    const sg = k < 0 ? -1 : 1;
    const st = {
      x: g.cx + sg * v(0) * g.u * g.spread,
      y: g.cy + v(1) * g.u,
      h: v(2) * g.u * HS,
      rz: sg * v(3),
      ry: sg * v(4),
      rx: 0,
      z: -Math.abs(k) * 34 * g.u,
      op: Math.abs(k) <= 3.3 ? 1 : Math.abs(k) >= 3.9 ? 0 : 1 - (Math.abs(k) - 3.3) / 0.6,
      sh: 1,
    };
    if (!reducido) {
      const b = Math.sin((ahora / 4600) * Math.PI * 2 + 1.37 * j);
      st.y -= (0.5 * b + 0.5) * 9 * g.u;
      st.rz += 0.4 * b;
    }
    return st;
  };

  // el título se achica si el nombre es largo: nunca pasa del 56 % del ancho (no choca con el contador)
  const ajustarTitulo = () => {
    titulo.style.fontSize = "";
    if (innerWidth < 820) return;
    // ancho máximo = lo que queda libre entre el centro y el contador (a ambos lados, porque el título va centrado)
    const izqContador = contador.getBoundingClientRect().left;
    const maximo = Math.min(innerWidth * 0.62, 2 * (izqContador - 24 - innerWidth / 2));
    const ancho = titulo.scrollWidth;
    if (ancho > maximo) titulo.style.fontSize = `${(parseFloat(getComputedStyle(titulo).fontSize) * maximo) / ancho}px`;
  };
  addEventListener("resize", ajustarTitulo);
  document.fonts?.ready.then(ajustarTitulo);

  // título: letras que suben y se desvanecen
  const armarTitulo = (nombre, desde) => {
    titulo.innerHTML = nombre
      .split(" ")
      .map((p) => `<span class="pal">${[...p].map((l) => `<span class="le">${esc(l)}</span>`).join("")}</span>`)
      .join(" ");
    ajustarTitulo();
    if (reducido || desde === null) return;
    $$(".le", titulo).forEach((l, i) =>
      l.animate([{ transform: `translateY(${desde}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 620, delay: 120 + 22 * i, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" }),
    );
  };
  const cambiarTitulo = (nombre, dir) => {
    if (reducido) return armarTitulo(nombre, null);
    const viejas = $$(".le", titulo);
    viejas.forEach((l, i) =>
      l.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-110 * dir}%)`, opacity: 0 }], { duration: 300, delay: 11 * i, easing: "cubic-bezier(.45,0,.75,.3)", fill: "both" }),
    );
    setTimeout(() => armarTitulo(nombre, 110 * dir), 260);
  };
  const cruzar = (el, cambio) => {
    if (reducido) return cambio();
    el.animate([{ translate: "0 0", opacity: 1 }, { translate: "0 -10px", opacity: 0 }], { duration: 220, easing: "cubic-bezier(.5,0,.75,0)", fill: "both" });
    setTimeout(() => {
      cambio();
      el.animate([{ translate: "0 14px", opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
    }, 280);
  };

  // revelado de color: un círculo difuminado que crece desde detrás del expediente central
  let revelado = null; // {color, t0}
  const terminarRevelado = () => {
    if (!revelado) return;
    document.documentElement.style.setProperty("--flav", revelado.color);
    revela.style.removeProperty("--rv");
    revela.style.webkitMaskImage = revela.style.maskImage = "";
    revela.style.background = "";
    revelado = null;
  };
  const iniciarRevelado = (color) => {
    terminarRevelado();
    if (reducido) return document.documentElement.style.setProperty("--flav", color);
    revela.style.background = color;
    revelado = { color, t0: performance.now() };
  };
  const pintarRevelado = (ahora, g) => {
    if (!revelado) return;
    const t = limitar((ahora - revelado.t0) / 420);
    const R = 1.45 * Math.hypot(Math.max(g.cx, g.vw - g.cx), Math.max(g.cy, g.hh - g.cy));
    const r = R * deslizar(t);
    const fe = Math.max(60, 0.35 * r);
    const m = `radial-gradient(circle at ${g.cx}px ${g.cy}px, #000 ${Math.max(0, r - fe)}px, transparent ${r}px)`;
    revela.style.webkitMaskImage = m;
    revela.style.maskImage = m;
    if (t >= 1) terminarRevelado();
  };

  let seleccion = 0; // servicio elegido (target mod N)
  const alCambiarServicio = (nuevo, dir) => {
    if (nuevo === seleccion) return;
    seleccion = nuevo;
    iniciarRevelado(S[nuevo].color);
    cambiarTitulo(S[nuevo].nombre, dir);
    cruzar(contador, () => (contador.textContent = n2(nuevo)));
    marcarCarta();
    if (pasoActual === 3) ponerPaso(3, true);
  };

  const irA = (t, dur) => {
    t = Math.round(t);
    const dir = t >= target ? 1 : -1;
    target = t;
    if (reducido) {
      pos = t;
      tween = null;
    } else {
      const d = Math.abs(t - pos);
      tween = { de: pos, a: t, t0: performance.now(), dur: dur ?? 650 + 160 * Math.max(0, d - 1) };
    }
    const nuevo = mod(t);
    if (nuevo !== seleccion) setTimeout(() => alCambiarServicio(nuevo, dir), reducido ? 0 : 80);
  };

  // arrastre y toque
  let arrastre = null; // {x0, pos0, activo, v, ultX, ultT}
  const pxPorSlot = () => {
    const g = geoHero();
    return 245 * g.u * g.spread;
  };
  arco.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    arrastre = { x0: e.clientX, pos0: pos, activo: false, v: 0, ultX: e.clientX, ultT: performance.now(), id: e.pointerId };
    ultimaInteraccion = performance.now();
  });
  arco.addEventListener("pointermove", (e) => {
    if (!arrastre) return;
    const dx = e.clientX - arrastre.x0;
    if (!arrastre.activo && Math.abs(dx) > 6) {
      arrastre.activo = true;
      tween = null;
      arco.setPointerCapture(arrastre.id);
      document.body.classList.add("sv-arrastrando");
    }
    if (!arrastre.activo) return;
    pos = arrastre.pos0 - dx / pxPorSlot();
    const ahora = performance.now();
    const muestra = -(e.clientX - arrastre.ultX) / pxPorSlot() / Math.max(1, ahora - arrastre.ultT);
    arrastre.v = lerp(arrastre.v, muestra, 0.4);
    arrastre.ultX = e.clientX;
    arrastre.ultT = ahora;
    ultimaInteraccion = ahora;
  });
  const soltar = (e, cancelado) => {
    if (!arrastre) return;
    const a = arrastre;
    arrastre = null;
    document.body.classList.remove("sv-arrastrando");
    if (a.activo) {
      if (cancelado && Math.abs(pos - Math.round(pos)) < 0.02) return;
      const destino = Math.round(pos + limitar(a.v * 220, -2, 2));
      irA(destino, Math.max(380, 650 * Math.min(1, Math.abs(destino - pos) + 0.35)));
    } else if (!cancelado) {
      // toque: ir al expediente tocado
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".sv-hero__arco .exp");
      const slot = pool.find((p) => p.ex === el);
      if (slot && slot.j !== null) irA(slot.j); // slot.j: el índice que ese expediente ocupa ahora en el arco
    }
    ultimaInteraccion = performance.now();
  };
  arco.addEventListener("pointerup", (e) => soltar(e, false));
  arco.addEventListener("pointercancel", (e) => soltar(e, true));

  btnSig.addEventListener("click", () => {
    ultimaInteraccion = performance.now();
    irA(target + 1);
  });
  btnAuto.addEventListener("click", () => {
    auto = !auto;
    btnAuto.setAttribute("aria-pressed", String(auto));
    ultimaInteraccion = performance.now();
  });
  const fraccionVisible = (el) => {
    const r = el.getBoundingClientRect();
    return limitar((Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / Math.min(r.height, innerHeight));
  };
  addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select")) return;
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && fraccionVisible(hero) >= 0.5) {
      e.preventDefault();
      ultimaInteraccion = performance.now();
      irA(target + (e.key === "ArrowRight" ? 1 : -1));
    }
  });

  // ── el viajero: un solo expediente que va del arco a la sección fija y a su tarjeta ──
  const capaViajero = $("[data-sv-viajero]");
  const viajeroSombra = sombra();
  const viajeros = S.map((_, i) => crearExp(i)); // uno por servicio, ya pintados: solo se muestra el elegido
  capaViajero.append(viajeroSombra, ...viajeros);

  // ── 2. Sección fija ──
  const dentro = $("[data-sv-dentro]");
  const caja = $("[data-sv-caja]");
  const marcos = $$(".sv-marco", dentro);
  const frente = $("[data-sv-frente]");
  const pasoNum = $("[data-sv-paso-num]");
  const pasoTit = $("[data-sv-paso-titulo]");
  const pasoNota = $("[data-sv-paso-nota]");
  const oscuro = $("[data-sv-oscuro]");
  const botonesPaso = $$("[data-sv-paso]");
  const PASOS = [
    { t: "Te<br />escuchamos", n: "Cuéntanos tu caso.<br />Sin tecnicismos.", ry: 0 },
    { t: "Revisamos<br />cada detalle", n: "Esto incluye<br />tu servicio.", ry: 180 },
    { t: "Definimos la<br />estrategia", n: "Un plan claro,<br />con plazos claros.", ry: 360 },
    { t: null, n: "Agenda tu consulta.<br />Estamos para ayudarte.", ry: 720 },
  ];
  let pasoActual = 0;
  let giro = { de: 0, a: 0, t0: 0, dur: 1 };
  let angulo = 0;
  const textoPaso = (k) =>
    PASOS[k].t ??
    S[seleccion].nombre
      .split(" ")
      .map((p) => (p.length > 9 ? `<span class="largo">${esc(p)}</span>` : esc(p)))
      .join("<br />");
  const ponerPaso = (k, soloTexto) => {
    const cambiarTextos = () => {
      cruzar(pasoTit, () => (pasoTit.innerHTML = textoPaso(k)));
      cruzar(pasoNota, () => (pasoNota.innerHTML = PASOS[k].n));
      cruzar(pasoNum, () => (pasoNum.textContent = n2(k)));
    };
    if (soloTexto) return cruzar(pasoTit, () => (pasoTit.innerHTML = textoPaso(k)));
    pasoActual = k;
    botonesPaso.forEach((b, i) => b.classList.toggle("activo", i === k));
    const destino = PASOS[k].ry;
    if (reducido) {
      angulo = destino;
      giro = { de: destino, a: destino, t0: 0, dur: 1 };
      return cambiarTextos();
    }
    const medias = limitar(Math.abs(destino - angulo) / 180, 0.4, 2);
    giro = { de: angulo, a: destino, t0: performance.now(), dur: 720 * medias };
    setTimeout(cambiarTextos, 0.38 * Math.min(giro.dur, 720));
  };
  botonesPaso.forEach((b, k) =>
    b.addEventListener("click", () => {
      const top = dentro.getBoundingClientRect().top + scrollY;
      const recorrido = dentro.offsetHeight - innerHeight;
      scrollTo({ top: top + (k * 0.19 + 0.095) * recorrido, behavior: reducido ? "auto" : "smooth" });
    }),
  );

  // tormenta: piezas que salen volando una sola vez (documentos, sellos, balanzas, escudos, mazos)
  const ICONOS = [
    '<path d="M7 3h7l5 5v13H7V3Z"/><path d="M14 3v5h5M10 12h6M10 15h6M10 18h4"/>',
    '<circle cx="12" cy="12" r="8"/><path d="M9.5 9h5M9.5 12h4M9.5 15h5M10 9v6"/>',
    '<path d="M12 4v16M7 20h10M5 8h14"/><path d="m5 8-3 6h6L5 8ZM19 8l-3 6h6l-3-6Z"/>',
    '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    '<path d="m14 4 6 6-3 3-6-6 3-3ZM11 7l-7 7 3 3 7-7M3 21h10"/>',
  ];
  const capaTormenta = $("[data-sv-tormenta]");
  let semilla = 7;
  const azar = () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
  const piezas = Array.from({ length: 20 }, (_, i) => {
    const el = document.createElement("div");
    el.className = "sv-pieza";
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONOS[i % ICONOS.length]}</svg>`;
    capaTormenta.append(el);
    return { el, a: azar() * Math.PI * 2, ph: i / 20 + azar() * 0.03, giro: (azar() < 0.5 ? -1 : 1) * 360, tam: 0.7 + azar() * 0.7 };
  });

  // ── 3. Tarjetas ──
  const tienda = $("#elige");
  const cartas = $$("[data-sv-carta]");
  const inclinacion = cartas.map(() => ({ x: 0, y: 0 }));
  const marcarCarta = () => cartas.forEach((c, i) => c.classList.toggle("live", i === seleccion));
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      tienda.classList.add("visible");
      o.disconnect();
    },
    { threshold: 0.18 },
  ).observe(tienda);
  if (matchMedia("(pointer: fine)").matches && !reducido) {
    cartas.forEach((c, i) => {
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        inclinacion[i] = { x, y };
        c.style.transform = `translateY(-8px) rotateX(${(-y * 12).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg)`;
        c.style.boxShadow = "0 24px 40px -18px rgba(40,30,20,.35)";
      });
      c.addEventListener("pointerleave", () => {
        inclinacion[i] = { x: 0, y: 0 };
        c.style.transform = "";
        c.style.boxShadow = "";
      });
    });
  }

  // ── bucle de cada cuadro ──
  const centroRect = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height });
  const mezclar = (A, B, t) => {
    const o = {};
    for (const k of ["x", "y", "h", "rz", "ry", "rx", "z", "op", "sh"]) o[k] = lerp(A[k] ?? 0, B[k] ?? 0, t);
    return o;
  };
  const cuadro = (ahora) => {
    const vw = innerWidth;
    const vh = innerHeight;
    const g = geoHero();
    const rHero = hero.getBoundingClientRect();

    // tween del arco
    if (tween) {
      const t = limitar((ahora - tween.t0) / tween.dur);
      pos = lerp(tween.de, tween.a, deslizar(t));
      if (t >= 1) {
        pos = tween.a;
        tween = null;
      }
    }
    // automático: avanza si no hubo interacción en 3,2 s y el carrusel se ve
    if (auto && !arrastre && !tween && ahora - ultimaInteraccion > 3200 && document.visibilityState === "visible" && fraccionVisible(hero) >= 0.6) {
      ultimaInteraccion = ahora;
      irA(target + 1);
    }
    pintarRevelado(ahora, g);

    // escala de los marcos de la sección fija
    const movil = vw < 820;
    const kMarco = movil ? Math.min(vw / 390, vh / 780) : Math.min(vw / 1440, vh / 900);
    marcos.forEach((m) => m.style.setProperty("--k", kMarco.toFixed(4)));

    // sección fija: paso actual y tormenta
    const rD = dentro.getBoundingClientRect();
    const p = limitar(-rD.top / (rD.height - vh));
    const paso = Math.floor(Math.min(p, 0.759) / 0.19);
    if (paso !== pasoActual) ponerPaso(paso);
    const q = reducido ? 0 : limitar((p - 0.76) / 0.24);
    if (giro.dur) {
      const t = limitar((ahora - giro.t0) / giro.dur);
      angulo = lerp(giro.de, giro.a, seno(t));
    }
    frente.style.opacity = (1 - limitar(4 * q)).toFixed(3);
    pasoNum.style.opacity = (1 - limitar(4 * q)).toFixed(3);
    oscuro.style.opacity = (limitar(3.5 * q) * 0.42).toFixed(3);
    capaTormenta.classList.toggle("activa", q > 0 && q < 1);
    if (q > 0 && q < 1) {
      const R = 0.55 * Math.hypot(vw, vh);
      const base = 0.085 * Math.min(vw, vh);
      piezas.forEach((pz) => {
        const s = limitar((q - 0.45 * pz.ph) / 0.55);
        if (s <= 0 || s >= 1) return (pz.el.style.opacity = "0");
        const radio = (0.06 + Math.pow(s, 1.5) * 0.95) * R;
        const x = vw / 2 + Math.cos(pz.a) * radio;
        const y = vh / 2 + Math.sin(pz.a) * radio * 0.8;
        const esc2 = ((0.2 + 1.7 * s) * pz.tam * base) / 64;
        pz.el.style.transform = `translate(${(x - 32).toFixed(1)}px, ${(y - 32).toFixed(1)}px) rotate(${(pz.giro * s).toFixed(1)}deg) scale(${esc2.toFixed(3)})`;
        pz.el.style.opacity = (Math.sin(Math.PI * s) * limitar(5 * q) * limitar(6 * (1 - q))).toFixed(3);
      });
    }

    // anclas del viajero
    const jT = Math.round(target);
    const A = estadoArco(jT - pos, jT, g, ahora);
    A.y += rHero.top;
    const cB = centroRect(caja.getBoundingClientRect());
    const B = { x: cB.x, y: cB.y + (reducido ? 0 : Math.sin((ahora / 2600) * Math.PI * 2) * 6), h: cB.h, rz: 14, ry: angulo + 720 * q, rx: 0, z: 0, op: 1, sh: 1 };
    const slot = cartas[seleccion].querySelector("[data-sv-slot]");
    const cC = centroRect(slot.getBoundingClientRect());
    const inc = inclinacion[seleccion];
    const C = { x: cC.x, y: cC.y, h: cC.h, rz: 0, ry: Math.round(B.ry / 360) * 360 + inc.x * 14, rx: -inc.y * 14, z: 30, op: 1, sh: 0.7 };
    const p1 = limitar(1 - rD.top / vh);
    const p3 = limitar((vh - tienda.getBoundingClientRect().top) / (0.7 * vh));
    let st = A;
    if (p1 > 0) st = mezclar(A, B, entraSale(p1));
    if (p3 > 0) st = mezclar(B, C, entraSale(p3));
    capaViajero.style.perspectiveOrigin = `50% ${lerp(rHero.top + g.hh * 0.45, vh / 2, entraSale(p1)).toFixed(1)}px`;
    viajeros.forEach((ex, i) => {
      if (i === seleccion) aplicar(ex, viajeroSombra, st);
      else ex.style.visibility = "hidden";
    });

    // el resto del arco (el elegido no se dibuja aquí: es el viajero)
    const base = Math.floor(pos);
    const fade = 1 - limitar(1.6 * p1);
    const usados = new Set();
    for (let j = base - 4; j <= base + 5; j++) {
      if (j === jT) continue;
      const pz = nodoPara(j);
      usados.add(pz);
      pz.j = j;
      const s = estadoArco(j - pos, j, g, ahora);
      s.op *= fade;
      aplicar(pz.ex, pz.sb, s);
    }
    pool.forEach((pz) => {
      if (usados.has(pz)) return;
      pz.j = null;
      aplicar(pz.ex, pz.sb, { op: 0 });
    });
    requestAnimationFrame(cuadro);
  };

  // estado inicial
  armarTitulo(S[0].nombre, null);
  marcarCarta();
  document.documentElement.style.setProperty("--flav", S[0].color);
  if (!reducido) {
    // entrada: los expedientes llegan desde la derecha y se acomodan en el arco
    tween = { de: -2.6, a: 0, t0: performance.now() + 150, dur: 1700 };
    armarTitulo(S[0].nombre, 110);
  }
  requestAnimationFrame(cuadro);
})();
