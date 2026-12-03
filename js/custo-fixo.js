/* Calculadora de Custo Fixo XBEAUTY
   Cadastro -> código por e-mail (Supabase Auth) -> calculadora -> resultado.
   Os contatos ficam na tabela "leads" do Supabase (config.js: supabaseUrl / supabaseAnonKey). */
(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var $ = function (id) { return document.getElementById(id); };
  var LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var TEM_BANCO = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  // só no computador (127.0.0.1) sem banco ou com ?teste=1: código de teste 123456, nada vai para o Supabase
  var TESTE = LOCAL && (!TEM_BANCO || /[?&]teste=1/.test(location.search));
  var SESSAO_KEY = "xb_cf_sessao", DIA = 24 * 60 * 60 * 1000;
  var sb = null, dados = {}, reenvios = 0, timerReenvio = null;
  var modoEntrar = false;      // true = "já usei: entrar só com o e-mail"
  var ultimoCalculo = null;    // o que vai para o banco ao salvar
  var TESTE_LEAD = "xb_cf_teste_lead";

  // ---------- custos pré-estabelecidos ----------
  var BLOCOS = [
    { id: "estrutura", nome: "Estrutura física e imóvel", itens: [
      "Aluguel do imóvel", "Condomínio / taxa de galeria ou shopping", ["IPTU", "Valor mensal ou o anual dividido por 12."],
      "Seguro do imóvel / incêndio / responsabilidade civil", ["Fundo de promoção / taxa de lixo ou alvará", "Valor por mês (o anual dividido por 12)."]] },
    { id: "utilidades", nome: "Utilidades e manutenção do espaço", itens: [
      ["Energia elétrica", "Média mensal."], ["Água e esgoto", "Média mensal."], "Internet e telefonia fixa/móvel do salão",
      "Gás / aquecimento de lavatórios", "Manutenção preventiva (ar-condicionado, elétrica, hidráulica)",
      "Produtos de limpeza, higiene e descartáveis do espaço", "Copa e recepção (café, água, chás, mimos para clientes)"] },
    { id: "equipe", nome: "Equipe fixa e gestão (CLT / pró-labore)", itens: [
      ["Salários da equipe fixa (recepção, gerência, limpeza, auxiliares fixos)", "Some o salário BRUTO (antes dos descontos) de todos os funcionários fixos.", "salarios"],
      ["Encargos trabalhistas mensais (FGTS, INSS patronal, provisão de férias e 13º)", "Calculado sozinho a partir dos salários e do pró-labore.", "encargos"],
      "Benefícios fixos (vale-transporte, vale-alimentação/refeição)",
      ["Pró-labore da(o) proprietária(o)", "Não pode ser R$ 0: o seu trabalho também tem um custo. Coloque quanto você retira (ou deveria retirar) por mês.", "prolabore"]] },
    { id: "sistemas", nome: "Sistemas, assessorias e serviços", itens: [
      "Sistema de gestão e agendamento", "Honorários de contabilidade", "Assessoria jurídica / contratos / blindagem mensal",
      "Aluguel ou mensalidade fixa de maquininhas e tarifas bancárias", "Segurança, alarme, câmeras ou monitoramento",
      "Assinaturas fixas (música/TV, Canva, nuvem, CRM)"] },
    { id: "marketing", nome: "Marketing e aquisição (verba fixa)", itens: [
      "Agência de marketing / gestão de tráfego ou social media", "Verba mensal fixa de anúncios pagos (Meta Ads / Google Ads)",
      "Hospedagem, domínio e manutenção do site", "Produção recorrente de fotos/vídeos ou materiais gráficos"] },
    { id: "financeiro", nome: "Compromissos financeiros e outros", itens: [
      "Parcelas de empréstimos, capital de giro ou financiamentos", "Parcelas de reforma, móveis ou equipamentos do salão",
      "Reserva mensal para depreciação/troca de equipamentos"], livre: true }
  ];

  // ---------- utilidades ----------
  var brl = function (v) { return (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };
  function centavos(txt) { var d = String(txt || "").replace(/\D/g, "").slice(0, 11); return d ? parseInt(d, 10) : 0; }
  function mascaraDinheiro(el) {
    el.addEventListener("input", function () { var c = centavos(el.value); el.value = c ? brl(c / 100) : ""; atualizaTotal(); });
  }
  function mascaraWhats(v) {
    var d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }
  var DESCARTAVEIS = ["mailinator.com", "10minutemail.com", "guerrillamail.com", "tempmail.com", "temp-mail.org", "yopmail.com", "trashmail.com", "getnada.com", "sharklasers.com", "throwawaymail.com", "dispostable.com", "maildrop.cc", "fakeinbox.com", "mintemail.com", "emailondeck.com", "mohmal.com", "tempmailo.com", "tempr.email", "discard.email", "mailnesia.com", "spamgourmet.com", "mytemp.email", "burnermail.io", "moakt.com", "emailfake.com", "inboxkitten.com", "tmail.ws", "tmpmail.org", "tmpmail.net", "1secmail.com", "linshiyouxiang.net", "grr.la", "spam4.me"];
  function emailOk(e) {
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)) return "Confira o e-mail: o formato não parece válido.";
    var dom = e.split("@")[1].toLowerCase();
    if (DESCARTAVEIS.some(function (d) { return dom === d || dom.endsWith("." + d); })) return "Use o seu e-mail pessoal (e-mails temporários não são aceitos).";
    return "";
  }
  function passo(n) {
    [1, 2, 3].forEach(function (k) { $("cf-etapa" + k).classList.toggle("hidden", k !== n); });
    Array.prototype.forEach.call($("cf-passos").children, function (li) { var p = +li.getAttribute("data-p"); li.classList.toggle("on", p <= n); li.classList.toggle("feito", p < n); });
    $("cf-sticky").classList.toggle("hidden", n !== 3);
  }
  function erro(n, msg) { $("cf-erro" + n).textContent = msg || ""; }
  function ocupado(btn, sim, txt) { btn.disabled = sim; if (txt) btn.textContent = txt; }

  // ---------- banco (Supabase) ----------
  function carregaBanco() {
    return new Promise(function (ok, falha) {
      if (sb) return ok(sb);
      if (!TEM_BANCO) return ok(null);
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
      s.onload = function () { sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, storageKey: "xb_cf_auth" } }); ok(sb); };
      s.onerror = function () { falha(new Error("Não foi possível conectar. Verifique sua internet e tente de novo.")); };
      document.head.appendChild(s);
    });
  }
  function traduz(e) {
    var m = (e && e.message) || "";
    if (/signups not allowed|user not found/i.test(m)) return "Não encontramos cadastro com esse e-mail. Confira o e-mail ou faça o cadastro completo.";
    if (/rate|seconds|security purposes/i.test(m)) return "Aguarde um minuto antes de pedir outro código.";
    if (/expired|invalid|token/i.test(m)) return "Código inválido ou vencido. Confira os 6 números ou peça um novo.";
    if (/fetch|network/i.test(m)) return "Sem conexão. Verifique sua internet e tente de novo.";
    return "Não deu certo agora. Tente de novo em instantes.";
  }
  function enviaCodigo() {
    if (TESTE) { console.info("[teste] código de liberação: 123456"); return Promise.resolve(); }
    return carregaBanco().then(function (c) {
      if (!c) throw new Error("A calculadora está em manutenção. Fale com a XBEAUTY pelo WhatsApp.");
      var op = modoEntrar ? { shouldCreateUser: false } : { shouldCreateUser: true, data: { nome: dados.nome, estabelecimento: dados.estabelecimento, whatsapp: dados.whatsapp } };
      return c.auth.signInWithOtp({ email: dados.email, options: op })
        .then(function (r) { if (r.error) throw r.error; });
    });
  }
  function validaCodigo(cod) {
    if (TESTE) return cod === "123456" ? Promise.resolve() : Promise.reject(new Error("invalid token"));
    return carregaBanco().then(function (c) { return c.auth.verifyOtp({ email: dados.email, token: cod, type: "email" }); })
      .then(function (r) { if (r.error) throw r.error; });
  }
  // grava (ou atualiza) a linha da profissional. Com "estrito", devolve erro em vez de engolir.
  function salvaLead(extra, estrito) {
    if (TESTE) {
      var velho = {}; try { velho = JSON.parse(localStorage.getItem(TESTE_LEAD) || "{}"); } catch (e) {}
      var l = Object.assign(velho, dados, { lgpd: true, atualizado_em: new Date().toISOString() }, extra || {});
      try { localStorage.setItem(TESTE_LEAD, JSON.stringify(l)); } catch (e) {}
      console.info("[teste] lead salvo", l); return Promise.resolve();
    }
    var p = carregaBanco().then(function (c) {
      return c.auth.getUser().then(function (u) {
        if (!u.data || !u.data.user) throw new Error("sessão expirada");
        var linha = Object.assign({ user_id: u.data.user.id, nome: dados.nome, estabelecimento: dados.estabelecimento, email: dados.email, whatsapp: dados.whatsapp, lgpd: true, atualizado_em: new Date().toISOString() }, extra || {});
        return c.from("leads").upsert(linha, { onConflict: "user_id" }).then(function (r) { if (r.error) throw r.error; });
      });
    });
    return estrito ? p : p.catch(function (e) { console.warn("lead", e); });
  }
  // lê a linha salva da profissional (para quem volta)
  function buscaLead() {
    if (TESTE) { var l = null; try { l = JSON.parse(localStorage.getItem(TESTE_LEAD) || "null"); } catch (e) {} return Promise.resolve(l && l.email === dados.email ? l : null); }
    return carregaBanco().then(function (c) {
      return c.auth.getUser().then(function (u) {
        if (!u.data || !u.data.user) return null;
        return c.from("leads").select("*").eq("user_id", u.data.user.id).maybeSingle().then(function (r) { return r.data || null; });
      });
    }).catch(function () { return null; });
  }

  // ---------- etapa 1 ----------
  var form = $("cf-form");
  form.whatsapp.addEventListener("input", function () { form.whatsapp.value = mascaraWhats(form.whatsapp.value); });
  function trocaModo(entrar) {
    modoEntrar = entrar; erro(1);
    Array.prototype.forEach.call(document.querySelectorAll(".cf-so-novo"), function (el) { el.classList.toggle("hidden", entrar); });
    $("cf-titulo1").textContent = entrar ? "Entrar com o seu e-mail" : "Libere sua calculadora";
    $("cf-sub1").textContent = entrar ? "Digite o e-mail que você usou no cadastro. Enviamos um código de 6 dígitos para abrir o seu cálculo salvo." : "Preencha seus dados. Enviamos um código de 6 dígitos para o seu e-mail para liberar a ferramenta.";
    $("cf-modo-txt").textContent = entrar ? "Primeira vez por aqui?" : "Já usou a calculadora e salvou o seu cálculo?";
    $("cf-modo").textContent = entrar ? "Fazer o cadastro completo" : "Entrar só com o e-mail";
    form.email.focus();
  }
  $("cf-modo").addEventListener("click", function () { trocaModo(!modoEntrar); });
  form.addEventListener("submit", function (ev) {
    ev.preventDefault(); erro(1);
    var nome = form.nome.value.trim(), est = form.estabelecimento.value.trim(), email = form.email.value.trim().toLowerCase(), w = form.whatsapp.value.replace(/\D/g, "");
    var eErr;
    if (modoEntrar) {
      eErr = emailOk(email); if (eErr) return erro(1, eErr);
      dados = { email: email };
    } else {
      if (nome.split(/\s+/).length < 2) return erro(1, "Escreva o seu nome completo (nome e sobrenome).");
      if (est.length < 2) return erro(1, "Escreva o nome do seu estabelecimento.");
      eErr = emailOk(email); if (eErr) return erro(1, eErr);
      if (!/^[1-9]{2}9?\d{8}$/.test(w)) return erro(1, "Confira o WhatsApp: DDD + número, como (21) 99999-9999.");
      if (!form.lgpd.checked) return erro(1, "Para continuar, marque a autorização de uso dos dados (LGPD).");
      dados = { nome: nome, estabelecimento: est, email: email, whatsapp: mascaraWhats(w) };
    }
    var btn = $("cf-enviar"); ocupado(btn, true, "Enviando código...");
    enviaCodigo().then(function () {
      try { sessionStorage.setItem("xb_cf_dados", JSON.stringify(dados)); } catch (e) {}
      $("cf-email-mostra").textContent = email; reenvios = 0; contaReenvio(); passo(2);
      setTimeout(function () { $("cf-codigo").focus(); }, 100);
    }).catch(function (e) { erro(1, e.message && /manutenção/.test(e.message) ? e.message : traduz(e)); })
      .then(function () { ocupado(btn, false, "Receber código de liberação"); });
  });

  // ---------- etapa 2 ----------
  var cod = $("cf-codigo");
  cod.addEventListener("input", function () { cod.value = cod.value.replace(/\D/g, "").slice(0, 6); if (cod.value.length === 6) $("cf-form2").requestSubmit ? $("cf-form2").requestSubmit() : null; });
  $("cf-form2").addEventListener("submit", function (ev) {
    ev.preventDefault(); erro(2);
    if (cod.value.length !== 6) return erro(2, "O código tem 6 números.");
    var btn = $("cf-validar"); ocupado(btn, true, "Conferindo...");
    validaCodigo(cod.value).then(buscaLead).then(function (linha) {
      if (linha) {
        // quem volta: usa os dados do cadastro; quem se cadastrou de novo atualiza nome/salão/WhatsApp
        if (modoEntrar) dados = { nome: linha.nome || "", estabelecimento: linha.estabelecimento || "", email: dados.email, whatsapp: linha.whatsapp || "" };
        else salvaLead();
      } else if (modoEntrar) {
        throw new Error("Não encontramos cadastro com esse e-mail. Faça o cadastro completo.");
      } else {
        salvaLead({ status: "Lead Verificado — Calculadora Custo Fixo (Iniciou)" });
        window.xbTrack && window.xbTrack("generate_lead", { origem: "calculadora_custo_fixo" }); 
      }
      try { localStorage.setItem(SESSAO_KEY, JSON.stringify({ t: Date.now(), dados: dados })); } catch (e) {}
      abreCalculadora(linha);
    }).catch(function (e) { erro(2, /cadastro/.test(e.message || "") ? e.message : traduz(e)); cod.select(); })
      .then(function () { ocupado(btn, false, "Liberar calculadora"); });
  });
  function contaReenvio() {
    var b = $("cf-reenviar"), s = 60; clearInterval(timerReenvio);
    if (reenvios >= 3) { b.disabled = true; b.textContent = "Limite de reenvios atingido"; return; }
    b.disabled = true; b.textContent = "Reenviar código em " + s + "s";
    timerReenvio = setInterval(function () {
      s--; if (s > 0) { b.textContent = "Reenviar código em " + s + "s"; return; }
      clearInterval(timerReenvio); b.disabled = false; b.textContent = "Reenviar código (" + (3 - reenvios) + " restantes)";
    }, 1000);
  }
  $("cf-reenviar").addEventListener("click", function () {
    if (reenvios >= 3) return; erro(2); reenvios++;
    enviaCodigo().then(function () { erro(2, ""); contaReenvio(); }).catch(function (e) { erro(2, traduz(e)); contaReenvio(); });
  });
  $("cf-trocar").addEventListener("click", function () { clearInterval(timerReenvio); passo(1); form.email.focus(); });

  // ---------- etapa 3: calculadora ----------
  var campos = []; // {bloco, nome, el}
  function montaBlocos() {
    var box = $("cf-blocos"); if (box.children.length) return;
    BLOCOS.forEach(function (b, i) {
      var d = document.createElement("details"); d.className = "cf-bloco"; if (i === 0) d.open = true;
      d.innerHTML = '<summary><span class="cf-bnum">' + (i + 1) + '</span><span class="cf-bnome"></span><span class="cf-bsub">R$ 0,00</span></summary><div class="cf-itens"></div>';
      d.querySelector(".cf-bnome").textContent = b.nome;
      var itens = d.querySelector(".cf-itens");
      b.itens.forEach(function (it) {
        var nome = Array.isArray(it) ? it[0] : it, dica = Array.isArray(it) ? it[1] : "", tipo = Array.isArray(it) ? it[2] : "";
        var l = document.createElement("div"); l.className = "cf-item" + (tipo ? " cf-" + tipo : "");
        l.innerHTML = '<span class="cf-inome"></span><div class="cf-linha"><input inputmode="numeric" placeholder="R$ 0,00" autocomplete="off" /><label class="cf-zero"><input type="checkbox" /><span>Não tenho</span></label></div>' + (dica ? '<small></small>' : "");
        l.querySelector(".cf-inome").textContent = nome; if (dica) l.querySelector("small").textContent = dica;
        var inp = l.querySelector(".cf-linha > input"); mascaraDinheiro(inp); inp.setAttribute("aria-label", nome);
        var zero = l.querySelector(".cf-zero input");
        var cz = { bloco: b.id, nome: nome, el: inp, tipo: tipo, zero: zero, box: l };
        zero.addEventListener("change", function () { marcaZero(cz, zero.checked); atualizaTotal(); });
        inp.addEventListener("input", function () { if (centavos(inp.value) && zero.checked) marcaZero(cz, false); });
        campos.push(cz); itens.appendChild(l);
      });
      if (b.livre) {
        var add = document.createElement("button"); add.type = "button"; add.className = "cf-add"; add.textContent = "+ Adicionar outro custo fixo";
        add.addEventListener("click", function () {
          var l = document.createElement("div"); l.className = "cf-item cf-livre";
          l.innerHTML = '<input class="cf-livre-nome" placeholder="Nome do custo" maxlength="60" /><input inputmode="numeric" placeholder="R$ 0,00" autocomplete="off" /><button type="button" aria-label="Remover">×</button>';
          var v = l.querySelectorAll("input")[1]; mascaraDinheiro(v);
          var c = { bloco: b.id, nome: "", el: v, livre: l.querySelector(".cf-livre-nome") }; campos.push(c);
          l.querySelector("button").addEventListener("click", function () { campos.splice(campos.indexOf(c), 1); l.remove(); atualizaTotal(); });
          itens.insertBefore(l, add); l.querySelector("input").focus();
        });
        itens.appendChild(add);
      }
      box.appendChild(d);
    });
    ["cf-dias", "cf-cadeiras", "cf-profissionais", "cf-horas"].forEach(function (id) { $(id).addEventListener("input", atualizaTotal); });
    ligaEncargos();
  }
  // ---------- encargos automáticos (regra da XBEAUTY) ----------
  // FGTS 8% do salário bruto + INSS 11% do pró-labore + férias (salário ÷ 12)
  // + adicional de 1/3 sobre as férias + 13º (salário ÷ 12)
  function campoTipo(t) { for (var i = 0; i < campos.length; i++) if (campos[i].tipo === t) return campos[i]; return null; }
  function ligaEncargos() {
    var e = campoTipo("encargos"); if (!e) return;
    e.el.readOnly = true; e.manual = false;
    e.detalhe = e.box.querySelector("small");
    var bt = document.createElement("button"); bt.type = "button"; bt.className = "cf-mini"; e.botao = bt;
    e.box.appendChild(bt);
    bt.addEventListener("click", function () { modoEncargos(!e.manual); if (e.manual) e.el.focus(); });
    ["salarios", "prolabore"].forEach(function (t) { var c = campoTipo(t); if (c) c.el.addEventListener("input", function () { calcEncargos(); atualizaTotal(); }); });
    e.zero.addEventListener("change", function () { if (e.zero.checked && !e.manual) modoEncargos(true); });
    modoEncargos(false);
  }
  function modoEncargos(manual) {
    var e = campoTipo("encargos"); if (!e) return;
    e.manual = manual; e.el.readOnly = !manual; e.box.classList.toggle("cf-auto", !manual);
    e.botao.textContent = manual ? "Voltar ao cálculo automático" : "Editar o valor manualmente";
    if (!manual) { if (e.zero.checked) marcaZero(e, false); calcEncargos(); }
    else e.detalhe.textContent = "Valor digitado por você.";
    atualizaTotal();
  }
  function calcEncargos() {
    var e = campoTipo("encargos"), s = campoTipo("salarios"), p = campoTipo("prolabore");
    if (!e || e.manual) return;
    var S = s ? centavos(s.el.value) / 100 : 0, P = p ? centavos(p.el.value) / 100 : 0;
    var fgts = S * 0.08, inssPro = P * 0.11, ferias = S / 12, terco = ferias / 3, dec = S / 12;
    var tot = Math.round((fgts + inssPro + ferias + terco + dec) * 100) / 100;
    e.el.value = tot ? brl(tot) : "";
    e.detalhe.textContent = tot
      ? "Calculado: FGTS 8% " + brl(fgts) + " + INSS do pró-labore 11% " + brl(inssPro) + " + férias (÷12) " + brl(ferias) + " + 1/3 de férias " + brl(terco) + " + 13º (÷12) " + brl(dec) + "."
      : "Calculado sozinho a partir dos salários e do pró-labore. Preencha esses dois campos.";
  }
  function marcaZero(c, sim) {
    c.zero.checked = sim; c.box.classList.toggle("zerado", sim);
    if (sim) { c.el.value = ""; c.el.placeholder = "R$ 0,00 · não tenho"; } else c.el.placeholder = "R$ 0,00";
  }
  function novoLivre(nome, valorCent) {
    var add = document.querySelector(".cf-add"); add.click();
    var c = campos[campos.length - 1]; c.livre.value = nome || ""; c.el.value = valorCent ? brl(valorCent / 100) : "";
  }
  // preenche a calculadora com o cálculo salvo no cadastro
  function preencheSalvo(calc) {
    if (!calc) return false;
    var itens = calc.itens || {};
    var zerados = calc.zerados || [];
    campos.forEach(function (c) { if (!c.livre) { var k = c.bloco + "|" + c.nome, v = itens[k]; c.el.value = v ? brl(v / 100) : ""; marcaZero(c, !v && zerados.indexOf(k) >= 0); } });
    (calc.livres || []).forEach(function (l) { novoLivre(l[0], l[1]); });
    if (campoTipo("encargos")) { var vEnc = campoTipo("encargos").el.value, zEnc = campoTipo("encargos").zero.checked; modoEncargos(!!calc.encargosManual); if (calc.encargosManual) { campoTipo("encargos").el.value = vEnc; marcaZero(campoTipo("encargos"), zEnc); } }
    $("cf-dias").value = calc.dias || ""; $("cf-cadeiras").value = calc.cadeiras || "";
    $("cf-profissionais").value = calc.profissionais || ""; $("cf-horas").value = calc.horas || "";
    atualizaTotal(); return true;
  }
  function snapshot() {
    var itens = {}, livres = [], zerados = [];
    campos.forEach(function (c) {
      var v = centavos(c.el.value);
      if (c.livre) { if (v || c.livre.value.trim()) livres.push([c.livre.value.trim(), v]); }
      else if (v) itens[c.bloco + "|" + c.nome] = v;
      else if (c.zero && c.zero.checked) zerados.push(c.bloco + "|" + c.nome);
    });
    var enc = campoTipo("encargos");
    return { v: 1, itens: itens, livres: livres, zerados: zerados, encargosManual: !!(enc && enc.manual), dias: +$("cf-dias").value || null, cadeiras: +$("cf-cadeiras").value || null, profissionais: +$("cf-profissionais").value || null, horas: +$("cf-horas").value || null };
  }
  function somas() {
    var porBloco = {}, total = 0;
    BLOCOS.forEach(function (b) { porBloco[b.id] = 0; });
    campos.forEach(function (c) { var v = centavos(c.el.value) / 100; porBloco[c.bloco] += v; total += v; });
    return { porBloco: porBloco, total: total };
  }
  function atualizaTotal() {
    var s = somas();
    $("cf-parcial").textContent = brl(s.total);
    Array.prototype.forEach.call(document.querySelectorAll(".cf-bloco"), function (d, i) { d.querySelector(".cf-bsub").textContent = brl(s.porBloco[BLOCOS[i].id]); });
    var extras = ["cf-dias", "cf-cadeiras", "cf-profissionais", "cf-horas"];
    // progresso = itens respondidos (com valor ou marcados "Não tenho") + os 4 dados do final
    var fixos = campos.filter(function (c) { return !c.livre; });
    var resp = fixos.filter(function (c) { return centavos(c.el.value) || (c.zero && c.zero.checked) || (c.tipo === "encargos" && !c.manual); }).length;
    var feitos = resp + extras.filter(function (id) { return $(id).value; }).length;
    $("cf-barra").style.width = Math.round(feitos / (fixos.length + extras.length) * 100) + "%";
    // em cada bloco: quantos itens ainda sem resposta
    Array.prototype.forEach.call(document.querySelectorAll(".cf-bloco"), function (d, i) {
      var falta = fixos.filter(function (c) { return c.bloco === BLOCOS[i].id && !centavos(c.el.value) && !(c.zero && c.zero.checked) && !(c.tipo === "encargos" && !c.manual); }).length;
      d.classList.toggle("completo", !falta);
    });
    var sv = $("r-salvar"); if (sv && sv.classList.contains("salvo")) { sv.classList.remove("salvo"); sv.textContent = "Salvar alterações no meu cadastro"; $("r-salvo").textContent = ""; }
  }
  function abreCalculadora(linha) {
    var jaMontada = campos.length > 0;
    montaBlocos(); passo(3);
    var achou = !jaMontada && linha && preencheSalvo(linha.calculo);
    atualizaTotal();
    $("cf-ola").textContent = dados.nome ? "Olá, " + dados.nome.split(" ")[0] + "!" : "";
    if (achou) {
      var quando = linha.atualizado_em ? new Date(linha.atualizado_em).toLocaleDateString("pt-BR") : "";
      $("cf-ola").textContent += " Carregamos o seu cálculo salvo" + (quando ? " em " + quando : "") + ".";
    }
    try { sessionStorage.removeItem("xb_cf_dados"); } catch (e) {}
    window.scrollTo({ top: $("cf-passos").getBoundingClientRect().top + window.scrollY - 100, behavior: "smooth" });
  }

  $("cf-calc").addEventListener("submit", function (ev) {
    ev.preventDefault(); erro(3);
    var s = somas(), dias = parseInt($("cf-dias").value, 10), cad = parseInt($("cf-cadeiras").value, 10);
    if (!s.total) return erro(3, "Preencha pelo menos um custo fixo para calcular.");
    if (!(dias >= 1 && dias <= 31)) { $("cf-dias").focus(); return erro(3, "Informe quantos dias por mês o salão abre (de 1 a 31)."); }
    if (!(cad >= 1)) { $("cf-cadeiras").focus(); return erro(3, "Informe quantas cadeiras ou estações de atendimento existem."); }
    var prof = parseInt($("cf-profissionais").value, 10), horas = parseFloat(String($("cf-horas").value).replace(",", "."));
    if (!(prof >= 1)) { $("cf-profissionais").focus(); return erro(3, "Informe quantos profissionais atendem no salão."); }
    if (!(horas >= 1 && horas <= 24)) { $("cf-horas").focus(); return erro(3, "Informe quantas horas por dia o salão fica aberto (de 1 a 24)."); }
    var pro = campos.filter(function (c) { return c.tipo === "prolabore"; }).reduce(function (a, c) { return a + centavos(c.el.value); }, 0);
    // cadeira só gera receita com alguém atendendo: as horas do mês são divididas pelas cadeiras em uso
    var emUso = Math.min(cad, prof), horasMes = dias * horas;
    var r = { total: s.total, dia: s.total / dias, cadeira: s.total / cad, ano: s.total * 12, hora: s.total / (horasMes * emUso), horaCheia: s.total / (horasMes * cad) };
    $("r-total").textContent = brl(r.total); $("r-dia").textContent = brl(r.dia); $("r-cadeira").textContent = brl(r.cadeira); $("r-ano").textContent = brl(r.ano);
    $("r-hora").textContent = brl(r.hora);
    var nHoras = horas.toLocaleString("pt-BR");
    $("r-hora-txt").textContent = "É quanto cada hora de uma cadeira em atendimento custa para o salão, antes de qualquer produto ou comissão. Conta: " + brl(r.total) + " ÷ (" + dias + " dias × " + nHoras + " h × " + emUso + (emUso === 1 ? " cadeira em uso" : " cadeiras em uso") + ").";
    $("r-hora-prox").textContent = brl(r.hora) + " por hora";

    // gráfico
    var g = $("r-grafico"); g.innerHTML = "";
    var maior = BLOCOS.reduce(function (m, b) { return s.porBloco[b.id] > s.porBloco[m.id] ? b : m; }, BLOCOS[0]);
    BLOCOS.slice().sort(function (a, b) { return s.porBloco[b.id] - s.porBloco[a.id]; }).forEach(function (b) {
      var p = s.porBloco[b.id] / s.total * 100;
      var li = document.createElement("div"); li.className = "cf-barra-linha" + (b === maior ? " maior" : "");
      li.innerHTML = '<div class="cf-barra-topo"><span></span><b></b></div><div class="cf-barra-trilho"><i></i></div>';
      li.querySelector("span").textContent = b.nome + (b === maior ? " — maior peso" : "");
      li.querySelector("b").textContent = p.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "% · " + brl(s.porBloco[b.id]);
      g.appendChild(li); requestAnimationFrame(function () { li.querySelector("i").style.width = Math.max(p, p > 0 ? 1.5 : 0) + "%"; });
    });

    // alertas
    var al = [];
    if (!pro) al.push(["Pró-labore zerado: seu custo fixo está mascarado", "Sem pró-labore, o seu trabalho não entra na conta. Misturar as finanças pessoais com o caixa do salão gera uma falsa sensação de lucro."]);
    if (!s.porBloco.marketing) al.push(["Marketing zerado: dependência de indicação", "Sem verba fixa de marketing, a agenda depende só de indicação. Isso aumenta o risco de horários ociosos nos meses fracos."]);
    if (prof < cad) al.push([(cad - prof) + (cad - prof === 1 ? " cadeira parada" : " cadeiras paradas") + ": a hora fica mais cara",
      "O salão tem " + cad + " cadeiras e " + prof + (prof === 1 ? " profissional" : " profissionais") + ". O custo das cadeiras vazias é pago pelas que trabalham: com todas ocupadas, a hora de cada cadeira cairia de " + brl(r.hora) + " para " + brl(r.horaCheia) + "."]);
    if ((s.porBloco.estrutura + s.porBloco.equipe) / s.total > 0.65) al.push(["Estrutura + equipe fixa acima de 65% do total", "Seu custo está rígido: fica difícil reduzir despesas quando o movimento cai. Vale revisar a precificação e a margem de contribuição de cada serviço."]);
    $("r-alertas").innerHTML = al.map(function (a) { return '<div class="cf-alerta"><b></b><p></p></div>'; }).join("");
    Array.prototype.forEach.call($("r-alertas").children, function (el, i) { el.querySelector("b").textContent = al[i][0]; el.querySelector("p").textContent = al[i][1]; });

    // WhatsApp com o resumo
    var msg = "Olá! Sou " + dados.nome + ", do " + dados.estabelecimento + ". Usei a Calculadora de Custo Fixo da XBEAUTY:\n" +
      "• Custo fixo mensal: " + brl(r.total) + "\n• Custo por dia de porta aberta: " + brl(r.dia) + " (" + dias + " dias)\n• Custo por cadeira: " + brl(r.cadeira) + " (" + cad + " cadeiras)\n• Custo da hora de cada cadeira: " + brl(r.hora) + " (" + prof + " profissionais, " + nHoras + " h por dia)\n" +
      "• Maior peso: " + maior.nome + "\nQuero aprofundar meus números no Diagnóstico X.";
    $("r-whats").href = "https://wa.me/" + (CFG.whatsapp || "5521996876205") + "?text=" + encodeURIComponent(msg);

    $("cf-resultado").classList.remove("hidden");
    $("cf-resultado").scrollIntoView({ behavior: "smooth", block: "start" });

    var custos = {}; campos.forEach(function (c) { var v = centavos(c.el.value) / 100; if (v) custos[c.bloco + " | " + (c.livre ? (c.livre.value.trim() || "Outro custo") : c.nome)] = v; });
    var cent = function (v) { return Math.round(v * 100) / 100; };
    ultimoCalculo = { status: "Lead Verificado — Calculadora Custo Fixo (Concluiu)", custos: custos, por_bloco: s.porBloco, total_mensal: cent(r.total), dias_abertos: dias, cadeiras: cad,
      profissionais: prof, horas_dia: horas, custo_hora_cadeira: cent(r.hora), calculo: snapshot() };
    salvaLead(ultimoCalculo); // registro automático do resultado (para a XBEAUTY)
    window.xbTrack && window.xbTrack("calculo_custo_fixo", { cadeiras: cad, profissionais: prof }); 
    // a próxima calculadora lê estes números (mesmo navegador)
    try { localStorage.setItem("xb_custo_fixo", JSON.stringify({ t: Date.now(), total_mensal: ultimoCalculo.total_mensal, custo_hora_cadeira: ultimoCalculo.custo_hora_cadeira, dias: dias, horas_dia: horas, cadeiras: cad, profissionais: prof })); } catch (e) {}
    var sv = $("r-salvar"); sv.classList.remove("salvo"); sv.disabled = false; sv.textContent = "Salvar no meu cadastro"; $("r-salvo").textContent = "";
  });
  $("r-salvar").addEventListener("click", function () {
    var b = this; if (!ultimoCalculo) return;
    ocupado(b, true, "Salvando..."); $("r-salvo").classList.remove("erro"); $("r-salvo").textContent = "";
    salvaLead(Object.assign({}, ultimoCalculo, { calculo: snapshot() }), true).then(function () {
      b.classList.add("salvo"); ocupado(b, false, "✓ Salvo no seu cadastro");
      $("r-salvo").textContent = "Pronto! Para voltar, entre nesta página com o e-mail " + dados.email + " (opção “Entrar só com o e-mail”).";
    }).catch(function (e) {
      ocupado(b, false, "Salvar no meu cadastro"); $("r-salvo").classList.add("erro");
      $("r-salvo").textContent = /sess/.test(e.message || "") ? "Sua sessão expirou. Recarregue a página e entre de novo com o seu e-mail para salvar." : "Não deu para salvar agora. Confira a internet e tente de novo.";
    });
  });
  // próxima calculadora: só aparece quando o endereço estiver no config.js (calcPrecificacao)
  if (CFG.calcPrecificacao) { $("r-proxima").href = CFG.calcPrecificacao; $("r-proxima").classList.remove("hidden"); $("r-proxima-breve").classList.add("hidden"); }
  $("r-imprimir").addEventListener("click", function () { window.print(); });

  // a barra do total some quando o botão "Calcular" ou o resultado aparecem (não cobre nada)
  if ("IntersectionObserver" in window) {
    var visiveis = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); });
      $("cf-sticky").classList.toggle("escondida", visiveis.size > 0);
    });
    io.observe(document.querySelector("#cf-calc button[type=submit]")); io.observe($("cf-resultado")); io.observe(document.querySelector("footer") || document.body);
  }

  // ---------- volta com sessão válida (24 h) ----------
  (function inicio() {
    var salvo = null; try { salvo = JSON.parse(localStorage.getItem(SESSAO_KEY) || "null"); } catch (e) {}
    if (salvo && Date.now() - salvo.t < DIA && salvo.dados) {
      dados = salvo.dados;
      if (TESTE) return buscaLead().then(abreCalculadora);
      carregaBanco().then(function (c) { return c && c.auth.getSession(); }).then(function (r) {
        if (r && r.data && r.data.session) buscaLead().then(abreCalculadora);
        else { try { localStorage.removeItem(SESSAO_KEY); } catch (e) {} }
      }).catch(function () {});
      return;
    }
    try { localStorage.removeItem(SESSAO_KEY); } catch (e) {}
  })();
})();
