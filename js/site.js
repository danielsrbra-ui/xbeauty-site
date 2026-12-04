(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var WA = CFG.whatsapp || "5511973215736";
  var $ = function (id) { return document.getElementById(id); };
  var waLink = function (t) { return "https://wa.me/" + WA + (t ? "?text=" + encodeURIComponent(t) : ""); };
  var brl = function (v) { return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };
  var pct = function (v) { return (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%"; };
  var reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ANO = new Date().getFullYear();

  // ---------- Contatos e dados do config ----------
  document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = waLink(a.getAttribute("data-wa")); });
  if (CFG.whatsappTexto) document.querySelectorAll("[data-wa-texto]").forEach(function (e) { e.textContent = CFG.whatsappTexto; });
  if (CFG.instagram) $("link-instagram").href = "https://instagram.com/" + CFG.instagram;
  if (CFG.youtube) { $("link-youtube").href = CFG.youtube; $("link-youtube").classList.remove("hidden"); }
  document.querySelectorAll("[data-insta]").forEach(function (a) {
    var u = CFG[a.getAttribute("data-insta")];
    if (u) { a.href = "https://instagram.com/" + u.replace("@", ""); a.classList.remove("hidden"); }
  });
  $("current-year").textContent = ANO;
  document.querySelectorAll("[data-anos]").forEach(function (e) { e.textContent = ANO - 2012; });

  // Fotos reais dos sócios (sem foto = iniciais)
  document.querySelectorAll(".pessoa-foto").forEach(function (box) {
    var src = CFG[box.getAttribute("data-foto")];
    if (!src) return;
    var img = new Image();
    img.alt = "";
    img.className = "absolute inset-0 h-full w-full object-cover";
    img.onload = function () { box.appendChild(img); };
    img.src = src;
  });

  // Nº de salões atendidos: só aparece se for preenchido no config
  if (CFG.saloesAtendidos > 0) {
    var n = $("num-saloes");
    n.querySelector(".contador").setAttribute("data-alvo", CFG.saloesAtendidos);
    n.querySelector("p").insertAdjacentText("afterbegin", "+");
    n.querySelector("p:last-child").innerHTML = "Salões<br />atendidos";
  }

  // ---------- Cabeçalho ----------
  var topo = $("topo");
  var onScroll = function () { topo.classList.toggle("solid", window.scrollY > 40); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- Menu em tela cheia ----------
  var menu = $("menu"), menuBtn = $("menu-btn");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) setTimeout(function () { $("menu-close").focus(); }, 50); else menuBtn.focus();
  }
  menuBtn.addEventListener("click", function () { setMenu(true); });
  $("menu-close").addEventListener("click", function () { setMenu(false); });
  menu.querySelectorAll("a, button").forEach(function (a) {
    if (a.id !== "menu-close") a.addEventListener("click", function () { if (menu.classList.contains("open")) setMenu(false); });
  });

  // ---------- Ondas animadas (fundo do topo e da faixa) ----------
  function ondas(canvas, dens) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d"), w, h, dpr, t = 0, vis = true;
    var leve = window.innerWidth < 700; if (leve) dens = Math.round(dens * 0.55);
    function size() { dpr = leve ? 1 : Math.min(window.devicePixelRatio || 1, 1.5); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    var linhas = [];
    for (var i = 0; i < dens; i++) linhas.push({ fase: i * 0.22, cor: i % 7 === 0 ? "248,96,0" : "255,255,255", a: i % 7 === 0 ? 0.55 : 0.13 + (i % 3) * 0.04 });
    function draw() {
      ctx.clearRect(0, 0, w, h);
      var cy = h * 0.58, amp = h * 0.16, passo = w < 700 ? 10 : 7;
      linhas.forEach(function (l, i) {
        ctx.fillStyle = "rgba(" + l.cor + "," + l.a + ")";
        for (var x = w * 0.15; x < w + 10; x += passo) {
          var k = x / w;
          var y = cy + Math.sin(k * 5.2 + t + l.fase) * amp * (0.5 + k) + Math.sin(k * 2.1 - t * 0.6 + i * 0.05) * amp * 0.6 + (i - dens / 2) * 3.2 * (0.4 + k);
          ctx.fillRect(x, y, 1.6, 1.6);
        }
      });
    }
    // ~30 quadros por segundo e só enquanto aparece na tela
    var ultimo = 0, rodando = false;
    function loop(ts) {
      if (!vis || document.hidden) { rodando = false; return; }
      if (ts - ultimo >= 33) { ultimo = ts; t += 0.012; draw(); }
      requestAnimationFrame(loop);
    }
    function liga() { if (!rodando && vis && !document.hidden) { rodando = true; requestAnimationFrame(loop); } }
    document.addEventListener("visibilitychange", liga);
    size(); window.addEventListener("resize", size);
    // no celular as ondas ficam paradas (bonitas e sem pesar)
    if (reduz || leve) { draw(); window.addEventListener("resize", function () { setTimeout(draw, 50); }); return; }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; liga(); }).observe(canvas);
    liga();
  }
  ondas($("ondas"), 28);
  ondas($("ondas2"), 18);
  ondas($("ondas3"), 22);

  // ---------- Efeitos interativos ----------
  var temMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduz;
  var prog = $("progresso"), linha = $("linha-tempo");
  function aoRolar() {
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
    if (linha) {
      var r = linha.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / r.height));
      linha.style.setProperty("--p", p.toFixed(3));
    }
  }
  var rolando = false;
  window.addEventListener("scroll", function () { if (rolando) return; rolando = true; requestAnimationFrame(function () { rolando = false; aoRolar(); acende(); }); }, { passive: true }); window.addEventListener("resize", aoRolar); aoRolar();

  // Texto que "acende" palavra por palavra conforme a página rola
  var textos = Array.prototype.slice.call(document.querySelectorAll(".texto-scroll"));
  textos.forEach(function (el) {
    (function quebra(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            var s = document.createElement("span"); s.className = "palavra"; s.textContent = w; frag.appendChild(s);
          });
          no.replaceChild(frag, n);
        } else if (n.nodeType === 1) quebra(n);
      });
    })(el);
    el._p = el.querySelectorAll(".palavra");
  });
  function acende() {
    var vh = window.innerHeight;
    textos.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var prog = reduz ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
      var n = Math.round(prog * el._p.length);
      for (var i = 0; i < el._p.length; i++) el._p[i].classList.toggle("on", i < n);
    });
  }
  window.addEventListener("resize", acende); acende();

  if (temMouse && $("cena")) {
    // profundidade na cena do topo: cada camada anda um pouco com o mouse
    var camadas = $("cena").querySelectorAll("[data-depth]");
    $("inicio").addEventListener("pointermove", function (e) {
      var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      Array.prototype.forEach.call(camadas, function (c) {
        var d = parseFloat(c.getAttribute("data-depth"));
        c.style.transform = "translate(" + (-x * d).toFixed(1) + "px," + (-y * d * 0.6).toFixed(1) + "px)";
      });
    });
    $("inicio").addEventListener("pointerleave", function () { Array.prototype.forEach.call(camadas, function (c) { c.style.transform = ""; }); });
  }

  if (temMouse) {
    // brilho que segue o mouse
    document.querySelectorAll(".spot, .spot-card").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
    // cartões que inclinam em 3D
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var forca = el.tagName === "FIGURE" ? 8 : 6;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add("tilting");
        el.style.transform = "perspective(900px) rotateX(" + (-y * forca).toFixed(2) + "deg) rotateY(" + (x * forca).toFixed(2) + "deg) translateY(-4px)";
      });
      el.addEventListener("pointerleave", function () { el.classList.remove("tilting"); el.style.transform = ""; });
    });
    // botões que "puxam" o mouse
    document.querySelectorAll("[data-magnet]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = "translate(" + (x * 0.18).toFixed(1) + "px," + (y * 0.3).toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  // ---------- Topo: entrada animada (sem slides) ----------
  requestAnimationFrame(function () { var h = document.querySelector(".hero-wrap"); if (h) h.classList.add("on"); });

  // ---------- Slider do topo (só se houver mais de um slide) ----------
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide")), atual = 0, timer;
  var dots = $("dots");
  if (slides.length > 1 && dots) {
  slides.forEach(function (_, i) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "dot"; b.setAttribute("aria-label", "Ir para o slide " + (i + 1));
    b.addEventListener("click", function () { ir(i); });
    dots.appendChild(b);
  });
  function ir(i) {
    atual = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle("is-active", k === atual); s.setAttribute("aria-hidden", String(k !== atual)); });
    Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle("on", k === atual); });
    clearInterval(timer);
    if (!reduz) timer = setInterval(function () { ir(atual + 1); }, 7000);
  }
  $("prev").addEventListener("click", function () { ir(atual - 1); });
  $("next").addEventListener("click", function () { ir(atual + 1); });
  var x0 = null;
  $("inicio").addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  $("inicio").addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) ir(atual + (dx < 0 ? 1 : -1)); x0 = null; });
  ir(0);
  }

  // ---------- Aparecer ao rolar + contadores ----------
  function contar(el) {
    var alvo = el.hasAttribute("data-alvo-anos") ? ANO - parseInt(el.getAttribute("data-alvo-anos"), 10) : parseInt(el.getAttribute("data-alvo"), 10);
    if (reduz) { el.textContent = alvo; return; }
    var ini = null;
    function passo(ts) { if (!ini) ini = ts; var p = Math.min((ts - ini) / 1600, 1); el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(passo); }
    requestAnimationFrame(passo);
  }
  var obs = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-visible");
      e.target.querySelectorAll(".contador").forEach(contar);
      obs.unobserve(e.target);
    });
  }, { threshold: 0.15 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el) {
    if (obs) obs.observe(el); else { el.classList.add("is-visible"); el.querySelectorAll(".contador").forEach(contar); }
  });

  // ---------- Janelas ----------
  var ultimoFoco = null;
  function abrir(m) {
    document.querySelectorAll(".modal.open").forEach(function (o) { o.classList.remove("open"); });
    ultimoFoco = document.activeElement;
    m.classList.add("open"); m.scrollTop = 0;
    document.body.style.overflow = "hidden";
    var f = m.querySelector("input, select, textarea, button:not([data-close-modal])");
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function fechar(m) {
    if (!m.classList.contains("open")) return;
    m.classList.remove("open");
    document.body.style.overflow = "";
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  document.querySelectorAll(".modal").forEach(function (m) {
    m.addEventListener("click", function (e) { if (e.target === m) fechar(m); });
    m.querySelectorAll("[data-close-modal]").forEach(function (b) { b.addEventListener("click", function () { fechar(m); }); });
    m.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(m.querySelectorAll("a[href], button, input, select, textarea"), function (x) { return x.offsetParent !== null; });
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (menu.classList.contains("open")) setMenu(false);
    document.querySelectorAll(".modal.open").forEach(fechar);
  });

  // ---------- Análise documental ----------
  var audit = $("audit-modal"), interest = $("interest-area"), fb = $("audit-feedback");
  function abrirAnalise(produto, notas) {
    interest.value = Array.prototype.some.call(interest.options, function (o) { return o.value === produto; }) ? produto : "Análise Documental Gratuita";
    if (notas) $("audit-notes").value = notas;
    fb.classList.add("hidden");
    abrir(audit);
  }
  document.querySelectorAll("[data-open-audit]").forEach(function (b) { b.addEventListener("click", function () { abrirAnalise("Análise Documental Gratuita"); }); });
  $("audit-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!this.reportValidity()) return;
    var v = function (id) { return ($(id).value || "").trim(); };
    window.xbTrack && window.xbTrack("generate_lead", { origem: "analise_gratuita", interesse: v("interest-area") }); 
    var msg = ["Olá, XBEAUTY Consultoria! Gostaria de solicitar atendimento:",
      "• Interesse: " + v("interest-area"), "• Nome: " + v("owner-name"), "• Salão: " + v("salon-name"),
      "• Equipe: " + v("team-size"), v("audit-notes") && "• Observações: " + v("audit-notes")].filter(Boolean).join("\n");
    fb.textContent = "Mensagem pronta! Abrindo o WhatsApp..."; fb.classList.remove("hidden");
    window.open(waLink(msg), "_blank", "noopener");
  });

  // ---------- Soluções (Saiba mais) ----------
  var SERV = {
    diagnostico: {
      tag: "Etapa 01 • 2 horas", titulo: "Diagnóstico X", produto: "Diagnóstico X", cta: "Agendar Diagnóstico X",
      desc: "Uma auditoria cirúrgica de 2 horas para enxergar onde o dinheiro do salão está escapando e o que fazer primeiro.",
      itens: ["Leitura dos números e processos do salão", "Mapeamento de ralos financeiros e distorções de preço", "Plano de ação imediato, com prioridades práticas"],
      preco: '<div><p class="text-xs font-bold uppercase tracking-widest text-zinc-500">Investimento</p><p class="mt-1 text-2xl font-black">Sob medida para o seu salão</p><p class="mt-2 text-sm text-zinc-600">Conte o seu cenário e receba uma proposta.</p></div>',
    },
    blindagem: {
      tag: "Etapa 02 • Lei nº 13.352/2016", titulo: "Blindagem X", produto: "Blindagem X (Lei 13.352/2016)", cta: "Iniciar Blindagem X",
      desc: "Adequação do salão à Lei do Salão-Parceiro para trabalhar com profissionais-parceiros sem vínculo de emprego e sem pagar imposto sobre o dinheiro que é delas.",
      itens: ["Auditoria trabalhista e contratual da relação com as profissionais", "Contratos de parceria e homologação nos termos da lei", "Segregação fiscal e redução tributária sobre repasses"],
      extra: '<div class="mt-6 rounded-2xl border border-orange-200 bg-orange-50 p-5 text-sm leading-relaxed text-zinc-700"><p class="font-bold uppercase tracking-wide text-ink">O que a lei diz, em resumo</p><ul class="mt-2 space-y-1.5"><li>• O salão retém só a sua cota-parte; a parte da profissional não é receita do salão.</li><li>• O contrato precisa ser escrito e homologado pelo sindicato (ou, na falta, pelo órgão local do Ministério do Trabalho), com duas testemunhas.</li><li>• Sem contrato formalizado, ou com a profissional fazendo funções fora do contrato, a lei reconhece vínculo de emprego.</li></ul></div>',
      preco: '<div><p class="text-xs font-bold uppercase tracking-widest text-zinc-500">Investimento</p><p class="mt-1 text-2xl font-black">Sob medida para o seu salão</p><p class="mt-2 text-sm text-zinc-600">Conte o seu cenário e receba uma proposta.</p></div>',
    },
    estruturacao: {
      tag: "Etapa 03 • Acompanhamento 1x1", titulo: "Estruturação X", produto: "Estruturação X", cta: "Aplicar para Estruturação X",
      desc: "O programa completo: acompanhamos você de perto até a gestão do salão funcionar sem depender de improviso.",
      itens: ["Acompanhamento 1x1 focado na operação do seu salão", "Gestão financeira, precificação técnica e processos", "Alinhamento de equipe, indicadores e lucro consistente"],
      preco: '<div><p class="text-xs font-bold uppercase tracking-widest text-zinc-500">Investimento</p><p class="mt-1 text-2xl font-black">Sob medida para o seu salão</p><p class="mt-2 text-sm text-zinc-600">Conte o seu cenário e receba uma proposta.</p></div>',
    },
  };
  var svAtual = null;
  document.querySelectorAll("[data-service]").forEach(function (b) {
    b.addEventListener("click", function () {
      var s = SERV[b.getAttribute("data-service")]; svAtual = s;
      $("sv-tag").textContent = s.tag; $("sv-title").textContent = s.titulo; $("sv-desc").textContent = s.desc;
      $("sv-list").innerHTML = s.itens.map(function (i) { return '<li class="flex gap-3"><span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-flame"></span><span>' + i + "</span></li>"; }).join("");
      $("sv-extra").innerHTML = s.extra || ""; $("sv-price").innerHTML = s.preco; $("sv-cta").textContent = s.cta;
      abrir($("service-modal"));
    });
  });
  $("sv-cta").addEventListener("click", function () { abrirAnalise(svAtual.produto); });

  // ---------- Calculadora ----------
  document.querySelectorAll("[data-open-calc]").forEach(function (b) { b.addEventListener("click", function (e) { e.preventDefault(); abrir($("calc-modal")); }); });
  var num = function (id) { var n = parseFloat(String($(id).value).replace(",", ".")); return isFinite(n) && n > 0 ? n : 0; };
  var ult = null;
  function calc() {
    var preco = num("c-preco"), tempo = num("c-tempo"), hora = num("c-hora"), ins = num("c-insumos");
    var com = num("c-comissao") / 100, cart = num("c-cartao") / 100, imp = num("c-imposto") / 100, mar = num("c-margem") / 100;
    var parc = $("c-parceria").checked, impEf = parc ? imp * (1 - com) : imp;
    var cad = hora * tempo / 60, fixos = ins + cad, den = 1 - com - cart - impEf - mar, ideal = den > 0 ? fixos / den : null;
    $("r-ideal").textContent = ideal ? brl(ideal) : "Impossível";
    $("r-ideal-obs").textContent = ideal ? "Paga todos os custos e deixa " + pct(mar) + " de lucro." : "Comissão + taxas + imposto + lucro passam de 100%. Revise os percentuais.";
    var vc = preco * com, vt = preco * cart, vi = preco * impEf, lucro = preco - vc - vt - vi - fixos, m = preco > 0 ? lucro / preco : 0;
    $("r-lucro").textContent = brl(lucro);
    $("r-lucro").className = "text-3xl font-black " + (lucro < 0 ? "text-red-600" : "text-ink");
    $("r-lucro-pct").textContent = preco > 0 ? "(" + pct(m) + ")" : "";
    $("r-detalhe").innerHTML = [["Comissão", vc], ["Hora-cadeira", cad], ["Insumos", ins], ["Imposto", vi], ["Maquininha", vt]].map(function (l) {
      return '<li class="flex justify-between"><span>' + l[0] + "</span><span>− " + brl(l[1]) + "</span></li>";
    }).join("");
    var al = $("r-alerta");
    if (preco <= 0) al.className = "hidden";
    else if (lucro < 0) { al.className = "mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700"; al.textContent = "Cada vez que faz este serviço, o salão perde " + brl(-lucro) + "."; }
    else if (ideal && preco < ideal) { al.className = "mt-3 rounded-xl bg-orange-50 px-3 py-2 text-xs font-medium text-orange-800"; al.textContent = "Seu preço está " + brl(ideal - preco) + " abaixo do necessário."; }
    else { al.className = "mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"; al.textContent = "Seu preço cobre custos e margem. Confira o resto do cardápio."; }
    ult = { preco: preco, ideal: ideal, lucro: lucro, m: m };
  }
  ["c-preco", "c-tempo", "c-hora", "c-insumos", "c-comissao", "c-cartao", "c-imposto", "c-margem"].forEach(function (id) { $(id).addEventListener("input", calc); });
  $("c-parceria").addEventListener("change", calc);
  calc();
  $("calc-to-audit").addEventListener("click", function () {
    abrirAnalise("Diagnóstico X", ult.preco > 0 ? "Usei a calculadora do site: serviço de " + brl(ult.preco) + " deixa " + brl(ult.lucro) + " (" + pct(ult.m) + ")" + (ult.ideal ? "; preço recomendado " + brl(ult.ideal) : "") + "." : "");
  });

  // ---------- Conteúdos (rodapé) ----------
  $("news-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!this.reportValidity()) return;
    window.xbTrack && window.xbTrack("inscricao_conteudos"); 
    window.open(waLink("Olá, XBEAUTY! Sou " + $("news-nome").value.trim() + " e quero receber conteúdos de gestão para o meu salão."), "_blank", "noopener");
  });

  // ---------- Depoimentos reais (config.js) ----------
  var deps = (CFG.depoimentos || []).filter(function (d) { return d && d.nome && d.frase; });
  if (deps.length) {
    var track = $("dep-track"), dd = $("dep-dots"), di = 0;
    function mostra(i) {
      di = (i + deps.length) % deps.length; var d = deps[di];
      track.innerHTML = '<blockquote class="mx-auto max-w-3xl text-xl font-light italic leading-relaxed text-zinc-700"></blockquote><p class="mt-6 font-black uppercase"></p><p class="text-sm text-zinc-500"></p>';
      track.children[0].textContent = "“" + d.frase + "”"; track.children[1].textContent = d.nome; track.children[2].textContent = d.salao || "";
      Array.prototype.forEach.call(dd.children, function (b, k) { b.classList.toggle("on", k === di); });
    }
    deps.forEach(function (_, i) { var b = document.createElement("button"); b.type = "button"; b.className = "dep-dot"; b.setAttribute("aria-label", "Depoimento " + (i + 1)); b.addEventListener("click", function () { mostra(i); }); dd.appendChild(b); });
    mostra(0);
    if (deps.length > 1 && !reduz) setInterval(function () { mostra(di + 1); }, 8000);
    $("depoimentos").classList.remove("hidden");
  }

  // ---------- Depoimentos em vídeo do Instagram (carrossel) ----------
  var igs = (CFG.depoimentosInstagram || []).filter(function (d) { return d && /^[\w-]+$/.test(d.post || ""); });
  if (igs.length) {
    var igTrack = $("ig-track"), igDots = $("ig-dots"), igSec = $("depoimentos-video");
    igs.forEach(function (d, i) {
      var url = "https://www.instagram.com/p/" + d.post + "/";
      var card = document.createElement("article");
      card.className = "ig-card";
      card.setAttribute("aria-label", "Depoimento " + (i + 1) + " de " + igs.length);
      card.innerHTML = '<blockquote class="instagram-media" data-instgrm-permalink="' + url + '?utm_source=ig_embed" data-instgrm-version="14">' +
        '<a href="' + url + '" target="_blank" rel="noopener noreferrer" class="flex aspect-[4/5] items-center justify-center bg-coal p-6 text-center text-sm font-bold uppercase tracking-wider text-white">▶ Assistir depoimento no Instagram</a></blockquote>' +
        '<p class="ig-resumo"></p>';
      card.querySelector(".ig-resumo").textContent = d.resumo || "";
      if (!d.resumo) card.querySelector(".ig-resumo").remove();
      igTrack.appendChild(card);
      var dot = document.createElement("button");
      dot.type = "button"; dot.className = "dep-dot"; dot.setAttribute("aria-label", "Ir para o depoimento " + (i + 1));
      dot.addEventListener("click", function () { igVaiPara(i); });
      igDots.appendChild(dot);
    });
    igSec.classList.remove("hidden");

    var cards = igTrack.children;
    // vai até o vídeo n (alinhado à esquerda; o navegador limita no fim)
    function igVaiPara(n) {
      var c = cards[n]; if (!c) return;
      var alvo = c.offsetLeft - cards[0].offsetLeft;
      igTrack.scrollTo({ left: Math.max(0, alvo), behavior: "smooth" });
    }
    function igFim() { return igTrack.scrollLeft >= igTrack.scrollWidth - igTrack.clientWidth - 6; }
    function igAtual() {
      if (igFim()) return cards.length - 1;
      var x = igTrack.scrollLeft + cards[0].offsetLeft, idx = 0, best = 1e9;
      Array.prototype.forEach.call(cards, function (c, k) { var d = Math.abs(c.offsetLeft - x); if (d < best) { best = d; idx = k; } });
      return idx;
    }
    function igUpdate() {
      var cabe = igTrack.scrollWidth <= igTrack.clientWidth + 4;
      igTrack.classList.toggle("centro", cabe);
      $("ig-prev").classList.toggle("hidden", cabe); $("ig-next").classList.toggle("hidden", cabe);
      igDots.classList.toggle("hidden", cabe); $("ig-dica").classList.toggle("hidden", cabe);
      var a = igAtual();
      Array.prototype.forEach.call(igDots.children, function (b, k) { b.classList.toggle("on", k === a); });
    }
    // setas: um vídeo por clique; no fim volta ao primeiro (e vice-versa)
    function igIr(passo) {
      if (passo > 0 && igFim()) return igVaiPara(0);
      if (passo < 0 && igTrack.scrollLeft <= 6) return igVaiPara(cards.length - 1);
      // primeiro vídeo que começa dentro da área visível
      var esq = 0; while (esq < cards.length - 1 && cards[esq].offsetLeft - cards[0].offsetLeft < igTrack.scrollLeft - 6) esq++;
      igVaiPara(Math.max(0, Math.min(cards.length - 1, esq + passo)));
    }
    $("ig-prev").addEventListener("click", function () { igIr(-1); });
    $("ig-next").addEventListener("click", function () { igIr(1); });
    igTrack.addEventListener("scroll", function () { requestAnimationFrame(igUpdate); }, { passive: true });
    igTrack.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") igIr(1); if (e.key === "ArrowLeft") igIr(-1); });
    window.addEventListener("resize", igUpdate);
    igUpdate();

    // Carrega o player do Instagram só quando a seção chega perto da tela
    var igCarregou = false;
    function igCarrega() {
      if (igCarregou) return; igCarregou = true;
      var s = document.createElement("script"); s.async = true; s.src = "https://www.instagram.com/embed.js";
      s.onload = function () { if (window.instgrm) window.instgrm.Embeds.process(); setTimeout(igUpdate, 1500); };
      document.body.appendChild(s);
    }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { igCarrega(); o.disconnect(); } }, { rootMargin: "600px" }).observe(igSec);
    else igCarrega();
  }
})();

