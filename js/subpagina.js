/* Subpáginas dos serviços: simulador (se existir) e perguntas frequentes */
(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var WA = CFG.whatsapp || "5521996876205";
  var $ = function (id) { return document.getElementById(id); };
  var brl = function (v) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v); };

  // ---------- Simulador ----------
  var inv = $("sim-invest"), tic = $("sim-ticket"), conv = $("sim-conv");
  function trilho(s) {
    var p = ((Number(s.value) - Number(s.min)) / (Number(s.max) - Number(s.min))) * 100;
    s.style.background = "linear-gradient(to right, #f86000 0%, #f86000 " + p + "%, #343a40 " + p + "%, #343a40 100%)";
  }
  function simula() {
    if (!inv || !tic || !conv) return;
    var i = Number(inv.value), t = Number(tic.value), c = Number(conv.value);
    var cpl = 15; // custo estimado por conversa no WhatsApp (estimativa ilustrativa)
    var leads = Math.max(1, Math.round(i / cpl)), ag = Math.max(1, Math.round(leads * c / 100)), fat = ag * t;
    $("sim-invest-display").textContent = brl(i);
    $("sim-ticket-display").textContent = brl(t);
    $("sim-conv-display").textContent = c + "%";
    $("res-leads").textContent = leads.toLocaleString("pt-BR");
    $("res-bookings").textContent = ag.toLocaleString("pt-BR");
    $("res-revenue").textContent = brl(fat);
    if ($("res-roas")) $("res-roas").textContent = (fat / i).toFixed(1).replace(".", ",") + "x retorno";
    [inv, tic, conv].forEach(trilho);
    if ($("sim-cta-btn")) {
      var msg = "Olá! Simulei um cenário na página da XBEAUTY Marketing (Investimento: " + brl(i) + "/mês, Ticket médio: " + brl(t) + ", Conversão: " + c + "% → projeção de " + ag + " agendamentos e " + brl(fat) + "/mês) e quero montar um plano para esse cenário no meu salão.";
      $("sim-cta-btn").href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(msg);
    }
  }
  [inv, tic, conv].forEach(function (s) { if (s) { s.addEventListener("input", simula); s.addEventListener("change", simula); } });
  simula();

  // ---------- Perguntas frequentes (abre uma por vez) ----------
  var itens = document.querySelectorAll(".faq-item");
  itens.forEach(function (item) {
    var bt = item.querySelector(".faq-trigger");
    if (!bt) return;
    bt.addEventListener("click", function () {
      var aberto = item.getAttribute("data-open") === "true";
      itens.forEach(function (o) {
        o.setAttribute("data-open", "false"); o.classList.remove("border-xb-orange");
        var ic = o.querySelector(".faq-icon"); if (ic) ic.textContent = "+";
        var t = o.querySelector(".faq-trigger"); if (t) t.setAttribute("aria-expanded", "false");
      });
      if (!aberto) {
        item.setAttribute("data-open", "true"); item.classList.add("border-xb-orange");
        var ic = item.querySelector(".faq-icon"); if (ic) ic.textContent = "−";
        bt.setAttribute("aria-expanded", "true");
      }
    });
  });
  var ini = document.querySelector('.faq-item[data-open="true"]');
  if (ini) ini.classList.add("border-xb-orange");
})();
