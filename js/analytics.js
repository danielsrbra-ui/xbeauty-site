/* Google Analytics 4 da XBEAUTY com aviso de cookies (LGPD).
   O Analytics só é carregado depois que o visitante clica em "Aceitar".
   Quem recusar não é medido. A escolha fica salva no navegador (xb_cookies = "sim" | "nao").
   Eventos: window.xbTrack("nome", { ... }) — se o visitante não aceitou, nada é enviado. */
(function () {
  "use strict";
  var GA_ID = "G-P6DTLBLVVC";
  var CHAVE = "xb_cookies";
  var carregado = false;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  function escolha() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function grava(v) { try { localStorage.setItem(CHAVE, v); } catch (e) {} }

  function carregaGA() {
    if (carregado) return; carregado = true;
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    gtag("js", new Date());
    gtag("config", GA_ID, { anonymize_ip: true });
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }

  // eventos (só saem se o Analytics estiver ligado)
  window.xbTrack = function (nome, params) { if (carregado) gtag("event", nome, params || {}); };

  // ---------- aviso de cookies ----------
  var aviso = null;
  function mostraAviso() {
    if (aviso) { aviso.classList.add("aberto"); return; }
    aviso = document.createElement("div");
    aviso.className = "ck aberto"; aviso.setAttribute("role", "dialog"); aviso.setAttribute("aria-label", "Aviso de cookies");
    aviso.innerHTML = '<p><b>Cookies</b> Usamos cookies do Google Analytics para entender como o site é usado e melhorá-lo. Você aceita? ' +
      '<a href="politica-de-privacidade.html#cookies">Saiba mais</a></p>' +
      '<div class="ck-bts"><button type="button" class="ck-nao">Recusar</button><button type="button" class="ck-sim">Aceitar</button></div>';
    document.body.appendChild(aviso);
    aviso.querySelector(".ck-sim").addEventListener("click", function () { grava("sim"); fecha(); carregaGA(); });
    aviso.querySelector(".ck-nao").addEventListener("click", function () {
      var ja = carregado; grava("nao"); fecha();
      if (ja) location.reload(); // para de medir na hora
    });
  }
  function fecha() { if (aviso) aviso.classList.remove("aberto"); }

  // link "Preferências de cookies" (rodapé e política)
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-cookies]");
    if (a) { e.preventDefault(); mostraAviso(); }
  });

  var v = escolha();
  if (v === "sim") carregaGA();
  else if (v !== "nao") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(mostraAviso, 800); });
    else setTimeout(mostraAviso, 800);
  }

  // ---------- cliques que interessam ----------
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("a, button");
    if (!el) return;
    var pagina = location.pathname.replace(/^\//, "") || "index.html";
    var href = el.getAttribute("href") || "";
    if (/wa\.me|whatsapp\.com/.test(href)) {
      var onde = el.closest(".wz") ? "carla" : (el.closest("footer") ? "rodape" : (el.closest("#cf-resultado, #pr-resultado") ? "calculadora" : "pagina"));
      window.xbTrack("clique_whatsapp", { local: onde, pagina: pagina });
    } else if (el.hasAttribute("data-open-audit")) {
      window.xbTrack("abrir_analise_gratuita", { pagina: pagina });
    } else if (el.classList.contains("m2-btn") && href && !el.classList.contains("m2-off")) {
      var nome = el.closest(".m2") && el.closest(".m2").querySelector(".m2-nome");
      window.xbTrack("clique_site_marca", { marca: nome ? nome.textContent.trim() : href });
    } else if (/calculadora-(custo-fixo|precificacao)/.test(href)) {
      window.xbTrack("abrir_calculadora", { destino: href.replace(/\.html.*$/, ""), pagina: pagina });
    }
  }, true);
})();
