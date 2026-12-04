/* Galería curva de proyectos (WebGL, three.js r128) — inspirada en el prompt "VEKTOR LAB", con la paleta de Égida.
   - Banda en "sonrisa": las tarjetas del centro son más altas; las de los lados escalonan hacia abajo.
   - Revelado por bloques 5×7 cada vez que una tarjeta entra en pantalla.
   - Pase de vidrio a pantalla completa: los bordes refractan y separan el color, con luces cobre / dorado / vino.
   - El scroll de la página mueve la banda (sección fija), y también se puede arrastrar o usar las flechas.
   Datos: la lista .proyectos--fotos (también es el respaldo si no hay WebGL). */
(() => {
  const raiz = document.querySelector("[data-pv]");
  const lista = document.querySelector(".proyectos--fotos");
  if (!raiz || !lista) return;
  const fallar = () => raiz.remove();
  if (!window.THREE) return fallar();

  const $ = (s) => raiz.querySelector(s);
  const items = [...lista.querySelectorAll(".pry")].map((li) => ({
    titulo: li.querySelector("h4").textContent.trim(),
    frase: li.querySelector(".pry__frase").textContent.trim(),
    desc: li.querySelector(".pry__mas p").textContent.trim(),
    precio: li.querySelector(".pry__precio").textContent.trim(),
    foto: li.querySelector(".pry__foto").getAttribute("src"),
    href: li.querySelector(".pry__ir").getAttribute("href"),
  }));
  const CORTO = ["ESTRUCTURA", "PROCESOS", "GESTIÓN", "CONSULTORÍA", "ASESORÍA", "DEFENSA"];
  const N = items.length;
  const COPIAS = 3;
  const TOTAL = N * COPIAS;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch (e) {
    return fallar();
  }
  if (!renderer.getContext()) return fallar();
  document.documentElement.classList.add("pv-ok");

  const escena = $(".pv__escena");
  const lienzo = renderer.domElement;
  lienzo.className = "pv__lienzo";
  escena.prepend(lienzo);
  renderer.autoClear = false;

  // ── medidas ──
  let W = 1, H = 1, DPR = 1, MOV = false, CW = 0.19, PITCH = 0.1946, TOPB = 0.217, BOTB = 0.659;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  // ── escenas ──
  const camOrto = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -10, 10);
  const camPlano = new THREE.Camera();
  const escenaFondo = new THREE.Scene();
  const escenaTarjetas = new THREE.Scene();
  const escenaVidrio = new THREE.Scene();
  const plano2 = new THREE.PlaneGeometry(2, 2);
  let rt = new THREE.WebGLRenderTarget(2, 2, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

  const fondoMat = new THREE.ShaderMaterial({
    uniforms: { uBase: { value: new THREE.Vector3(0.082, 0.056, 0.043) }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform vec3 uBase; uniform vec2 uRes; uniform float uT; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
        float r = clamp(length(p) / .9, 0., 1.);
        vec3 c = uBase * (1. + .35 * (1. - r));
        c += (hash(vUv * uRes + fract(uT)) - .5) * .012;
        gl_FragColor = vec4(c, 1.);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  escenaFondo.add(new THREE.Mesh(plano2, fondoMat));

  const vidrioMat = new THREE.ShaderMaterial({
    uniforms: { uScene: { value: rt.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D uScene; uniform vec2 uRes; uniform float uT; varying vec2 vUv;
      float caja(vec2 px){
        vec2 c = uRes * .5; float R = .22 * min(uRes.x, uRes.y);
        vec2 q = abs(px - c) - (c - R);
        return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - R;
      }
      void main(){
        vec2 px = vUv * uRes;
        float mn = min(uRes.x, uRes.y);
        float d = -caja(px);
        float rim = .17 * mn * (1. + .3 * smoothstep(.25, 0., vUv.y));
        float t = clamp(1. - d / rim, 0., 1.);
        vec2 e = vec2(1., 0.);
        vec2 n = normalize(vec2(caja(px + e.xy) - caja(px - e.xy), caja(px + e.yx) - caja(px - e.yx)) + 1e-5);
        vec2 off = n * t * t * rim * .46;
        vec2 tg = vec2(-n.y, n.x);
        float sp = t * t * t * .003 * mn;
        vec3 col = vec3(0.);
        for (int i = 0; i < 5; i++) {
          vec2 b = px + tg * (float(i) - 2.) * sp;
          col.r += texture2D(uScene, (b - off * 1.06) / uRes).r;
          col.g += texture2D(uScene, (b - off) / uRes).g;
          col.b += texture2D(uScene, (b - off * .94) / uRes).b;
        }
        col /= 5.;
        // luces del borde: tres manchas que recorren el perímetro (cobre, dorado, vino)
        float ang = atan((px.y - uRes.y * .5) / uRes.y, (px.x - uRes.x * .5) / uRes.x);
        float T = uT;
        float lr = .5 + .5 * (.62 * sin(2. * ang + .55 * T) + .38 * sin(3. * ang - .41 * T + 1.7));
        float lg = .5 + .5 * (.62 * sin(2. * ang - .47 * T + 2.3) + .38 * sin(ang - .33 * T + 4.1));
        float lb = .5 + .5 * (.62 * sin(ang + .38 * T + 4.6) + .38 * sin(3. * ang + .52 * T + .9));
        lr = smoothstep(.32, .9, lr); lg = smoothstep(.32, .9, lg); lb = smoothstep(.32, .9, lb);
        lg *= 1. - .5 * lr;
        vec3 L = lr * vec3(.95, .46, .2) + lg * vec3(.98, .78, .44) + lb * vec3(.6, .2, .3);
        float xE = min(px.x, uRes.x - px.x), bot = px.y, top = uRes.y - px.y;
        float k = clamp(min(min(xE / (.12 * uRes.x), bot / (.19 * uRes.y)), top / (.09 * uRes.y)), 0., 1.);
        float mask = pow(1. - k, 1.7);
        vec3 luz = L + vec3(.2, .11, .07);
        luz = mix(luz, vec3(dot(luz, vec3(.333))), .12);
        col += luz * mask * .34;
        gl_FragColor = vec4(col, 1.);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  escenaVidrio.add(new THREE.Mesh(plano2, vidrioMat));

  // ── tarjetas ──
  const VERT = `
    uniform float uX, uS, uCW, uTopB, uBotB; uniform vec2 uRes;
    varying vec2 vUv; varying vec2 vSize;
    float topY(float xn){ return uRes.y * (uTopB - .03 * smoothstep(.30, .45, abs(xn))); }
    void main(){
      vUv = uv;
      float W = uRes.x, H = uRes.y;
      float xn = uX + (uv.x - .5) * uCW * uS;
      float ty = topY(xn);
      float by = H * (uBotB - .135 * smoothstep(.12, .39, abs(uX)));
      float cy = (ty + by) * .5, hh = (by - ty) * .5 * uS;
      float ys = cy + hh * (1. - 2. * uv.y);
      float tyc = topY(uX);
      vSize = vec2(uCW * uS * W, (by - tyc) * uS);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(xn * W, H * .5 - ys, 0., 1.);
    }`;
  const FRAG = `
    uniform sampler2D uTex; uniform float uLoaded, uRev, uSeed, uHover, uImgAsp;
    varying vec2 vUv; varying vec2 vSize;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec2 cubrir(vec2 uv){
      float a = vSize.x / vSize.y;
      if (a > uImgAsp) uv.y = (uv.y - .5) * (uImgAsp / a) + .5; else uv.x = (uv.x - .5) * (a / uImgAsp) + .5;
      return uv;
    }
    void main(){
      vec2 p = (vUv - .5) * vSize;
      float r = .048 * vSize.x;
      vec2 q = abs(p) - vSize * .5 + r;
      float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
      float a = 1. - smoothstep(-.8, .8, d);
      vec3 img = texture2D(uTex, cubrir(vUv)).rgb;
      vec2 celda = floor(vUv * vec2(5., 7.));
      float th = hash(celda + uSeed) * .92 + .04;
      vec3 pix = texture2D(uTex, cubrir((celda + .5) / vec2(5., 7.))).rgb * .8;
      vec3 col = img;
      if (th > uRev) col = vec3(.047, .035, .03);
      else if (th > uRev - .12) col = mix(img, pix, .85);
      col = mix(vec3(.06, .045, .038), col, uLoaded);
      col *= 1. + .08 * uHover;
      // velo cálido inferior para que el conjunto se sienta de la marca
      col = mix(col, col * vec3(1.04, .95, .88), .35);
      gl_FragColor = vec4(col, a);
    }`;
  const geo = new THREE.PlaneGeometry(1, 1, 48, 1);
  const vacia = new THREE.DataTexture(new Uint8Array([20, 14, 11, 255]), 1, 1, THREE.RGBAFormat);
  vacia.needsUpdate = true;
  const tarjetas = [];
  for (let j = 0; j < TOTAL; j++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: vacia }, uX: { value: 0 }, uS: { value: 1 }, uCW: { value: CW }, uTopB: { value: TOPB }, uBotB: { value: BOTB },
        uRes: { value: new THREE.Vector2(1, 1) }, uLoaded: { value: 0 }, uRev: { value: 0 }, uSeed: { value: Math.random() * 100 },
        uHover: { value: 0 }, uImgAsp: { value: 1.5 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    escenaTarjetas.add(m);
    tarjetas.push({ m, u: mat.uniforms, i: j % N, x: 0, s: 1, hover: 0, vis: false, t0: 0, dur: 750 });
  }
  const cargador = new THREE.TextureLoader();
  // carga de fotos con reintentos; si una foto no llega tras varios intentos, se muestra la galería de respaldo
  let fallidas = 0;
  const cargarFoto = (it, i, intento = 0) => {
    const url = intento ? `${it.foto}${it.foto.includes("?") ? "&" : "?"}r=${intento}` : it.foto;
    cargador.load(
      url,
      (tex) => {
        tex.minFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        const asp = tex.image.width / tex.image.height;
        tarjetas.filter((t) => t.i === i).forEach((t) => { t.u.uTex.value = tex; t.u.uImgAsp.value = asp; t.u.uLoaded.value = 1; });
      },
      undefined,
      () => {
        if (intento < 3) setTimeout(() => cargarFoto(it, i, intento + 1), 800 * (intento + 1));
        else if (++fallidas === 1) {
          // sin fotos la galería no tiene sentido: vuelve a las tarjetas con foto normales
          document.documentElement.classList.remove("pv-ok");
          lista.querySelectorAll(".pry").forEach((li) => li.classList.add("visible"));
        }
      },
    );
  };
  items.forEach((it, i) => cargarFoto(it, i));

  // etiquetas (código + precio) sobre cada tarjeta, inclinadas como su borde superior
  const capaEtq = $(".pv__etiquetas");
  tarjetas.forEach((t) => {
    const e = document.createElement("span");
    e.className = "pv__etq";
    e.textContent = `${String(t.i + 1).padStart(2, "0")} · ${items[t.i].precio}`;
    capaEtq.appendChild(e);
    t.etq = e;
  });

  // geometría en CPU (espejo del vertex shader) para etiquetas y clics
  const topY = (xn) => H * (TOPB - 0.03 * ss(0.3, 0.45, Math.abs(xn)));
  const botY = (ux) => H * (BOTB - 0.135 * ss(0.12, 0.39, Math.abs(ux)));
  const punto = (x, s, u, v) => {
    const xn = x + (u - 0.5) * CW * s;
    const ty = topY(xn), by = botY(x);
    const cy = (ty + by) / 2, hh = ((by - ty) / 2) * s;
    return { x: W / 2 + xn * W, y: cy + hh * (1 - 2 * v) };
  };
  const tocar = (px, py) => {
    let mejor = null;
    tarjetas.forEach((t) => {
      if (Math.abs(t.x) > 0.7) return;
      const a = punto(t.x, t.s, 0, 1), b = punto(t.x, t.s, 1, 0);
      if (px < a.x || px > b.x) return;
      const u = (px - a.x) / (b.x - a.x);
      const arriba = punto(t.x, t.s, u, 1).y, abajo = punto(t.x, t.s, u, 0).y;
      if (py >= arriba && py <= abajo && (!mejor || Math.abs(t.x) < Math.abs(mejor.x))) mejor = t;
    });
    return mejor;
  };

  const medir = () => {
    W = escena.clientWidth || innerWidth;
    H = escena.clientHeight || innerHeight;
    DPR = Math.min(devicePixelRatio || 1, 2);
    MOV = W < 760;
    CW = MOV ? 0.46 : 0.19;
    PITCH = CW + (MOV ? 0.014 : 0.0046);
    TOPB = MOV ? 0.25 : 0.217;
    BOTB = MOV ? 0.6 : 0.659;
    renderer.setPixelRatio(DPR);
    renderer.setSize(W, H, false);
    rt.setSize(Math.round(W * DPR), Math.round(H * DPR));
    camOrto.left = -W / 2; camOrto.right = W / 2; camOrto.top = H / 2; camOrto.bottom = -H / 2;
    camOrto.updateProjectionMatrix();
    fondoMat.uniforms.uRes.value.set(W, H);
    vidrioMat.uniforms.uRes.value.set(W, H);
    tarjetas.forEach((t) => { t.u.uRes.value.set(W, H); t.u.uCW.value = CW; t.u.uTopB.value = TOPB; t.u.uBotB.value = BOTB; });
    document.documentElement.style.setProperty("--sbw", `${innerWidth - document.documentElement.clientWidth}px`);
  };
  medir();
  addEventListener("resize", medir);

  // ── movimiento: scroll de la página + arrastre + flechas ──
  let pos = 0, objetivo = 0, base = 0, extra = 0;
  const leerScroll = () => {
    const r = raiz.getBoundingClientRect();
    const recorrido = Math.max(1, raiz.offsetHeight - innerHeight);
    base = limitar(-r.top / recorrido) * (N - 1) * PITCH;
  };
  addEventListener("scroll", leerScroll, { passive: true });
  leerScroll();

  let arrastre = null;
  escena.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    arrastre = { x: e.clientX, y: e.clientY, extra, movido: false, id: e.pointerId };
  });
  addEventListener("pointermove", (e) => {
    const r = escena.getBoundingClientRect();
    if (arrastre && e.pointerId === arrastre.id) {
      const dx = e.clientX - arrastre.x;
      if (Math.abs(dx) > 6) arrastre.movido = true;
      extra = arrastre.extra - (dx / W) * 1.1;
      escena.classList.add("arrastrando");
      return;
    }
    if (e.clientY < r.top || e.clientY > r.bottom) return;
    const t = tocar(e.clientX - r.left, e.clientY - r.top);
    tarjetas.forEach((x) => (x.sobre = x === t));
    escena.style.cursor = t ? "pointer" : "";
  });
  const soltar = (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    escena.classList.remove("arrastrando");
    if (!arrastre.movido && e.type === "pointerup") {
      const r = escena.getBoundingClientRect();
      const t = tocar(e.clientX - r.left, e.clientY - r.top);
      if (t) abrir(t.i);
    }
    arrastre = null;
  };
  addEventListener("pointerup", soltar);
  addEventListener("pointercancel", soltar);
  escena.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      extra += e.key === "ArrowRight" ? PITCH : -PITCH;
      extra = Math.round((base + extra) / PITCH) * PITCH - base;
    } else if (e.key === "Enter" && e.target === escena) abrir(centro);
  });
  $("[data-pv-sello]").addEventListener("click", () => {
    extra += PITCH * (2 + Math.floor(Math.random() * 3));
    extra = Math.round((base + extra) / PITCH) * PITCH - base;
  });
  $("[data-pv-ver]").addEventListener("click", () => abrir(centro));

  // ── texto: título que se codifica, regla, datos del proyecto del centro ──
  const elTitulo = $("[data-pv-titulo]");
  const elNum = $("[data-pv-num]");
  const elTick = $("[data-pv-tick]");
  const elFrase = $("[data-pv-frase]");
  const elNombre = $("[data-pv-nombre]");
  const elPrecio = $("[data-pv-precio]");
  const elCotizar = $("[data-pv-cotizar]");
  const elSello = $("[data-pv-sello] svg");
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789§";
  const bloque = (n) => Array.from({ length: n }, () => ABC[(Math.random() * ABC.length) | 0]).join("");
  const codigo = () => `${bloque(2 + ((Math.random() * 2) | 0))} ${bloque(3 + ((Math.random() * 2) | 0))}`;
  let centro = -1;
  const ponerCentro = (i) => {
    centro = i;
    const it = items[i];
    elNum.innerHTML = `Proyecto ${String(i + 1).padStart(2, "0")} <i>/ ${String(N).padStart(2, "0")}</i>`;
    elTick.style.left = `${(i / (N - 1)) * 100}%`;
    elFrase.textContent = it.frase;
    elNombre.textContent = it.titulo;
    elPrecio.textContent = it.precio;
    elCotizar.href = it.href;
  };

  // ── ficha de detalle ──
  const ficha = document.createElement("div");
  ficha.className = "pv-detalle";
  ficha.setAttribute("role", "dialog");
  ficha.setAttribute("aria-modal", "true");
  ficha.setAttribute("aria-label", "Detalle del proyecto");
  ficha.innerHTML = `
    <button class="pv-detalle__cerrar" type="button">Cerrar ✕</button>
    <div class="pv-detalle__foto"><img alt="" /><div class="pv-detalle__bloques">${"<i></i>".repeat(35)}</div></div>
    <div class="pv-detalle__texto">
      <p class="pv-detalle__num"></p>
      <h3></h3>
      <p class="pv-detalle__frase"></p>
      <p class="pv-detalle__desc"></p>
      <p class="pv-detalle__precio"><small>Inversión</small><b></b></p>
      <a class="pildora pildora--cobre pildora--grande" href="contacto.html">Cotizar este proyecto <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M8 7h9v9" /></svg></a>
    </div>`;
  document.body.appendChild(ficha);
  const bloques = [...ficha.querySelectorAll(".pv-detalle__bloques i")];
  let volverA = null;
  function abrir(i) {
    if (i < 0) return;
    const it = items[i];
    volverA = document.activeElement;
    ficha.querySelector("img").src = it.foto;
    ficha.querySelector(".pv-detalle__num").textContent = `Proyecto ${String(i + 1).padStart(2, "0")} de ${String(N).padStart(2, "0")}`;
    ficha.querySelector("h3").textContent = it.titulo;
    ficha.querySelector(".pv-detalle__frase").textContent = it.frase;
    ficha.querySelector(".pv-detalle__desc").textContent = it.desc;
    ficha.querySelector(".pv-detalle__precio b").textContent = it.precio;
    ficha.querySelector(".pv-detalle__texto a").href = it.href;
    bloques.forEach((b) => b.style.setProperty("--d", `${300 + Math.random() * 700}ms`));
    ficha.classList.remove("revela");
    ficha.classList.add("abierto");
    document.documentElement.classList.add("pv-detalle-abierto");
    requestAnimationFrame(() => requestAnimationFrame(() => ficha.classList.add("revela")));
    ficha.querySelector(".pv-detalle__cerrar").focus({ preventScroll: true });
  }
  const cerrar = () => {
    if (!ficha.classList.contains("abierto")) return;
    ficha.classList.remove("abierto", "revela");
    document.documentElement.classList.remove("pv-detalle-abierto");
    if (volverA) volverA.focus({ preventScroll: true });
  };
  ficha.querySelector(".pv-detalle__cerrar").addEventListener("click", cerrar);
  addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });

  // ── bucle ──
  let activo = false, intro = true, cuadro = 0, antes = performance.now(), giro = 0;
  new IntersectionObserver(([e]) => { activo = e.isIntersecting; }, { rootMargin: "100px" }).observe(raiz);
  const SPAN = TOTAL * PITCH;
  const envolver = (v, span) => ((((v + span / 2) % span) + span) % span) - span / 2;

  const paso = (ahora) => {
    requestAnimationFrame(paso);
    const dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    if (!activo) return;
    cuadro++;
    objetivo = base + extra;
    pos += (objetivo - pos) * (1 - Math.pow(1 - 0.12, dt * 30));
    const span = TOTAL * PITCH;

    let mejor = null;
    tarjetas.forEach((t, j) => {
      t.x = envolver(j * PITCH - pos, span);
      t.hover += ((t.sobre ? 1 : 0) - t.hover) * Math.min(1, dt * 10);
      t.s = 1 + 0.015 * t.hover;
      t.u.uX.value = t.x;
      t.u.uS.value = t.s;
      t.u.uHover.value = t.hover;
      const vis = Math.abs(t.x) < 0.62;
      if (vis && !t.vis) {
        if (intro) { t.t0 = ahora + 200 + Math.abs(t.x) * 800; t.dur = 900; }
        else { t.t0 = ahora + Math.random() * 120; t.dur = 750; }
      }
      t.vis = vis;
      t.u.uRev.value = reducido ? 1 : limitar((ahora - t.t0) / t.dur);
      if (!mejor || Math.abs(t.x) < Math.abs(mejor.x)) mejor = t;
      // etiqueta
      if (Math.abs(t.x) < 0.66) {
        const a = punto(t.x, t.s, 0, 1), b = punto(t.x, t.s, 1, 1);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        t.etq.style.transform = `translate(${(a.x + 2).toFixed(1)}px, ${(a.y - H * 0.006).toFixed(1)}px) rotate(${ang.toFixed(4)}rad) translateY(-100%)`;
        t.etq.style.opacity = t.u.uRev.value > 0.3 ? 1 : 0;
      } else t.etq.style.opacity = 0;
    });
    intro = false;
    if (mejor && mejor.i !== centro) ponerCentro(mejor.i);

    const moviendo = Math.abs(objetivo - pos) > 0.004;
    if (moviendo && !reducido) { if (cuadro % 3 === 0) elTitulo.textContent = codigo(); }
    else if (elTitulo.textContent !== CORTO[centro]) elTitulo.textContent = CORTO[centro];
    giro += dt * (16 + Math.min(520, Math.abs(objetivo - pos) * 5200));
    elSello.style.transform = `rotate(${giro.toFixed(2)}deg)`;

    const T = ahora / 1000;
    fondoMat.uniforms.uT.value = T;
    vidrioMat.uniforms.uT.value = T;
    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(escenaFondo, camPlano);
    renderer.render(escenaTarjetas, camOrto);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(escenaVidrio, camPlano);
  };
  const empezar = () => requestAnimationFrame(paso);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(empezar); else empezar();
})();
