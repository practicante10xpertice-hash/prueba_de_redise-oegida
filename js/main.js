// Égida Jurídica — demo de rediseño: animaciones ligadas al scroll e interacciones
(() => {
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const limitar = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

  // Entrada de la portada (título y arco que sube)
  requestAnimationFrame(() => setTimeout(() => document.body.classList.add("cargada"), 120));

  /* ── Medallas de laurel ────────────────────────────── */
  const NS = "http://www.w3.org/2000/svg";
  $$(".medalla__laurel").forEach((svg) => {
    const cx = 50;
    const cy = 50;
    const r = 40;
    const rama = (desde, hasta, signo) => {
      const pasos = 7;
      for (let i = 0; i < pasos; i++) {
        const t = desde + ((hasta - desde) * (i + 0.5)) / pasos;
        const x = cx + r * Math.cos((t * Math.PI) / 180);
        const y = cy + r * Math.sin((t * Math.PI) / 180);
        const hoja = document.createElementNS(NS, "path");
        hoja.setAttribute("d", "M0 0C3-2.6 7.5-2.6 10.5 0C7.5 2.6 3 2.6 0 0Z");
        hoja.setAttribute("transform", `translate(${x} ${y}) rotate(${t + 90 * signo - 35 * signo})`);
        svg.appendChild(hoja);
      }
    };
    rama(100, 245, 1);
    rama(80, -65, -1);
  });

  /* ── Encabezado y menú ─────────────────────────────── */
  const header = $("#header");
  const hamburguesa = $(".hamburguesa");
  const alternarMenu = (abrir) => {
    document.body.classList.toggle("menu-abierto", abrir);
    document.body.classList.toggle("sin-scroll", abrir);
    hamburguesa.setAttribute("aria-expanded", String(abrir));
    hamburguesa.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
  };
  hamburguesa.addEventListener("click", () => alternarMenu(!document.body.classList.contains("menu-abierto")));
  $$(".menu-movil a").forEach((a) => a.addEventListener("click", () => alternarMenu(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && alternarMenu(false));

  // solo los enlaces a secciones de esta misma página (#...) se marcan al hacer scroll;
  // los que van a otra página (soluciones.html, planes.html…) conservan su marca fija
  const enlacesNav = $$(".nav a").filter((a) => a.getAttribute("href").startsWith("#"));
  const espia = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        const alias = { fundador: "equipo", tarifas: "servicios", ubicacion: "contacto" };
        const id = alias[e.target.id] || e.target.id;
        enlacesNav.forEach((a) => a.classList.toggle("activo", a.getAttribute("href") === `#${id}`));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  $$("main section[id]").forEach((s) => espia.observe(s));

  /* ── Carrusel de piezas del manual: avanza solo, flechas, puntos y deslizar ── */
  const carrusel = $("[data-carrusel]");
  if (carrusel) {
    const pistaC = $("[data-pista]", carrusel);
    const piezas = $$(".pieza", pistaC);
    const puntos = $("[data-puntos]", carrusel);
    let actual = 0;
    let temporizador;
    piezas.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Ver pieza ${i + 1}`);
      b.addEventListener("click", () => ir(i, true));
      puntos.appendChild(b);
    });
    const marcar = () => $$("button", puntos).forEach((b, i) => b.classList.toggle("activo", i === actual));
    const ir = (i, manual) => {
      actual = (i + piezas.length) % piezas.length;
      const destino = piezas[actual].offsetLeft - pistaC.offsetLeft - (pistaC.clientWidth - piezas[actual].offsetWidth) / 2;
      pistaC.scrollTo({ left: destino, behavior: reducido ? "auto" : "smooth" });
      marcar();
      if (manual) reiniciar();
    };
    const reiniciar = () => {
      clearInterval(temporizador);
      if (!reducido) temporizador = setInterval(() => ir(actual + 1), 4200);
    };
    $$("[data-mover]", carrusel).forEach((b) => b.addEventListener("click", () => ir(actual + Number(b.dataset.mover), true)));
    // al deslizar con el dedo o el trackpad, el punto sigue a la pieza más centrada
    let espera;
    pistaC.addEventListener("scroll", () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        const centro = pistaC.scrollLeft + pistaC.clientWidth / 2;
        let mejor = 0;
        piezas.forEach((p, i) => {
          const c = p.offsetLeft - pistaC.offsetLeft + p.offsetWidth / 2;
          const m = piezas[mejor].offsetLeft - pistaC.offsetLeft + piezas[mejor].offsetWidth / 2;
          if (Math.abs(c - centro) < Math.abs(m - centro)) mejor = i;
        });
        actual = mejor;
        marcar();
      }, 120);
    }, { passive: true });
    carrusel.addEventListener("mouseenter", () => clearInterval(temporizador));
    carrusel.addEventListener("mouseleave", reiniciar);
    carrusel.addEventListener("focusin", () => clearInterval(temporizador));
    marcar();
    reiniciar();
  }

  /* ── Portada: la estatua ocupa solo el espacio libre bajo el texto ── */
  const textoHero = $(".hero__texto");
  const medirPortada = () => {
    if (!textoHero || !hero) return; // páginas sin portada (soluciones.html)
    const alto = window.innerHeight;
    // Bajo del texto (incluido el botón) + un margen; nunca menos del 30 % de pantalla para la estatua
    // La estatua sube hasta la mitad del texto: su borde superior se funde, así que el título sigue legible
    const fin = Math.min(textoHero.offsetTop + textoHero.offsetHeight - 40, alto * 0.6);
    hero.style.setProperty("--texto-fin", `${fin}px`);
    hero.style.setProperty("--estatua-w", `${Math.min(window.innerWidth * 0.94, (alto - fin) * 1.45)}px`);
  };

  /* ── Bucle de scroll: portada, texto, anillo ───────── */
  const hero = $(".hero");
  let pendiente = false;

  const actualizar = () => {
    pendiente = false;
    const y = window.scrollY;
    const alto = window.innerHeight;
    // en páginas internas (sin portada oscura) el encabezado siempre va con fondo claro, si no el menú no se lee
    header.classList.toggle("con-fondo", y > 40 || !hero);
    if (!hero) return;

    // Portada: el arco con la estatua crece hasta llenar la pantalla
    const recorrido = hero.offsetHeight - alto;
    const p = reducido ? 0 : limitar((y - hero.offsetTop) / recorrido);
    hero.style.setProperty("--p", p.toFixed(4));
  };

  const alHacerScroll = () => {
    if (!pendiente) {
      pendiente = true;
      requestAnimationFrame(actualizar);
    }
  };
  window.addEventListener("scroll", alHacerScroll, { passive: true });
  window.addEventListener("resize", () => {
    medirPortada();
    alHacerScroll();
  });
  medirPortada();
  document.fonts?.ready.then(medirPortada);
  actualizar();

  /* ── Aparición de bloques ──────────────────────────── */
  const revelador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("visible");
        revelador.unobserve(e.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  );
  $$("[data-revelar]").forEach((el) => revelador.observe(el));

  /* Un temporizador que solo corre mientras el bloque se ve en pantalla */
  const alVerse = (el, alEntrar, alSalir) =>
    new IntersectionObserver(([e]) => (e.isIntersecting ? alEntrar() : alSalir()), { threshold: 0.3 }).observe(el);

  /* ── Esencia: pestañas Misión / Visión que rotan ─────── */
  const pestanas = $("[data-pestanas]");
  if (pestanas) {
    const botones = $$("button", pestanas);
    const vistas = botones.map((b) => document.getElementById(b.getAttribute("aria-controls")));
    let i = 0;
    let t;
    const CICLO = 6000;
    pestanas.style.setProperty("--ciclo", `${CICLO}ms`);
    const mostrar = (n) => {
      i = n % botones.length;
      botones.forEach((b, k) => {
        b.setAttribute("aria-selected", String(k === i));
        // reinicia la barra de progreso
        const barra = $("i", b);
        barra.style.animation = "none";
        void barra.offsetWidth;
        barra.style.animation = "";
        vistas[k].classList.toggle("activa", k === i);
        vistas[k].hidden = k !== i;
      });
    };
    const correr = () => {
      clearInterval(t);
      if (!reducido) t = setInterval(() => mostrar(i + 1), CICLO);
    };
    botones.forEach((b, k) => b.addEventListener("click", () => { mostrar(k); correr(); }));
    const panel = $(".esencia2__panel");
    [pestanas, panel].forEach((el) => {
      el.addEventListener("mouseenter", () => { clearInterval(t); pestanas.classList.add("pausa"); });
      el.addEventListener("mouseleave", () => { pestanas.classList.remove("pausa"); mostrar(i); correr(); });
    });
    alVerse(panel, () => { mostrar(i); correr(); }, () => clearInterval(t));
  }

  /* ── Pilares: el panel activo se expande; rota solo ──── */
  const acordeon = $("[data-acordeon]");
  if (acordeon) {
    const hojas = $$(".hoja", acordeon);
    let i = 0;
    let t;
    const activar = (n) => {
      i = n % hojas.length;
      hojas.forEach((h, k) => h.classList.toggle("activa", k === i));
    };
    const correr = () => {
      clearInterval(t);
      if (!reducido) t = setInterval(() => activar(i + 1), 4200);
    };
    hojas.forEach((h, k) => {
      h.addEventListener("mouseenter", () => { clearInterval(t); activar(k); });
      h.addEventListener("focus", () => { clearInterval(t); activar(k); });
      h.addEventListener("click", () => activar(k));
    });
    acordeon.addEventListener("mouseleave", correr);
    alVerse(acordeon, correr, () => clearInterval(t));
  }

  /* ── Equipo: miembro destacado que cambia solo ───────── */
  const plantel = $("[data-plantel]");
  if (plantel) {
    const minis = $$(".mini", plantel);
    const dest = $(".destacado", plantel);
    const foto = $("[data-d-foto]", plantel);
    const barra = $("[data-d-barra]", plantel);
    let i = 0;
    let t;
    const pintar = (n, animar = true) => {
      i = (n + minis.length) % minis.length;
      const m = minis[i];
      minis.forEach((x, k) => x.classList.toggle("activa", k === i));
      const aplicar = () => {
        foto.src = m.dataset.foto;
        foto.alt = `Fotografía de ${m.dataset.nombre}`;
        $("[data-d-nombre]", plantel).textContent = m.dataset.nombre;
        $("[data-d-cargo]", plantel).textContent = m.dataset.cargo;
        $("[data-d-num]", plantel).textContent = `${String(i + 1).padStart(2, "0")} / ${String(minis.length).padStart(2, "0")}`;
        const lista = $("[data-d-areas]", plantel);
        lista.innerHTML = "";
        m.dataset.areas.split("|").forEach((a) => {
          const li = document.createElement("li");
          li.textContent = a;
          lista.appendChild(li);
        });
        dest.classList.remove("cambiando");
      };
      const numGrande = $("[data-d-numgrande]", plantel);
      const aplicarTodo = () => {
        aplicar();
        if (numGrande) numGrande.textContent = String(i + 1).padStart(2, "0");
      };
      if (animar && !reducido) {
        // la cortina cobre barre la foto y, a mitad del barrido, cambia la persona
        dest.classList.remove("barre");
        void dest.offsetWidth;
        dest.classList.add("barre", "cambiando");
        setTimeout(aplicarTodo, 420);
        setTimeout(() => dest.classList.remove("barre"), 950);
      } else aplicarTodo();
      barra.classList.remove("corre");
      void barra.offsetWidth;
      if (!reducido) barra.classList.add("corre");
    };
    const correr = () => {
      clearInterval(t);
      if (!reducido) t = setInterval(() => pintar(i + 1), 4500);
    };
    minis.forEach((m, k) => m.addEventListener("click", () => { pintar(k); correr(); }));
    plantel.addEventListener("mouseenter", () => { clearInterval(t); plantel.classList.add("pausa"); });
    plantel.addEventListener("mouseleave", () => { plantel.classList.remove("pausa"); pintar(i, false); correr(); });
    pintar(0, false);
    alVerse(plantel, () => { pintar(i, false); correr(); }, () => clearInterval(t));
  }

  /* ── Equipo: miniaturas escalonadas y con inclinación 3D al pasar el mouse ── */
  $$(".mini").forEach((m, k) => {
    m.style.setProperty("--i", k);
    if (reducido) return;
    m.addEventListener("pointermove", (e) => {
      const r = m.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      m.classList.add("inclinada");
      m.style.setProperty("--ry", `${(x - 0.5) * 14}deg`);
      m.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
      m.style.setProperty("--gx", `${x * 100}%`);
      m.style.setProperty("--gy", `${y * 100}%`);
    });
    m.addEventListener("pointerleave", () => m.classList.remove("inclinada"));
  });

  /* ── Concepto: mazo de piezas del manual que se baraja solo ── */
  const mazo = $("[data-mazo]");
  if (mazo) {
    const cartas = $$(".mazo__carta", mazo);
    const puntosM = $("[data-mazo-puntos]", mazo);
    let orden = cartas.map((_, k) => k); // orden[0] = la de arriba
    let t;
    let ocupado = false;
    const pintarM = () => {
      orden.forEach((c, n) => {
        cartas[c].style.setProperty("--n", n);
        cartas[c].classList.toggle("arriba", n === 0);
        cartas[c].setAttribute("aria-hidden", String(n !== 0));
      });
      $$("button", puntosM).forEach((b, k) => b.classList.toggle("activo", k === orden[0]));
    };
    cartas.forEach((_, k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", `Ver pieza ${k + 1}`);
      b.addEventListener("click", () => irA(k));
      puntosM.appendChild(b);
    });
    const avanzar = (dir = 1) => {
      if (ocupado) return;
      if (dir < 0 || reducido) {
        orden = dir < 0 ? [orden[orden.length - 1], ...orden.slice(0, -1)] : [...orden.slice(1), orden[0]];
        pintarM();
        return;
      }
      ocupado = true;
      const arriba = cartas[orden[0]];
      arriba.classList.add("sale");
      setTimeout(() => {
        orden = [...orden.slice(1), orden[0]];
        arriba.classList.remove("sale");
        pintarM();
        ocupado = false;
      }, 650);
    };
    const irA = (k) => {
      while (orden[0] !== k) orden = [...orden.slice(1), orden[0]];
      pintarM();
      correrM();
    };
    const correrM = () => {
      clearInterval(t);
      if (!reducido) t = setInterval(() => avanzar(1), 4000);
    };
    cartas.forEach((c) => c.addEventListener("click", () => { avanzar(1); correrM(); }));
    $$("[data-mazo-mover]", mazo).forEach((b) =>
      b.addEventListener("click", () => { avanzar(Number(b.dataset.mazoMover)); correrM(); }),
    );
    mazo.addEventListener("mouseenter", () => clearInterval(t));
    mazo.addEventListener("mouseleave", correrM);
    pintarM();
    alVerse(mazo, correrM, () => clearInterval(t));
  }

  /* ── Fundador: entra en escena una sola vez al aparecer en pantalla ── */
  const escena = $("[data-escena]");
  if (escena) {
    const entrar = () => {
      escena.classList.add("en-escena");
      setTimeout(() => escena.classList.add("listo"), 3000);
    };
    if (reducido) entrar();
    else {
      const obs = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          entrar();
          obs.disconnect();
        },
        { threshold: 0.28 },
      );
      obs.observe(escena);
    }
  }

  /* ── Fundador: el marco y la marca de fondo se mueven con el scroll ── */
  const fundador = $(".fundador3") || $(".fundador2");
  if (fundador && !reducido) {
    const mover = () => {
      const r = fundador.getBoundingClientRect();
      const avance = limitar((window.innerHeight - r.top) / (window.innerHeight + r.height));
      fundador.style.setProperty("--avance", (avance * 2 - 1).toFixed(3));
    };
    window.addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /* ── Fundador 4: la frase entra palabra por palabra y el +20 cuenta ── */
  const escena4 = $("[data-escena4]");
  if (escena4) {
    const frase = $("[data-palabras4]", escena4);
    const clavesF = new Set(["causa", "propia."]);
    const palabrasF = frase.textContent.trim().split(/\s+/);
    frase.textContent = "";
    palabrasF.forEach((p, k) => {
      const s = document.createElement("span");
      s.className = `p4${clavesF.has(p.toLowerCase()) ? " clave" : ""}`;
      s.style.setProperty("--w", k);
      s.textContent = p;
      frase.append(s, k < palabrasF.length - 1 ? " " : "");
    });
    const contar = () =>
      $$("[data-contar]", escena4).forEach((el) => {
        const fin = Number(el.dataset.contar);
        if (reducido) return (el.textContent = `+${fin}`);
        const t0 = performance.now() + 1300;
        const paso = (t) => {
          const p = limitar((t - t0) / 1400);
          el.textContent = `+${Math.round(fin * (1 - Math.pow(1 - p, 3)))}`;
          if (p < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      });
    const entrar4 = () => {
      escena4.classList.add("en-escena");
      contar();
    };
    if (reducido) entrar4();
    else {
      const obs4 = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          entrar4();
          obs4.disconnect();
        },
        { threshold: 0.3 },
      );
      obs4.observe(escena4);
    }
  }

  /* ── Equipo 4: cinta de retratos que avanza sola ────── */
  const pistaCinta = $("[data-cinta-pista]");
  if (pistaCinta) {
    // [foto (sin foto: null), nombre, cargo, áreas]. Datos del cliente (16 y 17/11/2026).
    // Equipo de Égida Jurídica
    const EQUIPO = [
      ["mili-inga", "Mili Inga Espinoza", "Directora Ejecutiva Legal", ["Dirección ejecutiva legal"]],
      ["yessica-carrasco", "Yessica Carrasco Muñoz", "Asistente legal", ["Derecho laboral", "Litigación judicial"]],
      ["rafael-mallqui", "Rafael Mallqui López", "Asistente legal", ["Derecho laboral", "Derecho empresarial"]],
      ["stefanny-pretell", "Stefanny Pretell Castro", "Asistente legal", ["Derecho empresarial"]],
      ["clara-aguirre", "Clara Aguirre Gonzalo", "Paralegal", ["Apoyo paralegal"]],
    ];
    // Abogados asociados
    const ASOCIADOS = [
      ["carlos-canchumanya", "Carlos Canchumanya Camargo", "Abogado asociado", ["Derecho bancario y financiero", "Derecho patrimonial"]],
      ["alfredo-freyre", "Alfredo Freyre Lira", "Abogado asociado", ["Derecho laboral", "Derecho corporativo"]],
      ["massiel-picho", "Massiel Picho Santivañez", "Abogada asociada", ["Derecho laboral", "Procedimiento disciplinario laboral público y privado"]],
      ["nataly-lazaro", "Nataly Lázaro Blas", "Abogada asociada", ["Derecho laboral", "Derecho administrativo económico"]],
      ["ivan-mora", "Iván Mora", "Abogado asociado", ["Derecho laboral empresarial", "Prevención de riesgos laborales"]],
      ["jennyfer-chuman", "Jennyfer Chumán Aguirre", "Abogada asociada", ["Derecho de familia", "Derecho civil"]],
    ];
    const iniciales = (n) =>
      n
        .split(/\s+/)
        .filter((p) => !/^(dra?|lic|abg)\.?$/i.test(p)) // sin títulos (Dra., Dr.)
        .slice(0, 2)
        .map((p) => p[0])
        .join("")
        .toUpperCase();
    const tarjeta = ([foto, nombre, cargo, areas], k, copia) => {
      const a = document.createElement("a");
      a.className = "perfil";
      a.href = "contacto.html";
      if (copia) {
        a.setAttribute("aria-hidden", "true");
        a.tabIndex = -1;
      }
      if (!foto) a.classList.add("perfil--sinfoto");
      const media = foto
        ? `<img src="img/equipo/${foto}.jpg" alt="" decoding="async" />` // sin lazy: en la cinta que se mueve no llegan a cargar
        : `<span class="perfil__monograma" aria-hidden="true">${iniciales(nombre)}</span>`;
      a.innerHTML = `${media}<span class="perfil__num">${String(k + 1).padStart(2, "0")}</span><div class="perfil__info"><h3></h3><p></p><ul class="perfil__areas"></ul><span class="perfil__accion">Agenda una consulta <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9" /></svg></span></div>`;
      if (foto) $("img", a).alt = copia ? "" : `Fotografía de ${nombre}`;
      else if (!copia) a.setAttribute("aria-label", `${nombre}, ${cargo}`);
      $("h3", a).textContent = nombre;
      $(".perfil__info > p", a).textContent = cargo;
      areas.forEach((x) => {
        const li = document.createElement("li");
        li.textContent = x;
        $(".perfil__areas", a).appendChild(li);
      });
      return a;
    };
    // cuatro copias seguidas (con 5 personas una sola vuelta no llena pantallas anchas) para que la cinta no salte
    [false, true, true, true].forEach((copia) => EQUIPO.forEach((m, k) => pistaCinta.appendChild(tarjeta(m, k, copia))));
    pistaCinta.style.setProperty("--duracion", `${EQUIPO.length * 2 * 6}s`);
    pistaCinta.style.setProperty("--avance", "-50%");
    // asociados: paneles que se expanden (uno abierto a la vez, rotan solos)
    const grillaAsoc = $("[data-asociados]");
    if (grillaAsoc) {
      ASOCIADOS.forEach(([foto, nombre, cargo, areas], k) => {
        const el = document.createElement("article");
        el.className = `asoc${k === 0 ? " activa" : ""}`;
        el.tabIndex = 0;
        el.style.setProperty("--i", k);
        el.innerHTML = `<img src="img/equipo/${foto}.jpg" alt="" decoding="async" /><span class="asoc__brillo" aria-hidden="true"></span><span class="asoc__num">${String(k + 1).padStart(2, "0")}</span><span class="asoc__vertical"></span><div class="asoc__info"><span class="asoc__sello"></span><h4></h4><ul class="asoc__areas"></ul><a class="asoc__accion" href="contacto.html">Agenda una consulta <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9" /></svg></a></div>`;
        $("img", el).alt = `Fotografía de ${nombre}`;
        $(".asoc__vertical", el).textContent = nombre.split(" ").slice(0, 2).join(" ");
        $(".asoc__sello", el).textContent = cargo;
        $("h4", el).textContent = nombre;
        areas.forEach((x) => {
          const li = document.createElement("li");
          li.textContent = x;
          $(".asoc__areas", el).appendChild(li);
        });
        grillaAsoc.appendChild(el);
      });
      const paneles = $$(".asoc", grillaAsoc);
      let ia = 0;
      let ta;
      const abrir = (n) => {
        ia = n % paneles.length;
        paneles.forEach((p, k) => p.classList.toggle("activa", k === ia));
      };
      const rotar = () => {
        clearInterval(ta);
        if (!reducido) ta = setInterval(() => abrir(ia + 1), 3800);
      };
      paneles.forEach((p, k) => {
        p.addEventListener("mouseenter", () => { clearInterval(ta); abrir(k); });
        p.addEventListener("focus", () => { clearInterval(ta); abrir(k); });
        p.addEventListener("click", () => abrir(k));
      });
      grillaAsoc.addEventListener("mouseleave", rotar);
      alVerse(grillaAsoc, rotar, () => clearInterval(ta));
    }
    // parte visible de cada tarjeta cerrada: nombre (1 o 2 líneas) + cargo
    const medirPerfiles = () =>
      $$(".perfil").forEach((p) => {
        const h3 = $("h3", p);
        const cargo = $(".perfil__info > p", p);
        p.style.setProperty("--v", `${h3.offsetHeight + cargo.offsetHeight + 30}px`);
      });
    medirPerfiles();
    document.fonts?.ready.then(medirPerfiles);
    window.addEventListener("resize", medirPerfiles);
    const total = $("[data-equipo-total]");
    if (total) total.textContent = EQUIPO.length;
    const totalAsoc = $("[data-asociados-total]");
    if (totalAsoc) totalAsoc.textContent = ASOCIADOS.length;
  }

  /* ── Soluciones: pestañas (principales y sub-pestañas de líneas) ── */
  const gruposTabs = $$("[data-tabs]").map((lista) => {
    const botones = $$('[role="tab"]', lista);
    const paneles = botones.map((b) => document.getElementById(b.getAttribute("aria-controls")));
    const vertical = lista.getAttribute("aria-orientation") === "vertical";
    const activar = (n, enfocar = false) => {
      botones.forEach((b, k) => {
        const si = k === n;
        b.setAttribute("aria-selected", String(si));
        b.tabIndex = si ? 0 : -1;
        paneles[k].hidden = !si;
      });
      if (enfocar) botones[n].focus();
      // en móvil, la pestaña elegida se desliza a la vista dentro de la barra
      if (lista.scrollWidth > lista.clientWidth + 2) {
        const rb = botones[n].getBoundingClientRect();
        const rl = lista.getBoundingClientRect();
        lista.scrollBy({ left: rb.left - rl.left - (rl.width - rb.width) / 2, behavior: reducido ? "auto" : "smooth" });
      }
    };
    botones.forEach((b, k) => {
      b.addEventListener("click", () => {
        activar(k);
        if (lista.hasAttribute("data-tabs-hash")) {
          history.replaceState(null, "", `#${paneles[k].id}`);
          // si la barra ya va pegada arriba (se bajó dentro de un panel largo), vuelve al inicio del nuevo panel
          if (lista.getBoundingClientRect().top < 120) {
            const destino = window.scrollY + paneles[k].getBoundingClientRect().top - lista.offsetHeight - 120;
            window.scrollTo({ top: destino, behavior: reducido ? "auto" : "smooth" });
          }
        }
      });
      b.addEventListener("keydown", (e) => {
        const sig = vertical ? "ArrowDown" : "ArrowRight";
        const ant = vertical ? "ArrowUp" : "ArrowLeft";
        let n = null;
        if (e.key === sig) n = (k + 1) % botones.length;
        else if (e.key === ant) n = (k - 1 + botones.length) % botones.length;
        else if (e.key === "Home") n = 0;
        else if (e.key === "End") n = botones.length - 1;
        if (n === null) return;
        e.preventDefault();
        activar(n, true);
      });
    });
    return { lista, paneles, activar };
  });

  // Enlace directo a una pestaña (servicios.html#lineas, servicios.html#practica)
  const abrirDesdeHash = () => {
    const id = location.hash.slice(1);
    if (!id) return;
    gruposTabs.forEach(({ lista, paneles, activar }) => {
      const k = paneles.findIndex((p) => p.id === id);
      if (k < 0) return;
      activar(k);
      // salta sin animación al inicio de la sección que contiene las pestañas
      setTimeout(() => {
        const seccion = lista.closest("section") || lista;
        const destino = seccion.getBoundingClientRect().top + window.scrollY - 70;
        window.scrollTo({ top: destino, behavior: "instant" });
      }, 60);
    });
  };
  if (document.readyState === "complete") abrirDesdeHash();
  else window.addEventListener("load", abrirDesdeHash, { once: true });
  window.addEventListener("hashchange", abrirDesdeHash);

  /* ── Páginas de cada solución: en móvil, la barra muestra centrada la página actual ── */
  const barraEnlaces = $(".sol-tabs--enlaces");
  const actualEnlace = barraEnlaces && $('[aria-current="page"]', barraEnlaces);
  if (actualEnlace && barraEnlaces.scrollWidth > barraEnlaces.clientWidth + 2) {
    const rb = actualEnlace.getBoundingClientRect();
    const rl = barraEnlaces.getBoundingClientRect();
    barraEnlaces.scrollLeft += rb.left - rl.left - (rl.width - rb.width) / 2;
  }

  /* ── Inicio · "Cómo te acompañamos": escena cinematográfica con estados ──
     La escena queda fija; según cuánto se baja, se pasa de la portada a los pasos 01–05.
     Cada cambio: el video del paso avanza con el scroll y los textos salen y entran por sus máscaras. */
  const acto = $("[data-acto]");
  if (acto) {
    const placas = $$("[data-placa]", acto);
    const estadosA = $$("[data-estado]", acto);
    const leyendasA = $$(".acto__leyenda", acto);
    const N = estadosA.length;
    const QOUT = "cubic-bezier(.25,1,.5,1)";
    const COUT = "cubic-bezier(.33,1,.68,1)";
    const CIN = "cubic-bezier(.32,0,.67,0)";
    let actual = -1;

    const anima = (el, kf, o) => el && el.animate(kf, { fill: "both", ...o });
    // antes de cada transición se fija la pose actual y se cancela lo que esté corriendo
    const fijar = (els) =>
      els.forEach((el) =>
        el?.getAnimations().forEach((a) => {
          try { a.commitStyles(); } catch {}
          a.cancel();
        }),
      );
    const partes = (k) => {
      const e = estadosA[k];
      return {
        e,
        etiqueta: $(".acto__etiqueta > span", e),
        titulo: $(".acto__titulo > span", e),
        texto: $(".acto__texto > span", e),
        tarjeta: $(".acto__tarjeta", e),
      };
    };

    const entrar = (k, base, primera) => {
      const x = partes(k);
      x.e.classList.add("activo");
      x.e.removeAttribute("aria-hidden");
      fijar([x.etiqueta, x.titulo, x.texto, x.tarjeta]);
      if (reducido) return;
      // las fotos las mueve el scroll (ver camara); aquí solo el acercamiento de la primera entrada
      if (primera) anima($(".acto__placas", acto), [{ transform: "scale(1.3)" }, { transform: "none" }], { duration: 1350, easing: QOUT, delay: base });
      anima(x.etiqueta, [{ transform: "translateY(-110%)" }, { transform: "none" }], { duration: 700, easing: COUT, delay: base + 330 });
      anima(x.titulo, [{ transform: "translateY(-100%)" }, { transform: "none" }], { duration: 950, easing: COUT, delay: base + 390 });
      anima(x.texto, [{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 900, easing: COUT, delay: base + 450 });
      anima(x.tarjeta, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "linear", delay: base + 570 });
      if (primera) {
        $$(".acto__leyenda .mi", acto).forEach((m, i) =>
          anima(m, [{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 220, easing: COUT, delay: [730, 870, 970, 1000, 1060][i] ?? 1000 }),
        );
      }
    };

    const salir = (k) => {
      const x = partes(k);
      fijar([x.etiqueta, x.titulo, x.texto, x.tarjeta]);
      const terminar = () => {
        if (actual === k) return; // volvió a este estado mientras salía
        x.e.classList.remove("activo");
        x.e.setAttribute("aria-hidden", "true");
      };
      if (reducido) return terminar();
      anima(x.etiqueta, [{ transform: "none" }, { transform: "translateY(-110%)" }], { duration: 260, easing: CIN });
      anima(x.titulo, [{ transform: "none" }, { transform: "translateY(-100%)" }], { duration: 280, easing: CIN });
      anima(x.texto, [{ transform: "none" }, { transform: "translateY(100%)" }], { duration: 250, easing: CIN, delay: 50 });
      anima(x.tarjeta, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: "linear", delay: 120 });
      setTimeout(terminar, 1250);
    };

    const marcar = (k) => {
      leyendasA.forEach((l, i) => l.classList.toggle("activa", i + 1 === k));
    };

    const ir = (k) => {
      if (k === actual) return;
      const antes = actual;
      actual = k;
      marcar(k);
      if (antes >= 0) salir(antes);
      entrar(k, antes < 0 ? 0 : 120, antes < 0);
    };

    /* Cámara "como recuerdos": la controla el scroll, cuadro a cuadro (si subes, retrocede).
       - Mientras estás en un paso, la foto se acerca y se desplaza despacio (cada foto en su dirección).
       - Al cruzar al siguiente, la foto actual sigue avanzando, se desenfoca y se ilumina; la nueva
         aparece desenfocada y acercada y se va aclarando; en el cruce hay un destello de luz cálida. */
    const suaveA = (t) => t * t * (3 - 2 * t);
    const destello = document.createElement("div");
    destello.className = "acto__destello";
    destello.setAttribute("aria-hidden", "true");
    const grano = document.createElement("div");
    grano.className = "acto__grano";
    grano.setAttribute("aria-hidden", "true");
    $(".acto__sombra", acto).after(destello, grano);

    /* Clips de cada paso (como en el prompt de Embers): cada video se guardó como secuencia de cuadros
       (video/cuadros/paso-N/001.webp…) y el scroll elige qué cuadro se dibuja: bajar avanza la cámara,
       subir la hace retroceder. Los cuadros se cargan de lo general a lo fino (1 de cada 32, luego 16…),
       así el video se puede recorrer aunque no haya terminado de bajar todo. */
    const clips = placas.map((el) =>
      el.tagName === "CANVAS"
        ? { el, ctx: el.getContext("2d"), base: el.dataset.clip, total: Number(el.dataset.cuadros), imgs: [], dibujado: -1, objetivo: 0, cargando: false }
        : null,
    );
    const dibujarCuadro = (c, idx) => {
      c.objetivo = idx;
      // el cuadro pedido o el cargado más cercano (primero hacia atrás, como el prompt)
      for (let d = 0; d < c.total; d++) {
        for (const j of [idx - d, idx + d]) {
          if (j < 0 || j >= c.total || !c.imgs[j]) continue;
          if (j !== c.dibujado) {
            c.ctx.drawImage(c.imgs[j], 0, 0, c.el.width, c.el.height);
            c.dibujado = j;
          }
          return;
        }
      }
    };
    const cargarClip = (c) => {
      if (!c || c.cargando) return;
      c.cargando = true;
      const orden = [];
      for (const paso of [32, 16, 8, 4, 2, 1])
        for (let i = 0; i < c.total; i += paso) if (!orden.includes(i)) orden.push(i);
      orden.forEach((i) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          c.imgs[i] = im;
          if (Math.abs(i - c.objetivo) < Math.abs(c.dibujado - c.objetivo) || c.dibujado < 0) dibujarCuadro(c, c.objetivo);
        };
        im.src = `${c.base}${String(i + 1).padStart(3, "0")}.webp`;
      });
    };

    const camara = (p) => {
      const s = p * N;
      // carga anticipada: el clip del paso actual y el siguiente, solo cuando la sección ya está cerca
      if (acto.getBoundingClientRect().top < window.innerHeight * 2) clips.forEach((c, i) => c && s > i - 1.6 && cargarClip(c));
      placas.forEach((img, i) => {
        const u = s - i; // 0 → 1 mientras se está en este paso
        // la portada es el primer cuadro del clip 1: entre ambos no hace falta fundido de "recuerdo"
        const continuo = i === 1;
        const entra = i === 0 ? 1 : continuo ? (u >= 0 ? 1 : 0) : suaveA(limitar((u + 0.12) / 0.22));
        const sale = i === N - 1 ? 1 : i === 0 ? (u >= 1 ? 0 : 1) : 1 - suaveA(limitar((u - 1.02) / 0.12));
        const op = Math.min(entra, sale);
        // el video del paso avanza con el scroll (termina un poco antes del cambio de paso)
        if (clips[i]) dibujarCuadro(clips[i], Math.round(limitar(u / 0.92) * (clips[i].total - 1)));
        if (op <= 0.001) {
          img.style.visibility = "hidden";
          return;
        }
        img.style.visibility = "visible";
        img.style.opacity = op.toFixed(3);
        img.style.zIndex = i;
        if (reducido) return;
        const avance = i === N - 1 || i === 0 ? 0 : suaveA(limitar((u - 0.82) / 0.3)); // zoom hacia adelante al irse
        const llegada = 1 - entra; // la nueva llega acercada y desenfocada
        // el movimiento lo pone el video; la portada se acerca apenas hasta empalmar con su primer cuadro
        const base = i === 0 ? 1.08 - 0.06 * limitar(u) : 1.02;
        const escala = base * (1 + 0.16 * avance + 0.12 * llegada);
        const desenfoque = 8 * avance + 8 * llegada;
        const luz = 1 + 0.3 * avance + 0.18 * llegada;
        img.style.transform = `scale(${escala.toFixed(4)})`;
        img.style.filter = `saturate(0.9) contrast(1.04) brightness(${luz.toFixed(3)}) blur(${desenfoque.toFixed(1)}px)`;
      });
      // destello cálido al cruzar de un paso a otro (no entre la portada y el paso 1, que es el mismo plano)
      let leak = 0;
      for (let b = 2; b < N; b++) leak = Math.max(leak, 1 - Math.abs(s - b) / 0.16);
      destello.style.opacity = reducido ? "0" : (limitar(leak) * 0.75).toFixed(3);
      destello.style.setProperty("--lx", `${30 + ((s * 37) % 40)}%`);
    };

    // estado según el scroll; la primera entrada se dispara cuando la escena ya ocupa la pantalla
    if (!reducido) acto.classList.add("pre");
    const leerScroll = () => {
      const r = acto.getBoundingClientRect();
      const alto = window.innerHeight;
      const p = limitar(-r.top / (r.height - alto));
      camara(p);
      if (actual < 0 && r.top > alto * 0.35) return;
      if (actual < 0) acto.classList.remove("pre");
      ir(Math.min(N - 1, Math.floor(p * N)));
    };

    // botones (leyendas y tarjeta "Siguiente"): bajan hasta el estado elegido
    $$("[data-ir]", acto).forEach((b) =>
      b.addEventListener("click", () => {
        const k = Number(b.dataset.ir);
        const top = acto.getBoundingClientRect().top + window.scrollY;
        const recorrido = acto.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + ((k + 0.5) / N) * recorrido, behavior: reducido ? "auto" : "smooth" });
      }),
    );

    // cálculo liviano: se lee en cada evento de scroll (solo cambia algo cuando se cruza de un estado a otro)
    window.addEventListener("scroll", leerScroll, { passive: true });
    window.addEventListener("resize", leerScroll);
    leerScroll();
  }

  /* ── contacto.html: los botones "Quiero este plan" y las tarjetas de áreas llegan con
     ?interes=… o ?area=… y dejan el formulario listo ── */
  const params = new URLSearchParams(location.search);
  const interes = params.get("interes");
  const areaParam = params.get("area");
  if ($("#formulario") && (interes || areaParam)) {
    const valor = interes ? "Soluciones para empresas" : areaParam;
    const opcion = $$(".opciones input").find((i) => i.value === valor);
    if (opcion) opcion.checked = true;
    if (interes) $("#mensaje").value = `Me interesa ${interes}. Quisiera más información.`;
  }

  /* ── Equipo: en táctiles, tocar muestra a color ────── */
  $$("figure.miembro").forEach((m) =>
    m.addEventListener("click", () => {
      const activo = !m.classList.contains("activo");
      $$("figure.miembro").forEach((o) => o.classList.remove("activo"));
      m.classList.toggle("activo", activo);
    }),
  );

  /* ── Testimonios (los de la web actual) ────────────── */
  const testimonios = [
    ["Carlos M.", "Desde el primer contacto recibí un trato muy profesional y cercano. Me explicaron con claridad las opciones legales que tenía y me acompañaron durante todo el proceso."],
    ["Laura G.", "Lo que más valoro de su trabajo es la seriedad y el rigor con el que analizan cada situación. No prometen soluciones rápidas, sino estrategias realistas y bien fundamentadas."],
    ["Michael Zarate", "Destaco su rigor jurídico y la tranquilidad que transmiten durante todo el proceso. Un equipo serio y comprometido con su trabajo."],
    ["Daniel T.", "Valoro mucho la transparencia con la que trabajaron mi caso. En todo momento supe en qué punto estaba el procedimiento y qué pasos se iban a dar a continuación."],
    ["Samantha Rodriguez", "Gracias a su asesoramiento pude tomar decisiones importantes con seguridad. Comunicación directa y soluciones bien planteadas."],
    ["Javier S.", "Destaco especialmente su compromiso y su capacidad para ofrecer soluciones claras en situaciones complejas. Es un equipo serio, accesible y muy bien preparado."],
    ["María R.", "El equipo mostró una gran capacidad para entender mi situación y ofrecer una estrategia adaptada a mis necesidades. Su trato fue cercano y profesional."],
    ["Erick Ortiz", "Un despacho en el que se nota la experiencia. Analizaron mi caso con detalle y me ofrecieron una estrategia clara desde el inicio."],
    ["Pablo C.", "Me sentí acompañado y bien asesorado desde el inicio hasta el final. Supieron explicarme aspectos legales complejos de forma sencilla."],
    ["Elena V.", "Recomiendo este despacho por su seriedad, su compromiso y la forma clara en la que trabajan. Gracias a su apoyo pude afrontar un problema legal importante con mayor seguridad."],
  ];

  // La sección de testimonios se reemplazó por "Opiniones en Google": si no está en la página, no se dibuja
  const carril = $("[data-testimonios]");
  if (carril) testimonios.forEach(([autor, texto]) => {
    const tarjeta = document.createElement("blockquote");
    tarjeta.className = "testimonio";
    tarjeta.innerHTML = `<span class="testimonio__estrellas" aria-label="5 de 5 estrellas">★★★★★</span><p></p><cite><b></b><span></span></cite>`;
    $("p", tarjeta).textContent = `“${texto}”`;
    $("cite b", tarjeta).textContent = autor
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2);
    $("cite span", tarjeta).textContent = autor;
    carril.appendChild(tarjeta);
  });

  $$(".flecha[data-dir]").forEach((f) =>
    f.addEventListener("click", () => {
      const ancho = $(".testimonio", carril).offsetWidth + 18;
      carril.scrollBy({ left: ancho * Number(f.dataset.dir), behavior: reducido ? "auto" : "smooth" });
    }),
  );

  /* ── Formulario → WhatsApp ─────────────────────────── */
  const formulario = $("#formulario");
  if (formulario) {
  const validar = (campo, ok) => {
    campo.closest(".campo").classList.toggle("error", !ok);
    return ok;
  };

  formulario.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = $("#nombre");
    const telefono = $("#telefono");
    const mensaje = $("#mensaje");
    const valido = [
      validar(nombre, nombre.value.trim().length >= 2),
      validar(telefono, /^[+\d\s()-]{7,}$/.test(telefono.value.trim())),
      validar(mensaje, mensaje.value.trim().length >= 10),
    ].every(Boolean);
    if (!valido) {
      $(".campo.error input, .campo.error textarea", formulario)?.focus();
      return;
    }
    const area = $(".opciones input:checked").value;
    const texto = [
      "Hola, Égida Jurídica. Quisiera agendar una consulta.",
      `• Nombre: ${nombre.value.trim()}`,
      `• Teléfono: ${telefono.value.trim()}`,
      `• Área: ${area}`,
      `• Caso: ${mensaje.value.trim()}`,
    ].join("\n");
    window.open(`https://wa.me/51964943865?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    formulario.classList.add("enviado");
    formulario.reset();
  });

  $$("input, textarea", formulario).forEach((c) =>
    c.addEventListener("input", () => c.closest(".campo")?.classList.remove("error")),
  );
  } // fin formulario (solo en contacto.html)

  $("#anio").textContent = new Date().getFullYear();
})();