/* Botão de site indisponível (ex.: Instituto Cacho Natural): mostra uma mensagem de erro em vez de abrir uma página */
(function () {
  var caixa = null;
  function fecha() { if (caixa) caixa.classList.remove("aberto"); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-site-erro]");
    if (!b) return;
    e.preventDefault();
    var nome = b.getAttribute("data-site-erro");
    if (!caixa) {
      caixa = document.createElement("div");
      caixa.className = "erro-site"; caixa.setAttribute("role", "alertdialog"); caixa.setAttribute("aria-modal", "true"); caixa.setAttribute("aria-labelledby", "erro-site-titulo");
      caixa.innerHTML = '<div class="erro-site-fundo" data-erro-fecha></div><div class="erro-site-card">' +
        '<span class="erro-site-ico" aria-hidden="true">!</span>' +
        '<h3 id="erro-site-titulo">Site indisponível</h3><p></p>' +
        '<button type="button" class="cf-btn" data-erro-fecha>Entendi</button></div>';
      document.body.appendChild(caixa);
      caixa.addEventListener("click", function (ev) { if (ev.target.closest("[data-erro-fecha]")) fecha(); });
      document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fecha(); });
    }
    caixa.querySelector("p").textContent = "Não foi possível abrir o site do " + nome + ". Ele está indisponível no momento.";
    caixa.classList.add("aberto");
    setTimeout(function () { caixa.querySelector("button").focus(); }, 50);
    window.xbTrack && window.xbTrack("clique_site_marca", { marca: nome, resultado: "indisponivel" });
  });
})();
