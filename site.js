/* SINDGCIT - menu, banner de informes, mosaico de notícias, busca e formulário */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function cria(tag, classe, texto) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }
  function icone(nome, classe) {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), u = document.createElementNS(ns, "use");
    s.setAttribute("aria-hidden", "true"); if (classe) s.setAttribute("class", classe);
    u.setAttribute("href", "#" + nome); s.appendChild(u); return s;
  }
  var suave = matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth";

  /* MENU */
  var menu = $("#menu"), bt = $(".menu-botao");
  function abrirMenu(sim) { menu.classList.toggle("aberto", sim); bt.setAttribute("aria-expanded", sim); }
  function fecharSub(menos) {
    $$("li.aberto", menu).forEach(function (li) {
      if (li !== menos) { li.classList.remove("aberto"); $("button", li).setAttribute("aria-expanded", "false"); }
    });
  }
  bt.addEventListener("click", function () { abrirMenu(!menu.classList.contains("aberto")); });
  $$("li > button", menu).forEach(function (b) {
    b.addEventListener("click", function () {
      var li = b.parentNode, sim = !li.classList.contains("aberto");
      fecharSub(li); li.classList.toggle("aberto", sim); b.setAttribute("aria-expanded", sim);
    });
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) { abrirMenu(false); fecharSub(); } });
  document.addEventListener("click", function (e) { if (!e.target.closest("#menu")) { fecharSub(); if (!e.target.closest(".menu-botao")) abrirMenu(false); } });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var li = $("li.aberto", menu);
    if (li) { fecharSub(); $("button", li).focus(); }
    else if (menu.classList.contains("aberto")) { abrirMenu(false); bt.focus(); }
  });

  /* BANNER DE INFORMES: conteúdo em banner.json */
  var trilho = $("#trilho");
  function hojeISO() {
    var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function linkSeguro(u) { return /^(#|https?:|mailto:|tel:|[\w\-./]+(\.html|\.pdf)(#.*)?$)/i.test(u || "") ? u : ""; }
  function montarBanner(d) {
    var hoje = hojeISO();
    var lista = (d.avisos || []).filter(function (a) { return a.titulo && (!a.ate || a.ate >= hoje); });
    if (!lista.length) return;
    trilho.textContent = "";
    lista.forEach(function (a, i) {
      var s = cria("article", "aviso raios " + (a.cor || "")), url = linkSeguro(a.link);
      s.setAttribute("aria-label", "Informe " + (i + 1) + " de " + lista.length);
      if (a.arte) {
        var img = cria("img"); img.src = a.arte; img.alt = a.titulo; s.className = "aviso arte";
        if (url) { var l = cria("a"); l.href = url; l.appendChild(img); s.appendChild(l); } else s.appendChild(img);
      } else {
        var t = cria("div", "aviso-texto");
        if (a.etiqueta) t.appendChild(cria("p", "etiqueta", a.etiqueta));
        t.appendChild(cria("h2", "", a.titulo));
        if (a.texto) t.appendChild(cria("p", "", a.texto));
        if (url && a.botao) { var b = cria("a", "botao" + (a.cor === "marinho" ? "" : " branco"), a.botao); b.href = url; t.appendChild(b); }
        s.appendChild(t);
        var f = cria("div", "aviso-foto"), im = cria("img"); im.src = a.foto || "imagens/foto-viatura.jpg"; im.alt = ""; f.appendChild(im); s.appendChild(f);
      }
      trilho.appendChild(s);
    });
    var at = $("#atualizado");
    if (/^\d{4}-\d\d-\d\d$/.test(d.atualizado_em || "")) { at.textContent = "Atualizado em " + d.atualizado_em.slice(8) + "/" + d.atualizado_em.slice(5, 7); at.hidden = false; }
    controles();
  }
  function controles() {
    var itens = $$(".aviso", trilho), pts = $("#pontos"), atual = 0;
    var varios = itens.length > 1;
    $$(".seta").forEach(function (b) { b.hidden = !varios; });
    pts.textContent = "";
    if (!varios) return;
    function ir(n) { n = (n + itens.length) % itens.length; trilho.scrollTo({ left: itens[n].offsetLeft - trilho.offsetLeft, behavior: suave }); }
    itens.forEach(function (_, i) {
      var b = cria("button"); b.type = "button"; b.setAttribute("aria-label", "Ver informe " + (i + 1)); b.onclick = function () { ir(i); }; pts.appendChild(b);
    });
    function marcar() {
      atual = Math.round(trilho.scrollLeft / trilho.clientWidth);
      $$("button", pts).forEach(function (b, i) { b.setAttribute("aria-current", i === atual); });
      itens.forEach(function (s, i) { s.inert = i !== atual; });
    }
    $("#antes").onclick = function () { ir(atual - 1); };
    $("#depois").onclick = function () { ir(atual + 1); };
    trilho.onkeydown = function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); ir(atual + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); ir(atual - 1); }
    };
    /* marca o informe assim que ele passa da metade da tela, sem esperar a rolagem acabar */
    var ped = 0; trilho.onscroll = function () {
      if (!ped) ped = requestAnimationFrame(function () { ped = 0; if (Math.round(trilho.scrollLeft / trilho.clientWidth) !== atual) marcar(); });
    };
    marcar();
  }
  if (trilho) {
    fetch("banner.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(montarBanner)
      .catch(function () { /* sem o arquivo, fica o texto fixo do HTML */ });
  }

  /* NOTÍCIAS: cada <article> da lista vira um quadro do mosaico */
  var lista = $("#lista-noticias");
  if (lista) {
    var MES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
    var ICONES = [
      [/c[âa]mera|videomonitoramento/, "i-camera"], [/r[áa]dio/, "i-radio"], [/aplicativo|\bapp\b|celular|banco de dados|sistema/, "i-celular"],
      [/matriz|curso|est[áa]gio|semin[áa]rio|jud[ôo]|capacita/, "i-curso"], [/reajuste|aux[íi]lio/, "i-moeda"],
      [/chapa|eleita/, "i-voto"], [/c[âa]mara|senado|comiss[ãa]o|projeto|pec|emenda|stf|estatuto|decreto|acordo/, "i-lei"]
    ];
    var limpa = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
    var noticias = $$("article", lista).map(function (a, i) {
      var h = $("h3", a), titulo = h ? h.textContent.trim() : "Notícia", p = $("p", a);
      var m = p && p.textContent.trim().match(/^(\d\d)\/(\d\d)\/(\d{4})/);
      if (!a.id) a.id = "noticia-" + limpa(titulo).replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-|-$/g, "");
      return { el: a, id: a.id, i: i, titulo: titulo, foto: a.getAttribute("data-foto"), dia: m && m[1], mes: m && +m[2], ano: m && +m[3],
        chave: m ? m[3] + m[2] + m[1] : "0", busca: limpa(a.textContent) };
    });
    noticias.sort(function (a, b) { return b.chave.localeCompare(a.chave) || a.i - b.i; });
    var ANO = noticias.length ? noticias[0].ano : 0, mosaico = $("#mosaico"), maisBt = $("#ver-mais"), estado = $("#busca-estado"), todas = false;

    noticias.forEach(function (n, i) {
      var t = cria("a", "tile raios"); t.href = "#" + n.id;
      if (n.foto) { t.className = "tile foto"; var im = cria("img"); im.src = n.foto; im.alt = ""; im.loading = "lazy"; t.appendChild(im); }
      else {
        t.classList.add("c" + [0, 1, 0, 2, 0][i % 5]);
        var alvo = n.titulo.toLowerCase(), ic = ICONES.filter(function (x) { return x[0].test(alvo); })[0];
        t.appendChild(icone(ic ? ic[1] : "i-escudo", "figura"));
      }
      if (n.dia) t.appendChild(cria("span", "selo", n.dia + " " + MES[n.mes - 1] + (n.ano !== ANO ? " " + n.ano : "")));
      t.appendChild(cria("h3", "", n.titulo)); t.appendChild(cria("span", "mais", "Saiba mais"));
      n.tile = t; mosaico.appendChild(t);
    });

    function arrumar(vis) { /* fileiras 7+5, 5+7 e 4+4+4, como no modelo */
      var k = 0, i = 0;
      noticias.forEach(function (n) { n.tile.classList.remove("cheia"); });
      if (vis.length % 2) vis[0].tile.classList.add("cheia"); /* no tablet, 2 colunas sem sobra */
      while (i < vis.length) {
        var r = vis.length - i, f = k % 3 === 2 ? ["", "", ""] : k % 3 ? ["l5", "l7"] : ["l7", "l5"];
        if (r === 1) f = ["l12"]; else if (r === 2 || r === 4) f = k % 2 ? ["l5", "l7"] : ["l7", "l5"]; else if (r === 3) f = ["", "", ""];
        f.forEach(function (c) { var t = vis[i++].tile; t.classList.remove("l5", "l7", "l12"); if (c) t.classList.add(c); });
        k++;
      }
    }
    function mostrar(termo) {
      var q = limpa((termo || "").trim()), vis = noticias.filter(function (n, i) { return q ? n.busca.indexOf(q) >= 0 : todas || i < 7; });
      noticias.forEach(function (n) { n.tile.hidden = vis.indexOf(n) < 0; });
      arrumar(vis);
      maisBt.hidden = !!q || todas || noticias.length <= 7;
      estado.textContent = ""; estado.hidden = !q;
      if (q) {
        estado.appendChild(document.createTextNode(vis.length ? vis.length + (vis.length === 1 ? " notícia" : " notícias") + " com “" + termo.trim() + "”." : "Nenhuma notícia com “" + termo.trim() + "”."));
        var l = cria("button", "", "Limpar busca"); l.type = "button";
        l.onclick = function () { $("#busca").value = ""; mostrar(""); $("#noticias h2").focus({ preventScroll: true }); }; estado.appendChild(l);
      }
    }
    maisBt.addEventListener("click", function () { todas = true; mostrar(""); noticias.slice(7).forEach(function (n, i) { n.tile.classList.add("nova"); n.tile.style.setProperty("--d", Math.min(i, 6) * 35 + "ms"); }); noticias[7].tile.focus({ preventScroll: true }); });
    mostrar("");
    $("#form-busca").addEventListener("submit", function (e) {
      e.preventDefault(); mostrar($("#busca").value); abrirMenu(false);
      $("#noticias").scrollIntoView({ behavior: suave });
    });

    var pedida = new URLSearchParams(location.search).get("busca");
    if (pedida) { $("#busca").value = pedida; mostrar(pedida); }

    /* leitura da notícia completa */
    var jan = $("#leitura"), corpo = $("#leitura-corpo"), origem = null;
    function limparHash() { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* quadro sem histórico */ } }
    function achar(id) { return noticias.filter(function (n) { return n.id === id; })[0]; }
    function abrir(n) {
      var c = n.el.cloneNode(true); c.removeAttribute("id"); corpo.textContent = ""; corpo.appendChild(c);
      jan.setAttribute("aria-label", n.titulo);
      if (!jan.open) jan.showModal(); jan.scrollTop = 0;
    }
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a) return;
      var id = decodeURIComponent(a.getAttribute("href").slice(1)), n = achar(id);
      if (n) { e.preventDefault(); if (!jan.open) origem = a; abrir(n); try { history.replaceState(null, "", "#" + id); } catch (x) { /* idem */ } }
      else if (jan.contains(a)) { origem = null; jan.close(); var s = document.getElementById(id); if (s) { e.preventDefault(); s.scrollIntoView({ behavior: suave }); } }
    });
    $("#fechar").addEventListener("click", function () { jan.close(); });
    jan.addEventListener("click", function (e) { if (e.target === jan) jan.close(); });
    jan.addEventListener("close", function () { limparHash(); if (origem) origem.focus({ preventScroll: true }); origem = null; });
    var conferir = function () { var n = location.hash.length > 1 && achar(decodeURIComponent(location.hash.slice(1))); if (n) abrir(n); };
    window.addEventListener("hashchange", conferir); conferir();
  } else if ($("#form-busca")) {
    $("#form-busca").addEventListener("submit", function (e) { e.preventDefault(); location.href = "index.html?busca=" + encodeURIComponent($("#busca").value) + "#noticias"; });
  }

  /* COMUNICADOS: link direto abre o texto */
  function abrirDetalhe() { var d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === "DETAILS") d.open = true; }
  window.addEventListener("hashchange", abrirDetalhe); abrirDetalhe();

  /* CONTATO: monta o e-mail no aplicativo da pessoa; o site não guarda nada */
  var fc = $("#form-contato");
  if (fc) fc.addEventListener("submit", function (e) {
    e.preventDefault();
    location.href = "mailto:sindgcit21@gmail.com?subject=" + encodeURIComponent("Contato pelo site - " + $("#nome").value) +
      "&body=" + encodeURIComponent($("#mensagem").value + "\n\n" + $("#nome").value + "\n" + $("#email").value);
    $("#contato-estado").textContent = "Seu aplicativo de e-mail deve abrir com a mensagem pronta para enviar. Se não abrir, escreva para sindgcit21@gmail.com.";
  });

  /* CONVÊNIOS */
  var fs = $$(".conv-filtros button");
  if (fs.length) {
    var filtrar = function (f) {
      fs.forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-filtro") === f); });
      $$(".conv-card").forEach(function (c) { c.hidden = !(f === "todos" || c.getAttribute("data-cat") === f); });
    };
    fs.forEach(function (b) { b.addEventListener("click", function () { filtrar(b.getAttribute("data-filtro")); }); });
    var ini = location.hash.slice(1); if (fs.some(function (b) { return b.getAttribute("data-filtro") === ini; })) filtrar(ini);
  }

  /* MOVIMENTO: cada bloco entra uma vez, quando aparece na tela */
  var abertura = $("#abertura"), zap = $(".ligar");
  if (abertura && "IntersectionObserver" in window) {
    new IntersectionObserver(function (v) {
      var dentro = v[v.length - 1].isIntersecting;
      abertura.classList.toggle("acesa", dentro);          /* o giroflex só trabalha com a abertura à vista */
      if (zap) zap.classList.toggle("recolhido", dentro);  /* o botão do WhatsApp não cobre a abertura */
    }, { threshold: .25 }).observe(abertura);
  }
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    var grupos = [ /* seletor, deslocamento em x, em y, intervalo entre irmãos (ms) */
      [".titulo", "0", "16px", 0], [".beneficios li", "0", "26px", 55], [".com-presidente > div", "30px", "0", 0], [".figura-pres", "0", "70px", 0],
      [".destaques .cartaz:not(.com-presidente)", "0", "28px", 60], [".mosaico .tile", "0", "28px", 50], ["details.comunicado", "-18px", "0", 40], [".documentos li", "18px", "0", 40],
      [".quem-foto", "34px", "0", 0], [".quem p, .quem h3", "0", "14px", 25], [".diretoria li", "0", "14px", 30], [".filiacao .miolo > *", "-24px", "0", 60],
      [".contatos dt, .contatos dd", "0", "10px", 15], [".conv-card", "0", "24px", 45], [".passos li", "0", "18px", 50]
    ];
    var limpar = function (e) { if (e.target !== e.currentTarget || e.propertyName !== "transform") return; e.currentTarget.classList.remove("mv", "foi"); e.currentTarget.removeEventListener("transitionend", limpar); };
    var olho = new IntersectionObserver(function (vistos) {
      var n = 0;
      vistos.forEach(function (v) {
        var e = v.target, r = v.boundingClientRect;
        if (!v.isIntersecting && r.top > 0) return;
        olho.unobserve(e);
        if (r.bottom < 0) return e.classList.remove("mv"); /* já ficou para trás: aparece sem animar */
        e.style.setProperty("--d", Math.min(n++ * e.mvPasso, 260) + "ms"); e.addEventListener("transitionend", limpar); e.classList.add("foi");
      });
    }, { rootMargin: "0px 0px -4% 0px" });
    var preparar = function () {
      var alvos = [], alt = innerHeight;
      grupos.forEach(function (g) { $$(g[0]).forEach(function (e) { if (!e.hidden) alvos.push([e, g, e.getBoundingClientRect().top]); }); }); /* primeiro lê tudo */
      alvos.forEach(function (a) { /* depois escreve */
        if (a[2] < alt) return;
        var e = a[0], g = a[1]; if (g[1] !== "0") e.style.setProperty("--x", g[1]); if (g[2] !== "22px") e.style.setProperty("--y", g[2]);
        e.mvPasso = g[3]; e.classList.add("mv"); olho.observe(e);
      });
    };
    requestAnimationFrame(function () { setTimeout(preparar, 0); });
    window.addEventListener("beforeprint", function () { $$(".mv").forEach(function (e) { e.classList.remove("mv"); }); });
  }
})();
