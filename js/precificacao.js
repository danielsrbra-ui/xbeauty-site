/* Calculadora de Precificação XBEAUTY (etapa 2)
   Usa o custo da hora de cada cadeira da Calculadora de Custo Fixo (tabela "leads" do Supabase
   ou o último cálculo deste navegador) e calcula o preço certo de cada serviço. */
(function () {
  "use strict";
  var CFG = window.XBEAUTY || {};
  var $ = function (id) { return document.getElementById(id); };
  var LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var TEM_BANCO = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  var TESTE = LOCAL && (!TEM_BANCO || /[?&]teste=1/.test(location.search)); // código 123456, nada vai ao Supabase
  var TESTE_LEAD = "xb_cf_teste_lead";
  var sb = null, lead = null, emailLogin = "", ultimo = null;

  // ---------- utilidades ----------
  var brl = function (v) { return (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };
  var pctTxt = function (v) { return (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%"; };
  function centavos(txt) { var d = String(txt || "").replace(/\D/g, "").slice(0, 11); return d ? parseInt(d, 10) : 0; }
  function dinheiro(el, cb) { el.addEventListener("input", function () { var c = centavos(el.value); el.value = c ? brl(c / 100) : ""; if (cb) cb(); }); }
  function num(txt) { var v = parseFloat(String(txt || "").replace(/\s/g, "").replace(",", ".")); return isFinite(v) ? v : NaN; }
  function pct(el) { var v = num(el.value); return isNaN(v) ? 0 : v / 100; }
  function mostra(id) { ["pr-carregando", "pr-sem", "pr-app"].forEach(function (k) { $(k).classList.toggle("hidden", k !== id); }); }
  function ocupado(btn, sim, txt) { btn.disabled = sim; if (txt) btn.textContent = txt; }

  // ---------- banco ----------
  function carregaBanco() {
    return new Promise(function (ok, falha) {
      if (sb) return ok(sb);
      if (!TEM_BANCO) return ok(null);
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
      s.onload = function () { sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, storageKey: "xb_cf_auth" } }); ok(sb); };
      s.onerror = function () { falha(new Error("Sem conexão. Verifique sua internet e tente de novo.")); };
      document.head.appendChild(s);
    });
  }
  function traduz(e) {
    var m = (e && e.message) || "";
    if (/signups not allowed|user not found/i.test(m)) return "Não encontramos cadastro com esse e-mail. Faça primeiro a Calculadora de Custo Fixo.";
    if (/rate|seconds|security purposes/i.test(m)) return "Aguarde um minuto antes de pedir outro código.";
    if (/expired|invalid|token/i.test(m)) return "Código inválido ou vencido. Confira os 6 números ou peça um novo.";
    if (/fetch|network|conexão/i.test(m)) return "Sem conexão. Verifique sua internet e tente de novo.";
    return "Não deu certo agora. Tente de novo em instantes.";
  }
  function temSessao() {
    if (TESTE) { var l = leLeadTeste(); return Promise.resolve(!!(l && sessaoTeste())); }
    return carregaBanco().then(function (c) { return c ? c.auth.getSession() : null; })
      .then(function (r) { return !!(r && r.data && r.data.session); }).catch(function () { return false; });
  }
  function sessaoTeste() { try { var s = JSON.parse(localStorage.getItem("xb_cf_sessao") || "null"); return s && Date.now() - s.t < 864e5; } catch (e) { return false; } }
  function leLeadTeste() { try { return JSON.parse(localStorage.getItem(TESTE_LEAD) || "null"); } catch (e) { return null; } }
  function buscaLead() {
    if (TESTE) return Promise.resolve(leLeadTeste());
    return carregaBanco().then(function (c) {
      return c.auth.getUser().then(function (u) {
        if (!u.data || !u.data.user) return null;
        return c.from("leads").select("*").eq("user_id", u.data.user.id).maybeSingle().then(function (r) { return r.data || null; });
      });
    }).catch(function () { return null; });
  }
  function salva(extra, estrito) {
    var linha = Object.assign({ atualizado_em: new Date().toISOString() }, extra);
    var p;
    if (TESTE) {
      var l = leLeadTeste() || {}; Object.assign(l, linha);
      try { localStorage.setItem(TESTE_LEAD, JSON.stringify(l)); } catch (e) {}
      console.info("[teste] precificação salva", linha); p = Promise.resolve();
    } else {
      p = carregaBanco().then(function (c) {
        return c.auth.getUser().then(function (u) {
          if (!u.data || !u.data.user) throw new Error("sessão expirada");
          return c.from("leads").update(linha).eq("user_id", u.data.user.id).then(function (r) { if (r.error) throw r.error; });
        });
      });
    }
    return estrito ? p : p.catch(function (e) { console.warn("precificação", e); });
  }

  // ---------- entrada (login só com e-mail) ----------
  var f1 = $("pr-login"), f2 = $("pr-login2"), cod = $("pr-codigo");
  function erro0(m) { $("pr-erro0").textContent = m || ""; }
  function enviaCodigo() {
    if (TESTE) { console.info("[teste] código 123456"); return Promise.resolve(); }
    return carregaBanco().then(function (c) { return c.auth.signInWithOtp({ email: emailLogin, options: { shouldCreateUser: false } }); })
      .then(function (r) { if (r.error) throw r.error; });
  }
  f1.addEventListener("submit", function (ev) {
    ev.preventDefault(); erro0();
    emailLogin = f1.email.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(emailLogin)) return erro0("Confira o e-mail: o formato não parece válido.");
    var b = $("pr-enviar"); ocupado(b, true, "Enviando...");
    enviaCodigo().then(function () { $("pr-email-mostra").textContent = emailLogin; f2.classList.remove("hidden"); cod.focus(); })
      .catch(function (e) { erro0(traduz(e)); }).then(function () { ocupado(b, false, "Receber código"); });
  });
  cod.addEventListener("input", function () { cod.value = cod.value.replace(/\D/g, "").slice(0, 6); if (cod.value.length === 6 && f2.requestSubmit) f2.requestSubmit(); });
  f2.addEventListener("submit", function (ev) {
    ev.preventDefault(); erro0();
    if (cod.value.length !== 6) return erro0("O código tem 6 números.");
    var b = $("pr-validar"); ocupado(b, true, "Conferindo...");
    var v = TESTE ? (cod.value === "123456" ? Promise.resolve() : Promise.reject(new Error("invalid token")))
      : carregaBanco().then(function (c) { return c.auth.verifyOtp({ email: emailLogin, token: cod.value, type: "email" }); }).then(function (r) { if (r.error) throw r.error; });
    v.then(function () {
      try { localStorage.setItem("xb_cf_sessao", JSON.stringify({ t: Date.now(), dados: { email: emailLogin } })); } catch (e) {}
      return buscaLead();
    }).then(function (l) {
      if (TESTE && l && l.email !== emailLogin) l = null;
      if (!l) throw new Error("Não encontramos cadastro com esse e-mail. Faça primeiro a Calculadora de Custo Fixo.");
      abre(l);
    }).catch(function (e) { erro0(/cadastro/.test(e.message || "") ? e.message : traduz(e)); cod.select(); })
      .then(function () { ocupado(b, false, "Entrar"); });
  });

  // ---------- serviços ----------
  var servicos = []; // {box, nome, min, prod, com, atual}
  function renumera() { servicos.forEach(function (s, i) { s.box.querySelector(".pr-num").textContent = i + 1; }); }
  function addServico(d) {
    d = d || {};
    var box = document.createElement("div"); box.className = "pr-serv";
    box.innerHTML = '<div class="pr-serv-topo"><span class="pr-num"></span><input class="pr-nome" maxlength="60" placeholder="Nome do serviço (ex.: Escova)" aria-label="Nome do serviço" /><button type="button" class="pr-del" aria-label="Remover serviço">×</button></div>' + kitHtml() +
      '<div class="pr-campos">' +
      '<label>Tempo na cadeira (min)<input class="pr-min" inputmode="numeric" placeholder="ex.: 60" /></label>' +
      '<label class="pr-auto">Produtos usados (R$)<input class="pr-prod" readonly tabindex="-1" placeholder="calculado acima" aria-describedby="" /></label>' +
      '<label>Comissão do profissional (%)<input class="pr-com" inputmode="decimal" placeholder="ex.: 40" /></label>' +
      '<label>Preço que cobra hoje (opcional)<input class="pr-atual-in" inputmode="numeric" placeholder="R$ 0,00" /></label>' +
      '</div>';
    var s = { box: box, nome: box.querySelector(".pr-nome"), min: box.querySelector(".pr-min"), prod: box.querySelector(".pr-prod"), com: box.querySelector(".pr-com"), atual: box.querySelector(".pr-atual-in") };
    dinheiro(s.atual);
    s.min.addEventListener("input", function () { s.min.value = s.min.value.replace(/\D/g, "").slice(0, 4); });
    s.nome.value = d.nome || ""; s.min.value = d.min || ""; s.prod.value = d.prod ? brl(d.prod / 100) : ""; s.com.value = d.com != null && d.com !== "" ? String(d.com).replace(".", ",") : ""; s.atual.value = d.atual ? brl(d.atual / 100) : "";
    box.querySelector(".pr-del").addEventListener("click", function () {
      if (servicos.length === 1) { s.nome.value = s.min.value = s.prod.value = s.com.value = s.atual.value = ""; box.querySelectorAll(".pr-kit input").forEach(function (i) { i.value = ""; }); somaKit(s); return; }
      servicos.splice(servicos.indexOf(s), 1); box.remove(); renumera();
    });
    var kit = d.kit;
    if (!kit && d.prod) kit = { p: [["Produtos (valor informado antes)", d.prod, "1", "1"]], d: [] };
    ligaKit(s, kit);
    servicos.push(s); $("pr-servicos").appendChild(box); renumera();
    return s;
  }

  // ---------- calculadora de produtos e descartáveis (dentro de cada serviço) ----------
  // custo de cada produto = preço da embalagem ÷ tamanho da embalagem × quantidade usada
  var N_PROD = 6, DESC = ["Luvas", "Touca", "Capa descartável", "Outros descartáveis"];
  function kitHtml() {
    var linhas = "";
    for (var i = 0; i < N_PROD; i++) {
      linhas += '<div class="pr-kit-linha"><input class="pk-nome" maxlength="50" placeholder="Nome do produto ' + (i + 1) + '" aria-label="Nome do produto ' + (i + 1) + '" />' +
        '<label><span>Preço da embalagem</span><input class="pk-valor" inputmode="numeric" placeholder="R$ 0,00" /></label>' +
        '<label><span>Tamanho (g ou ml)</span><input class="pk-emb" inputmode="decimal" placeholder="ex.: 1000" /></label>' +
        '<label><span>Usa no serviço (g ou ml)</span><input class="pk-uso" inputmode="decimal" placeholder="ex.: 60" /></label>' +
        '<output class="pk-custo">R$ 0,00</output></div>';
    }
    var desc = DESC.map(function (n) { return '<label><span>' + n + ' (R$ por atendimento)</span><input class="pk-desc" inputmode="numeric" placeholder="R$ 0,00" /></label>'; }).join("");
    return '<details class="pr-kit" open><summary><span>Calcular produtos e descartáveis</span><b class="pk-total">R$ 0,00</b></summary>' +
      '<p class="pr-dica">Coloque quanto você paga pela embalagem, o tamanho dela (em gramas ou ml) e quanto usa neste serviço. O custo de cada produto é calculado sozinho. Deixe em branco as linhas que não usar.</p>' +
      '<div class="pr-kit-lista">' + linhas + '</div>' +
      '<p class="pr-kit-sub">Descartáveis usados em cada atendimento</p><div class="pr-kit-desc">' + desc + '</div>' +
      '<p class="pk-aviso cf-erro"></p></details>';
  }
  function ligaKit(s, kit) {
    var box = s.box;
    s.kit = { linhas: [], desc: [].slice.call(box.querySelectorAll(".pk-desc")) };
    [].forEach.call(box.querySelectorAll(".pr-kit-linha"), function (l) {
      var k = { nome: l.querySelector(".pk-nome"), valor: l.querySelector(".pk-valor"), emb: l.querySelector(".pk-emb"), uso: l.querySelector(".pk-uso"), out: l.querySelector(".pk-custo") };
      dinheiro(k.valor, function () { somaKit(s); });
      [k.emb, k.uso].forEach(function (el) { el.addEventListener("input", function () { el.value = el.value.replace(/[^\d,.]/g, "").slice(0, 8); somaKit(s); }); });
      s.kit.linhas.push(k);
    });
    s.kit.desc.forEach(function (el) { dinheiro(el, function () { somaKit(s); }); });
    if (kit) {
      (kit.p || []).forEach(function (v, i) { var k = s.kit.linhas[i]; if (!k) return; k.nome.value = v[0] || ""; k.valor.value = v[1] ? brl(v[1] / 100) : ""; k.emb.value = v[2] || ""; k.uso.value = v[3] || ""; });
      (kit.d || []).forEach(function (v, i) { if (s.kit.desc[i]) s.kit.desc[i].value = v ? brl(v / 100) : ""; });
    }
    somaKit(s, true);
    // aberta sempre que o serviço ainda não tem produtos lançados
  }
  function temKit(s) { return s.kit.linhas.some(function (k) { return centavos(k.valor.value) || k.uso.value; }) || s.kit.desc.some(function (el) { return centavos(el.value); }); }
  function somaKit(s, inicio) {
    var tot = 0, prodTot = 0, descTot = 0, aviso = "";
    s.kit.linhas.forEach(function (k, i) {
      var v = centavos(k.valor.value) / 100, emb = num(k.emb.value), uso = num(k.uso.value), c = 0;
      if (v && emb > 0 && uso >= 0) c = v / emb * (uso || 0);
      else if (v && (k.uso.value || k.emb.value) && !(emb > 0)) aviso = aviso || "Informe o tamanho da embalagem do produto " + (i + 1) + ".";
      if (emb > 0 && uso > emb) aviso = aviso || "No produto " + (i + 1) + ", a quantidade usada é maior que a embalagem. Confira.";
      k.out.textContent = brl(c); prodTot += c;
    });
    s.kit.desc.forEach(function (el) { descTot += centavos(el.value) / 100; });
    tot = Math.round((prodTot + descTot) * 100) / 100;
    s.kit.prodTot = prodTot; s.kit.descTot = descTot;
    s.box.querySelector(".pk-total").textContent = brl(tot);
    s.box.querySelector(".pk-aviso").textContent = aviso;
    s.prod.value = tot ? brl(tot) : "";
  }
  function kitSnap(s) {
    return { p: s.kit.linhas.map(function (k) { return [k.nome.value.trim(), centavos(k.valor.value), k.emb.value, k.uso.value]; }),
      d: s.kit.desc.map(function (el) { return centavos(el.value); }) };
  }
  $("pr-add").addEventListener("click", function () { addServico().nome.focus(); });
  dinheiro($("pr-hora"));

  function snapshot() {
    return {
      v: 1,
      base: { hora: centavos($("pr-hora").value), imposto: $("pr-imposto").value, cartao: $("pr-cartao").value, margem: $("pr-margem").value },
      servicos: servicos.map(function (s) { return { nome: s.nome.value.trim(), min: s.min.value, prod: centavos(s.prod.value), com: s.com.value, atual: centavos(s.atual.value), kit: temKit(s) ? kitSnap(s) : null }; })
        .filter(function (s) { return s.nome || s.min || s.prod || s.atual; })
    };
  }

  // ---------- abrir com os dados ----------
  function abre(l) {
    lead = l || {};
    var local = null; try { local = JSON.parse(localStorage.getItem("xb_custo_fixo") || "null"); } catch (e) {}
    var hora = lead.custo_hora_cadeira || (local && local.custo_hora_cadeira) || 0;
    if (!hora && !(lead.precificacao && lead.precificacao.base && lead.precificacao.base.hora)) {
      mostra("pr-sem"); f1.classList.add("hidden"); f2.classList.add("hidden");
      erro0("Você ainda não concluiu a Calculadora de Custo Fixo. Faça a primeira etapa e volte para cá.");
      return;
    }
    mostra("pr-app");
    var nome = (lead.nome || "").split(" ")[0];
    var p = lead.precificacao;
    $("pr-hora").value = brl(hora || (p && p.base.hora / 100));
    $("pr-hora-origem").textContent = hora ? "Da sua Calculadora de Custo Fixo" + (lead.atualizado_em ? " (atualizada em " + new Date(lead.atualizado_em).toLocaleDateString("pt-BR") + ")" : "") + ". Se mudar o custo fixo, refaça a etapa 1." : "";
    if (p && p.base) {
      $("pr-imposto").value = p.base.imposto || ""; $("pr-cartao").value = p.base.cartao || ""; $("pr-margem").value = p.base.margem || "";
      (p.servicos || []).forEach(addServico);
    }
    if (!servicos.length) addServico();
    $("pr-ola").textContent = (nome ? "Olá, " + nome + "! " : "") + "Custo da hora carregado: " + $("pr-hora").value + (p && p.servicos && p.servicos.length ? " · sua tabela salva foi carregada" : "");
  }

  // ---------- cálculo ----------
  $("pr-calcular").addEventListener("click", function () {
    var er = $("pr-erro"); er.textContent = "";
    var hora = centavos($("pr-hora").value) / 100;
    if (!hora) { $("pr-hora").focus(); er.textContent = "Informe o custo da hora de cada cadeira."; return; }
    var imp = pct($("pr-imposto")), car = pct($("pr-cartao")), mar = pct($("pr-margem"));
    var bad = [["pr-imposto", imp], ["pr-cartao", car], ["pr-margem", mar]].filter(function (x) { return x[1] < 0 || x[1] >= 1; });
    if (bad.length) { $(bad[0][0]).focus(); er.textContent = "Os percentuais precisam ficar entre 0 e 99%."; return; }
    var lista = servicos.filter(function (s) { return s.nome.value.trim() || s.min.value || s.prod.value || s.atual.value; });
    if (!lista.length) { servicos[0].nome.focus(); er.textContent = "Cadastre pelo menos um serviço."; return; }
    for (var i = 0; i < lista.length; i++) {
      var s = lista[i];
      if (!s.nome.value.trim()) { s.nome.focus(); er.textContent = "Dê um nome para o serviço " + (servicos.indexOf(s) + 1) + "."; return; }
      if (!(+s.min.value >= 1)) { s.min.focus(); er.textContent = "Informe o tempo na cadeira de “" + s.nome.value.trim() + "” (em minutos)."; return; }
      var c = pct(s.com); if (c < 0 || c >= 1) { s.com.focus(); er.textContent = "A comissão de “" + s.nome.value.trim() + "” precisa ficar entre 0 e 99%."; return; }
    }

    var res = lista.map(function (s) {
      var min = +s.min.value, prod = centavos(s.prod.value) / 100, com = pct(s.com), atual = centavos(s.atual.value) / 100;
      var tempo = hora * min / 60, base = tempo + prod, varPct = com + car + imp, P = varPct + mar;
      var r = { nome: s.nome.value.trim(), min: min, prod: prod, com: com, atual: atual, tempo: tempo, base: base, varPct: varPct, kit: temKit(s) ? { p: s.kit.prodTot, d: s.kit.descTot } : null };
      if (P >= 1) { r.invalido = true; return r; }
      r.preco = base / (1 - P); r.minimo = base / (1 - varPct);
      if (atual) { r.lucroAtual = atual - base - atual * varPct; r.margemAtual = r.lucroAtual / atual; }
      return r;
    });

    var box = $("pr-cards"); box.innerHTML = "";
    res.forEach(function (r) {
      var el = document.createElement("div"); el.className = "pr-res";
      el.innerHTML = '<div class="pr-res-topo"><h3></h3><span></span></div><div class="pr-res-corpo"></div>';
      el.querySelector("h3").textContent = r.nome;
      el.querySelector("span").textContent = r.min + " min na cadeira";
      var corpo = el.querySelector(".pr-res-corpo");
      if (r.invalido) {
        corpo.innerHTML = '<p class="pr-invalido"></p>';
        corpo.firstChild.textContent = "Comissão + cartão + impostos + lucro somam " + pctTxt(r.varPct + mar) + ": não sobra nada para pagar o custo do serviço. Reduza a comissão ou o lucro desejado.";
      } else {
        corpo.innerHTML = '<div class="pr-preco"><small>Preço sugerido</small><b></b><p></p></div><div class="pr-linhas"></div>';
        corpo.querySelector(".pr-preco b").textContent = brl(r.preco);
        corpo.querySelector(".pr-preco p").textContent = "Mínimo para não ter prejuízo: " + brl(r.minimo) + " (lucro zero).";
        var linhas = [
          ["Custo do tempo na cadeira (" + r.min + " min)", r.tempo]].concat(r.kit ? [["Produtos usados", r.kit.p], ["Descartáveis", r.kit.d]] : [["Produtos usados", r.prod]]).concat([
          ["Comissão do profissional (" + pctTxt(r.com) + ")", r.preco * r.com], ["Taxa do cartão (" + pctTxt(car) + ")", r.preco * car],
          ["Impostos (" + pctTxt(imp) + ")", r.preco * imp], ["Lucro do salão (" + pctTxt(mar) + ")", r.preco * mar, "lucro"]
        ]);
        var lb = corpo.querySelector(".pr-linhas");
        linhas.forEach(function (x) { var d = document.createElement("div"); if (x[2]) d.className = x[2]; d.innerHTML = "<span></span><b></b>"; d.firstChild.textContent = x[0]; d.lastChild.textContent = brl(x[1]); lb.appendChild(d); });
        if (r.atual) {
          var a = document.createElement("p"), cls, txt;
          if (r.lucroAtual < 0) { cls = "prejuizo"; txt = "Com o preço de hoje (" + brl(r.atual) + ") este serviço dá <b>prejuízo de " + brl(-r.lucroAtual) + "</b> por atendimento. Para chegar ao lucro que você quer, o preço seria " + brl(r.preco) + "."; }
          else if (r.atual + 0.005 < r.preco) { cls = "baixo"; txt = "Com o preço de hoje (" + brl(r.atual) + ") sobram <b>" + brl(r.lucroAtual) + " (" + pctTxt(r.margemAtual) + ")</b> por atendimento, abaixo do lucro que você quer (" + pctTxt(mar) + "). Faltam " + brl(r.preco - r.atual) + " no preço."; }
          else { cls = "ok"; txt = "Com o preço de hoje (" + brl(r.atual) + ") sobram <b>" + brl(r.lucroAtual) + " (" + pctTxt(r.margemAtual) + ")</b> por atendimento: dentro do lucro que você quer."; }
          a.className = "pr-atual " + cls; a.innerHTML = txt; corpo.appendChild(a);
        }
      }
      box.appendChild(el);
    });

    // alertas
    var al = [], ok = res.filter(function (r) { return !r.invalido; });
    var prej = ok.filter(function (r) { return r.atual && r.lucroAtual < 0; }), baixo = ok.filter(function (r) { return r.atual && r.lucroAtual >= 0 && r.atual + 0.005 < r.preco; });
    if (prej.length) al.push(["Serviços com prejuízo: " + prej.map(function (r) { return r.nome; }).join(", "), "Cada vez que esses serviços são feitos pelo preço de hoje, o salão paga para trabalhar. São os primeiros a revisar."]);
    if (baixo.length) al.push(["Abaixo do lucro desejado: " + baixo.map(function (r) { return r.nome; }).join(", "), "Eles se pagam, mas deixam menos lucro do que você definiu. Um reajuste gradual ou revisar produtos e comissão ajuda."]);
    if (!imp) al.push(["Impostos em 0%", "Se o salão emite nota ou paga Simples Nacional, os impostos saem do preço. Confirme a alíquota com o seu contador."]);
    if (!mar) al.push(["Lucro desejado em 0%", "Sem margem de lucro, o preço só cobre os custos: qualquer imprevisto vira prejuízo e o salão não tem como crescer."]);
    $("pr-alertas").innerHTML = al.map(function () { return '<div class="cf-alerta"><b></b><p></p></div>'; }).join("");
    Array.prototype.forEach.call($("pr-alertas").children, function (el, i) { el.querySelector("b").textContent = al[i][0]; el.querySelector("p").textContent = al[i][1]; });

    // WhatsApp
    var nomeLead = lead && lead.nome ? lead.nome : "", est = lead && lead.estabelecimento ? lead.estabelecimento : "";
    var msg = "Olá! " + (nomeLead ? "Sou " + nomeLead + (est ? ", do " + est : "") + ". " : "") + "Usei a Calculadora de Precificação da XBEAUTY (custo da hora: " + brl(hora) + "):\n" +
      ok.map(function (r) { return "• " + r.nome + ": sugerido " + brl(r.preco) + (r.atual ? " (cobro hoje " + brl(r.atual) + ")" : ""); }).join("\n") +
      "\nQuero ajuda para ajustar os meus preços no Diagnóstico X.";
    $("pr-whats").href = "https://wa.me/" + (CFG.whatsapp || "5511973215736") + "?text=" + encodeURIComponent(msg);

    $("pr-resultado").classList.remove("hidden");
    $("pr-resultado").scrollIntoView({ behavior: "smooth", block: "start" });
    var resumo = ok.map(function (r) { return { nome: r.nome, preco: Math.round(r.preco * 100) / 100, minimo: Math.round(r.minimo * 100) / 100, atual: r.atual || null }; });
    var comResumo = function () { var s = snapshot(); s.resultado = resumo; s.hora = hora; return s; };
    ultimo = { status: "Lead Verificado — Calculadora Precificação (Concluiu)", precificacao: comResumo(), _comResumo: comResumo };
    salva({ status: ultimo.status, precificacao: ultimo.precificacao });
    window.xbTrack && window.xbTrack("calculo_precificacao", { servicos: ok.length }); 
    var sv = $("pr-salvar"); sv.classList.remove("salvo"); sv.disabled = false; sv.textContent = "Salvar no meu cadastro"; $("pr-salvo").textContent = "";
  });

  $("pr-salvar").addEventListener("click", function () {
    var b = this; if (!ultimo) return;
    ocupado(b, true, "Salvando..."); $("pr-salvo").classList.remove("erro"); $("pr-salvo").textContent = "";
    salva({ status: ultimo.status, precificacao: ultimo._comResumo() }, true).then(function () {
      b.classList.add("salvo"); ocupado(b, false, "✓ Salvo no seu cadastro");
      $("pr-salvo").textContent = "Pronto! Para voltar, entre nesta página com o mesmo e-mail.";
    }).catch(function (e) {
      ocupado(b, false, "Salvar no meu cadastro"); $("pr-salvo").classList.add("erro");
      $("pr-salvo").textContent = /sess/.test(e.message || "") ? "Sua sessão expirou. Recarregue a página e entre de novo com o seu e-mail." : "Não deu para salvar agora. Confira a internet e tente de novo.";
    });
  });
  $("pr-imprimir").addEventListener("click", function () { window.print(); });

  // ---------- início ----------
  temSessao().then(function (tem) {
    if (!tem) { mostra("pr-sem"); return; }
    return buscaLead().then(function (l) {
      var local = null; try { local = JSON.parse(localStorage.getItem("xb_custo_fixo") || "null"); } catch (e) {}
      if (!l && !local) { mostra("pr-sem"); return; }
      abre(l || {});
    });
  }).catch(function () { mostra("pr-sem"); });
})();
