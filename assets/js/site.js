/* RennaC² — comportamento do site (sem dependências). */

/* ===== Edite aqui os seus dados de contato ===== */
const CONTATO = {
  email: "contato@rennac2.com.br",   // e-mail que recebe as mensagens do formulário
  whatsapp: "5511999990000",          // só números, com DDI e DDD (ex.: 5583999990000). Deixe "" para não usar.
};
/* =============================================== */

(function () {
  // Ano no rodapé
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  // Menu no celular
  const btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }));
  }

  // Filtro de episódios (página de dicas)
  const filtros = document.querySelectorAll(".filters button");
  filtros.forEach((b) => b.addEventListener("click", () => {
    const t = b.dataset.tema;
    filtros.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    document.querySelectorAll(".ep").forEach((ep) => (ep.hidden = !(t === "todos" || ep.dataset.tema === t)));
  }));

  // Formulário de contato: abre o WhatsApp (se configurado) ou o e-mail já preenchido.
  const form = document.getElementById("form-contato");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form).entries());
      const texto = `Olá, RennaC²! Meu nome é ${d.nome || ""}.\nAssunto: ${d.assunto}\n\n${d.mensagem || ""}\n\nContato: ${d.retorno || ""}`;
      const via = form.querySelector("[name=via]:checked");
      if (via && via.value === "whatsapp" && CONTATO.whatsapp) {
        window.location.href = "https://wa.me/" + CONTATO.whatsapp + "?text=" + encodeURIComponent(texto);
      } else {
        window.location.href = "mailto:" + CONTATO.email + "?subject=" + encodeURIComponent("Contato pelo site · " + d.assunto) + "&body=" + encodeURIComponent(texto);
      }
      const ok = document.getElementById("form-status");
      if (ok) ok.textContent = "Abrimos o seu aplicativo de " + (via && via.value === "whatsapp" ? "WhatsApp" : "e-mail") + " com a mensagem pronta. É só enviar.";
    });
  }

  // Aviso de inscrições dos cursos
  document.querySelectorAll(".form-aviso").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = f.querySelector("input").value.trim();
    window.location.href = "mailto:" + CONTATO.email + "?subject=" + encodeURIComponent("Quero ser avisado dos cursos") +
      "&body=" + encodeURIComponent("Quero receber o aviso de inscrições dos cursos.\nMeu e-mail: " + email);
    const s = f.querySelector(".status"); if (s) s.textContent = "Abrimos o seu e-mail com o pedido pronto. É só enviar.";
  }));

  // Links de contato exibidos na página
  document.querySelectorAll("[data-email]").forEach((a) => { a.href = "mailto:" + CONTATO.email; a.textContent = CONTATO.email; });
  document.querySelectorAll("[data-whatsapp]").forEach((a) => {
    if (!CONTATO.whatsapp) { a.closest("li") && (a.closest("li").hidden = true); return; }
    a.href = "https://wa.me/" + CONTATO.whatsapp;
  });
})();
