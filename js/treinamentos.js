/* Treinamentos: a aula só carrega o player do YouTube (modo privacidade) quando a pessoa clica. */
(function () {
  "use strict";
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".tr-video[data-video]");
    if (!b) return;
    var id = b.getAttribute("data-video");
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    f.title = b.getAttribute("aria-label") || "Aula";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.allowFullscreen = true; f.loading = "lazy";
    var box = document.createElement("div"); box.className = "tr-video tr-tocando"; box.appendChild(f);
    b.replaceWith(box);
    var aula = box.closest(".tr-aula"), num = aula && aula.querySelector(".tr-num");
    window.xbTrack && window.xbTrack("assistir_aula", { aula: num ? num.textContent.trim() : id });
  });
})();
