/* Código das páginas de serviço (blindagem-x.html, estruturacao-x.html...) */
(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var WA = CFG.whatsapp || "5511973215736";
  var $ = function (id) { return document.getElementById(id); };
  var waLink = function (t) { return "https://wa.me/" + WA + (t ? "?text=" + encodeURIComponent(t) : ""); };
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var temMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduz;

  // Contatos e ano
  document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = waLink(a.getAttribute("data-wa")); });
  if (CFG.whatsappTexto) document.querySelectorAll("[data-wa-texto]").forEach(function (e) { e.textContent = CFG.whatsappTexto; });
  if (CFG.instagram && $("link-instagram")) $("link-instagram").href = "https://instagram.com/" + CFG.instagram;
  if (CFG.youtube && $("link-youtube")) { $("link-youtube").href = CFG.youtube; $("link-youtube").classList.remove("hidden"); }
  if ($("current-year")) $("current-year").textContent = new Date().getFullYear();

  // Cabeçalho e barra de leitura
  var topo = $("topo"), prog = $("progresso");
  function aoRolar() {
    if (topo) topo.classList.toggle("solid", window.scrollY > 40 || document.body.getAttribute("data-cabecalho") === "solido");
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
  }
  window.addEventListener("scroll", aoRolar, { passive: true }); aoRolar();

  // Menu em tela cheia
  var menu = $("menu"), menuBtn = $("menu-btn");
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("open", open); menu.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open)); document.body.style.overflow = open ? "hidden" : "";
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(true); });
  if ($("menu-close")) $("menu-close").addEventListener("click", function () { setMenu(false); });
  if (menu) menu.querySelectorAll("a, button").forEach(function (a) { if (a.id !== "menu-close") a.addEventListener("click", function () { setMenu(false); }); });

  // Aparecer ao rolar
  var reveal = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-visible"); obs.unobserve(e.target); } }); }, { threshold: 0.12 });
    reveal.forEach(function (el) { obs.observe(el); });
  } else reveal.forEach(function (el) { el.classList.add("is-visible"); });

  // Janela de pedido (vai para o WhatsApp)
  var audit = $("audit-modal"), interest = $("interest-area"), fb = $("audit-feedback"), ultimo = null;
  function abrir(produto) {
    if (!audit) return;
    if (interest) interest.value = Array.prototype.some.call(interest.options, function (o) { return o.value === produto; }) ? produto : "Análise Documental Gratuita";
    if (fb) fb.classList.add("hidden");
    ultimo = document.activeElement; setMenu(false);
    audit.classList.add("open"); document.body.style.overflow = "hidden";
    var f = audit.querySelector("input"); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function fechar() { if (!audit || !audit.classList.contains("open")) return; audit.classList.remove("open"); document.body.style.overflow = ""; if (ultimo) ultimo.focus(); }
  document.querySelectorAll("[data-open-audit]").forEach(function (b) { b.addEventListener("click", function () { abrir("Análise Documental Gratuita"); }); });
  document.querySelectorAll("[data-produto]").forEach(function (b) { b.addEventListener("click", function () { abrir(b.getAttribute("data-produto")); }); });
  if (audit) {
    audit.addEventListener("click", function (e) { if (e.target === audit) fechar(); });
    audit.querySelectorAll("[data-close-modal]").forEach(function (b) { b.addEventListener("click", fechar); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { fechar(); setMenu(false); } });
  if ($("audit-form")) $("audit-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!this.reportValidity()) return;
    var v = function (id) { return ($(id).value || "").trim(); };
    window.xbTrack && window.xbTrack("generate_lead", { origem: "analise_gratuita", interesse: v("interest-area") }); 
    var msg = ["Olá, XBEAUTY Consultoria! Gostaria de solicitar atendimento:",
      "• Interesse: " + v("interest-area"), "• Nome: " + v("owner-name"), "• Salão: " + v("salon-name"),
      "• Equipe: " + v("team-size"), v("audit-notes") && "• Observações: " + v("audit-notes")].filter(Boolean).join("\n");
    if (fb) { fb.textContent = "Mensagem pronta! Abrindo o WhatsApp..."; fb.classList.remove("hidden"); }
    window.open(waLink(msg), "_blank", "noopener");
  });
  if ($("news-form")) $("news-form").addEventListener("submit", function (e) {
    e.preventDefault(); if (!this.reportValidity()) return;
    window.xbTrack && window.xbTrack("inscricao_conteudos"); 
    window.open(waLink("Olá, XBEAUTY! Sou " + $("news-nome").value.trim() + " e quero receber conteúdos de gestão para o meu salão."), "_blank", "noopener");
  });

  // Efeitos com mouse (só no computador)
  if (temMouse) {
    document.querySelectorAll(".spot, .spot-card").forEach(function (el) {
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px"); });
    });
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add("tilting"); el.style.transform = "perspective(900px) rotateX(" + (-y * 6).toFixed(2) + "deg) rotateY(" + (x * 6).toFixed(2) + "deg) translateY(-4px)";
      });
      el.addEventListener("pointerleave", function () { el.classList.remove("tilting"); el.style.transform = ""; });
    });
    document.querySelectorAll("[data-magnet]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) { var r = el.getBoundingClientRect(); el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px)"; });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }
})();
