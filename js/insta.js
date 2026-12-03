/* Pop-up "Siga a XBEAUTY no Instagram".
   Aparece uma vez, poucos segundos depois que a pessoa entra no site.
   Se ela fechar ou clicar em seguir, só volta a aparecer depois de 30 dias (localStorage xb_insta). */
(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var USER = CFG.instagram || "xbeautyconsultoriapro";
  var CHAVE = "xb_insta", DIAS = 30, ESPERA = 2000;
  if (/politica-de-privacidade/.test(location.pathname)) return;

  function visto() { try { var t = +localStorage.getItem(CHAVE); return t && Date.now() - t < DIAS * 864e5; } catch (e) { return false; } }
  function marca() { try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) {} }
  if (visto()) return;

  var ico = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>';
  var box = null, ultimoFoco = null;

  function monta() {
    box = document.createElement("div");
    box.className = "ig-pop";
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "ig-pop-titulo");
    box.innerHTML =
      '<div class="ig-pop-fundo" data-ig-fecha></div>' +
      '<div class="ig-pop-card">' +
        '<button type="button" class="ig-pop-x" data-ig-fecha aria-label="Fechar">×</button>' +
        '<div class="ig-pop-topo"><span class="ig-pop-ico">' + ico + '</span></div>' +
        '<img class="ig-pop-logo" src="img/logo-cor.png" alt="XBEAUTY" width="900" height="724" />' +
        '<h2 id="ig-pop-titulo">Siga a XBEAUTY no Instagram</h2>' +
        '<p>Conteúdos de gestão, precificação e blindagem para salões de beleza, direto no seu feed.</p>' +
        '<a class="ig-pop-seguir" target="_blank" rel="noopener">' + ico + '<span>Seguir @' + USER + '</span></a>' +
        '<button type="button" class="ig-pop-depois" data-ig-fecha>Agora não</button>' +
      '</div>';
    box.querySelector(".ig-pop-seguir").href = "https://www.instagram.com/" + USER + "/";
    document.body.appendChild(box);
    box.addEventListener("click", function (e) {
      if (e.target.closest("[data-ig-fecha]")) { fecha(); window.xbTrack && window.xbTrack("instagram_popup", { acao: "fechou" }); }
      else if (e.target.closest(".ig-pop-seguir")) { marca(); window.xbTrack && window.xbTrack("instagram_popup", { acao: "seguir" }); setTimeout(fecha, 300); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && box.classList.contains("aberto")) fecha(); });
  }
  function abre() {
    if (visto()) return;
    // não briga com a janela de pedido, o menu ou a Carla aberta
    if (document.querySelector(".modal.open, .menu-overlay.open, #wz-card.aberto")) { setTimeout(abre, 4000); return; }
    if (!box) monta();
    ultimoFoco = document.activeElement;
    box.classList.add("aberto"); document.documentElement.classList.add("ig-pop-on");
    marca();
    setTimeout(function () { var s = box.querySelector(".ig-pop-seguir"); s && s.focus(); }, 50);
    window.xbTrack && window.xbTrack("instagram_popup", { acao: "mostrou" });
  }
  function fecha() {
    if (!box) return;
    box.classList.remove("aberto"); document.documentElement.classList.remove("ig-pop-on");
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  window.xbInstaAberto = function () { return !!(box && box.classList.contains("aberto")); };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(abre, ESPERA); });
  else setTimeout(abre, ESPERA);
})();
