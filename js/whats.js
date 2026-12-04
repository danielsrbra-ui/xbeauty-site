/* Botão flutuante do WhatsApp com a mensagem da Carla (todas as páginas) */
(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var WA = CFG.whatsapp || "5511973215736";
  var FALA = "Olá, eu sou Carla. Qualquer dúvida pode me perguntar, eu estou aqui 24 horas por dia para te ajudar!";
  var TEXTO_WA = "Olá, Carla! Vim pelo site da XBEAUTY e tenho uma dúvida.";
  var CHAVE = "xb-carla-vista";

  // remove botões antigos de WhatsApp flutuante, se existirem
  document.querySelectorAll("a.fixed.bottom-5.right-5").forEach(function (a) { a.remove(); });

  var icone = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5A11.8 11.8 0 0012.1 0C5.5 0 .2 5.3.2 11.9c0 2.1.5 4.1 1.6 6L0 24l6.3-1.6a11.9 11.9 0 005.8 1.5c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.5-8.5zM12.1 21.8a9.9 9.9 0 01-5-1.4l-.4-.2-3.7 1 1-3.7-.2-.4a9.9 9.9 0 1118.2-5.2c0 5.4-4.4 9.9-9.9 9.9zm5.4-7.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1l-.9 1.2c-.2.2-.4.2-.7.1a8.1 8.1 0 01-4-3.5c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.6.7.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3z"/></svg>';

  var box = document.createElement("div");
  box.className = "wz";
  box.innerHTML =
    '<div class="wz-card" id="wz-card" role="dialog" aria-label="Mensagem da Carla, atendimento XBEAUTY" aria-hidden="true">' +
      '<div class="wz-topo"><img src="img/carla.jpg" alt="" width="240" height="240" />' +
        '<div><strong>Carla</strong><span><i></i>Atendimento XBEAUTY • online</span></div>' +
        '<button type="button" class="wz-x" aria-label="Fechar mensagem">×</button></div>' +
      '<div class="wz-chat"><div class="wz-digitando" aria-hidden="true"><b></b><b></b><b></b></div><p class="wz-balao"></p></div>' +
      '<a class="wz-cta" target="_blank" rel="noopener noreferrer">' + icone + 'Conversar com a Carla</a>' +
    '</div>' +
    '<button type="button" class="wz-botao" aria-controls="wz-card" aria-expanded="false" aria-label="Falar com a Carla no WhatsApp">' + icone + '<span class="wz-ponto" aria-hidden="true">1</span></button>';
  document.body.appendChild(box);

  var card = box.querySelector(".wz-card"), botao = box.querySelector(".wz-botao"), balao = box.querySelector(".wz-balao");
  box.querySelector(".wz-cta").href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(TEXTO_WA);
  balao.textContent = FALA;

  function abrir(animado) {
    card.classList.add("aberto"); card.setAttribute("aria-hidden", "false");
    botao.setAttribute("aria-expanded", "true"); box.classList.add("lido");
    if (animado) { card.classList.add("digitando"); setTimeout(function () { card.classList.remove("digitando"); }, 1400); }
  }
  var timerFecha = null;
  function fechar() { clearTimeout(timerFecha); card.classList.remove("aberto"); card.setAttribute("aria-hidden", "true"); botao.setAttribute("aria-expanded", "false"); }
  botao.addEventListener("click", function (e) { e.stopPropagation(); card.classList.contains("aberto") ? fechar() : abrir(false); });
  box.querySelector(".wz-x").addEventListener("click", fechar);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });
  // toque/clique fora da janela da Carla fecha a janela (não atrapalha o resto da página)
  document.addEventListener("pointerdown", function (e) { if (card.classList.contains("aberto") && !box.contains(e.target)) fechar(); }, true);
  var celular = function () { return window.innerWidth < 768; };

  // Abre sozinho no primeiro acesso de cada visita
  var jaViu = false;
  try { jaViu = sessionStorage.getItem(CHAVE) === "1"; } catch (e) {}
  if (!jaViu) {
    setTimeout(function () {
      if (document.querySelector(".modal.open, .menu-overlay.open, .ck.aberto, .ig-pop.aberto")) return;
      abrir(true);
      try { sessionStorage.setItem(CHAVE, "1"); } catch (e) {}
      // no celular a mensagem aparece só por alguns segundos e some ao rolar a página
      if (celular()) {
        timerFecha = setTimeout(fechar, 7000);
        var y0 = window.scrollY;
        var aoRolar = function () { if (Math.abs(window.scrollY - y0) > 40) { fechar(); window.removeEventListener("scroll", aoRolar); } };
        window.addEventListener("scroll", aoRolar, { passive: true });
      }
    }, 2500);
  } else box.classList.add("lido");
})();
