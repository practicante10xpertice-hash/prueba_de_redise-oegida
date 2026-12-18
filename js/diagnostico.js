/* Diagnóstico 360°: el cliente elige persona natural (gratis) o jurídica (S/ 100).
   El tipo cambia la información de la página (elementos [data-solo]) y los campos del formulario,
   que se envía como mensaje de WhatsApp. Se puede abrir con ?tipo=juridica. */
(() => {
  const raiz = document.querySelector("[data-d360]");
  if (!raiz) return;
  const form = raiz.querySelector("#d360-form");
  const radios = [...raiz.querySelectorAll('input[name="d360-tipo"]')];
  const WHATSAPP = "51964943865";
  const ETIQUETA = { natural: "Persona natural (evaluación gratuita para formalizar)", juridica: "Persona jurídica (Diagnóstico Égida 360°, S/ 100)" };

  // Activa un tipo: muestra sus bloques y desactiva los campos del otro (los campos desactivados no se validan ni se envían)
  const usarTipo = (tipo) => {
    raiz.dataset.tipo = tipo;
    radios.forEach((r) => (r.checked = r.value === tipo));
    raiz.querySelectorAll("[data-solo]").forEach((el) => {
      const activo = el.dataset.solo === tipo;
      if (el.matches("fieldset")) el.disabled = !activo;
      else el.querySelectorAll("input, textarea, select").forEach((c) => (c.disabled = !activo));
    });
    form.classList.remove("enviado");
  };

  radios.forEach((r) => r.addEventListener("change", () => usarTipo(r.value)));
  const inicial = new URLSearchParams(location.search).get("tipo");
  usarTipo(inicial === "juridica" ? "juridica" : "natural");

  // ── Validación ──
  const reglas = {
    ruc: (v) => /^\d{11}$/.test(v),
    telefono: (v) => /^[+\d\s()-]{7,}$/.test(v),
    correo: (v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    mensaje: (v) => v.length >= 20,
  };
  const valido = (c) => {
    const v = c.value.trim();
    const regla = reglas[c.name];
    if (regla) return regla(v);
    return !c.required || v.length >= 2;
  };
  const campos = () => [...form.querySelectorAll(".campo input:not([type=radio]):not([type=checkbox]), .campo textarea")].filter((c) => !c.matches(":disabled")); // :disabled también cubre los campos dentro de un fieldset desactivado

  form.addEventListener("input", (e) => e.target.closest(".campo")?.classList.remove("error"));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const malos = campos().filter((c) => {
      const ok = valido(c);
      c.closest(".campo").classList.toggle("error", !ok);
      return !ok;
    });
    if (malos.length) {
      malos[0].focus();
      return;
    }
    const d = new FormData(form); // solo trae los campos activos
    const tipo = raiz.dataset.tipo;
    const val = (k) => (d.get(k) || "").toString().trim();
    const lineas = [
      tipo === "juridica"
        ? "Hola, Égida Jurídica. Quisiera solicitar el Diagnóstico Égida 360° para mi empresa (S/ 100)."
        : "Hola, Égida Jurídica. Quisiera la evaluación gratuita para formalizar mi negocio.",
      `• Tipo: ${ETIQUETA[tipo]}`,
    ];
    if (tipo === "juridica") {
      lineas.push(
        `• Razón social: ${val("razon")}`,
        `• RUC: ${val("ruc")}`,
        `• Rubro: ${val("rubro")}`,
        `• Trabajadores: ${val("trabajadores")}`,
        `• Áreas que preocupan: ${d.getAll("areasEmp").join(", ") || "No indicó"}`,
        `• Inspección, demanda o proceso en curso: ${val("procesoEmp")}`,
        `• Contacto: ${val("nombre")} (${val("cargo")})`,
      );
    } else {
      lineas.push(
        `• Necesito: ${val("necesidadNat")}`,
        `• Rubro: ${val("rubroNat")}`,
        `• Tiempo del negocio: ${val("tiempoNat")}`,
        `• RUC: ${val("rucNat")}`,
        `• Trabajadores: ${val("trabajadoresNat")}`,
        `• Nombre: ${val("nombre")}`,
      );
    }
    lineas.push(`• Teléfono: ${val("telefono")}`);
    if (val("correo")) lineas.push(`• Correo: ${val("correo")}`);
    lineas.push(`• Ciudad: ${val("ciudad")}`, `• Situación: ${val("mensaje")}`);

    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lineas.join("\n"))}`, "_blank", "noopener");
    form.reset();
    usarTipo(tipo); // reset() vuelve los radios al valor inicial: se mantiene el tipo elegido
    form.classList.add("enviado");
  });
})();
