(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  function load(key, fallback) { try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function dateKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseBR(s) {
    s = String(s || '').trim();
    if (!s) return 0;
    var n = s.indexOf(',') !== -1 ? parseFloat(s.replace(/\./g, '').replace(',', '.')) : parseFloat(s);
    return isNaN(n) || n < 0 ? 0 : n;
  }
  function brl(n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }

  /* ---------- navegação por hash ---------- */
  var VIEWS = ['inicio', 'movimento', 'alimentacao', 'mente', 'financeiro', 'convivio', 'como-estou'];
  var current = null;
  function route() {
    var h = (location.hash || '').replace('#', '');
    if (VIEWS.indexOf(h) === -1) h = 'inicio';
    VIEWS.forEach(function (v) { $('v-' + v).hidden = v !== h; });
    if (h !== 'mente') stopBreath();
    if (current !== null && current !== h) window.scrollTo(0, 0);
    current = h;
  }
  window.addEventListener('hashchange', route);

  /* ---------- MOVIMENTO ---------- */
  var mov = load('vb2-mov', {});
  var DN = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  function renderMov(focusIdx) {
    var box = $('mov-days'); box.innerHTML = '';
    var n = 0, idx = 0;
    for (var i = 6; i >= 0; i--) {
      (function (back, pos) {
        var d = new Date(); d.setDate(d.getDate() - back);
        var k = dateKey(d), on = !!mov[k]; if (on) n++;
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.innerHTML = '<span class="dn"></span><span class="dd"></span>';
        b.querySelector('.dn').textContent = back === 0 ? 'hoje' : DN[d.getDay()];
        b.querySelector('.dd').textContent = d.getDate();
        b.setAttribute('aria-label', (back === 0 ? 'hoje' : DN[d.getDay()]) + ', dia ' + d.getDate() + (on ? ', marcado' : ', não marcado'));
        b.addEventListener('click', function () { mov[k] = !mov[k]; save('vb2-mov', mov); renderMov(pos); });
        box.appendChild(b);
      })(i, idx++);
    }
    if (typeof focusIdx === 'number') box.children[focusIdx].focus();
    $('mov-sum').textContent = 'Você se movimentou em ' + n + ' de 7 dias';
    $('mov-msg').textContent = n === 0 ? 'Que tal começar hoje com uma caminhada curta ou um alongamento?'
      : n < 3 ? 'Bom começo! Tente repetir amanhã.'
      : n < 6 ? 'Muito bem! Você está criando um hábito.' : 'Semana completa! Parabéns.';
  }

  /* ---------- ALIMENTAÇÃO ---------- */
  var lista = load('vb2-lista', []);
  function renderLista() {
    var ul = $('lista'); ul.innerHTML = ''; var total = 0;
    lista.forEach(function (it, i) {
      total += it.p;
      var li = document.createElement('li');
      li.innerHTML = '<span></span><span></span><button type="button" class="rm">Remover</button>';
      li.children[0].textContent = it.n;
      li.children[1].textContent = brl(it.p);
      li.children[1].style.fontWeight = '800';
      var rm = li.children[2]; rm.setAttribute('aria-label', 'Remover ' + it.n);
      rm.addEventListener('click', function () { lista.splice(i, 1); save('vb2-lista', lista); renderLista(); });
      ul.appendChild(li);
    });
    $('lista-total').textContent = lista.length ? 'Total: ' + brl(total) : 'Sua lista está vazia. Adicione o primeiro alimento.';
    var f = Math.max(1, parseInt($('familias').value, 10) || 1);
    $('lista-rateio').textContent = lista.length && f > 1 ? 'Dividido entre ' + f + ' famílias, cada uma paga ' + brl(total / f) + '.' : '';
  }
  $('lista-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('item-nome').value.trim();
    if (!n) { $('item-nome').focus(); return; }
    lista.push({ n: n, p: parseBR($('item-preco').value) });
    save('vb2-lista', lista);
    $('item-nome').value = ''; $('item-preco').value = '';
    renderLista(); $('item-nome').focus();
  });
  $('familias').addEventListener('input', renderLista);

  /* ---------- MENTE: respiração e sono ---------- */
  var br = { on: false, t: null, cycles: 0 };
  function stopBreath() {
    br.on = false; clearTimeout(br.t);
    var c = $('breath'); if (!c) return;
    c.style.transitionDuration = '0.5s'; c.style.transform = 'scale(0.6)';
    c.textContent = 'Toque em Iniciar'; $('breath-btn').textContent = 'Iniciar';
    $('breath-count').textContent = br.cycles ? br.cycles + (br.cycles === 1 ? ' respiração completa' : ' respirações completas') : '';
  }
  function breathStep(phase) {
    if (!br.on) return;
    var c = $('breath');
    if (phase === 0) {
      c.textContent = 'Inspire pelo nariz'; c.style.transitionDuration = '4s'; c.style.transform = 'scale(1)';
      br.t = setTimeout(function () { breathStep(1); }, 4000);
    } else {
      c.textContent = 'Solte o ar devagar'; c.style.transitionDuration = '6s'; c.style.transform = 'scale(0.6)';
      br.t = setTimeout(function () { br.cycles++; $('breath-count').textContent = br.cycles + (br.cycles === 1 ? ' respiração completa' : ' respirações completas'); breathStep(0); }, 6000);
    }
  }
  $('breath-btn').addEventListener('click', function () {
    if (br.on) { stopBreath(); return; }
    br.on = true; br.cycles = 0; $('breath-count').textContent = ''; $('breath-btn').textContent = 'Parar';
    $('breath').style.transitionDuration = '0.01s';
    setTimeout(function () { breathStep(0); }, 30);
  });
  var SONO = ['Evitar telas 1 hora antes de dormir', 'Deixar o celular longe da cama', 'Dormir e acordar em horários parecidos', 'Evitar café e refeições pesadas à noite', 'Deixar o quarto escuro e silencioso'];
  var sono = load('vb2-sono', [false, false, false, false, false]);
  (function () {
    var box = $('sono');
    SONO.forEach(function (t, i) {
      var w = document.createElement('div'); w.className = 'check';
      var inp = document.createElement('input'); inp.type = 'checkbox'; inp.id = 'sono' + i; inp.checked = !!sono[i];
      inp.addEventListener('change', function () { sono[i] = inp.checked; save('vb2-sono', sono); });
      var lb = document.createElement('label'); lb.htmlFor = inp.id;
      lb.innerHTML = '<span class="box">' + CHECK + '</span><span></span>'; lb.lastChild.textContent = t;
      w.appendChild(inp); w.appendChild(lb); box.appendChild(w);
    });
  })();

  /* ---------- FINANCEIRO: orçamento ---------- */
  var ORC = [
    { id: 'renda', label: 'Renda do mês' }, { id: 'moradia', label: 'Moradia (aluguel, luz, água)' },
    { id: 'comida', label: 'Alimentação' }, { id: 'saude', label: 'Saúde e remédios' },
    { id: 'transporte', label: 'Transporte' }, { id: 'dividas', label: 'Dívidas e parcelas' }, { id: 'outros', label: 'Outros gastos' }
  ];
  var orc = load('vb2-orc', {});
  (function () {
    var f = $('orc-form');
    ORC.forEach(function (o) {
      var d = document.createElement('div'); d.className = 'field'; d.style.flexBasis = '11rem';
      d.innerHTML = '<label></label><input type="text" inputmode="decimal" autocomplete="off">';
      var lb = d.querySelector('label'), inp = d.querySelector('input');
      lb.textContent = o.label + ' (R$)'; inp.id = 'orc-' + o.id; lb.htmlFor = inp.id; inp.value = orc[o.id] || '';
      inp.addEventListener('input', function () { orc[o.id] = inp.value; save('vb2-orc', orc); renderOrc(); });
      f.appendChild(d);
    });
  })();
  function renderOrc() {
    var renda = parseBR(orc.renda), gastos = 0;
    ORC.forEach(function (o) { if (o.id !== 'renda') gastos += parseBR(orc[o.id]); });
    var saldo = renda - gastos, pct = renda > 0 ? Math.min(100, gastos / renda * 100) : 0;
    var s = $('orc-sum');
    if (!renda && !gastos) { s.innerHTML = '<p>Preencha a renda e os gastos para ver o resultado.</p>'; return; }
    s.innerHTML = '<div class="line"><span>Renda</span><span></span></div><div class="line"><span>Gastos</span><span></span></div><div class="line big"><span></span><span></span></div><div class="meter" role="img"><i></i></div><p></p>';
    var l = s.querySelectorAll('.line');
    l[0].lastChild.textContent = brl(renda); l[1].lastChild.textContent = brl(gastos);
    l[2].firstChild.textContent = saldo >= 0 ? 'Sobra' : 'Falta'; l[2].lastChild.textContent = brl(Math.abs(saldo));
    var m = s.querySelector('.meter'); m.querySelector('i').style.width = pct + '%';
    m.setAttribute('aria-label', 'Gastos: ' + Math.round(pct) + '% da renda');
    s.querySelector('p').textContent = saldo > 0 ? 'Que tal separar uma parte da sobra para imprevistos?'
      : saldo === 0 ? 'Tudo o que entra está saindo. Tente deixar uma pequena reserva.'
      : 'Os gastos passam da renda. Veja onde dá para reduzir e, se houver dívidas, renegocie só pelos canais oficiais da empresa.';
  }

  /* ---------- FINANCEIRO: será golpe? ---------- */
  var CASES = [
    { from: 'SMS', text: '"Banco: sua conta será bloqueada hoje. Clique no link e confirme seus dados."', scam: true,
      why: 'Banco não pede dados por link. A pressa e a ameaça de bloqueio são sinais clássicos de golpe. Apague a mensagem e fale com o banco pelo telefone do cartão.' },
    { from: 'WhatsApp, número desconhecido', text: '"Oi, mãe! Mudei de número. Pode me fazer um Pix urgente? Depois eu explico."', scam: true,
      why: 'Golpistas fingem ser parentes. Antes de enviar qualquer valor, ligue para o número antigo da pessoa ou peça uma chamada de vídeo.' },
    { from: 'Mensagem', text: '"Limpe seu nome hoje com 90% de desconto! Pague R$ 120 no Pix para o CPF abaixo."', scam: true,
      why: 'Renegociação de dívida de verdade é feita nos canais oficiais da empresa, nunca por Pix para pessoa física. Desconto grande demais e pressa são sinais de golpe.' },
    { from: 'Aplicativo do seu banco, aberto por você', text: '"Compra de R$ 89,00 aprovada no seu cartão. Não reconhece? Ligue para o telefone que está no verso do cartão."', scam: false,
      why: 'Parece seguro: é só um aviso, não tem link, não pede senha nem código e manda você usar o telefone oficial do cartão. Mesmo assim, se não reconhecer a compra, ligue.' },
    { from: 'Ligação telefônica', text: '"Aqui é do banco. Para cancelar uma compra suspeita, informe o código que chegou por SMS."', scam: true,
      why: 'O código por SMS é a chave da sua conta. Nunca o informe a ninguém, nem para quem diga ser do banco. Desligue e ligue você mesmo para o número oficial.' }
  ];
  var q = { i: 0, score: 0, answered: false };
  function renderQuiz() {
    var box = $('quiz'); box.innerHTML = '';
    if (q.i >= CASES.length) {
      box.innerHTML = '<p class="big"></p><p></p><div class="btn-row"><button class="btn" type="button" id="again">Jogar de novo</button></div>';
      box.children[0].textContent = 'Você acertou ' + q.score + ' de ' + CASES.length;
      box.children[1].textContent = q.score >= 4 ? 'Muito bem! Você sabe reconhecer os sinais. Conte para os vizinhos.' : 'Vale rever as 3 regras abaixo e jogar de novo. Com treino, fica fácil.';
      $('again').addEventListener('click', function () { q = { i: 0, score: 0, answered: false }; renderQuiz(); });
      return;
    }
    var c = CASES[q.i];
    box.innerHTML = '<p class="progress"></p><div class="msg"><span class="from"></span><span class="body"></span></div><div class="btn-row" id="choices"><button class="btn alt" type="button" data-a="1">É golpe</button><button class="btn alt" type="button" data-a="0">Parece seguro</button></div><div id="fb" aria-live="polite"></div>';
    box.querySelector('.progress').textContent = 'Situação ' + (q.i + 1) + ' de ' + CASES.length;
    box.querySelector('.from').textContent = c.from; box.querySelector('.body').textContent = c.text;
    q.answered = false;
    Array.prototype.forEach.call(box.querySelectorAll('#choices button'), function (b) {
      b.addEventListener('click', function () {
        if (q.answered) return; q.answered = true;
        var ok = (b.getAttribute('data-a') === '1') === c.scam; if (ok) q.score++;
        var fb = $('fb');
        fb.innerHTML = '<div class="feedback ' + (ok ? '' : 'bad') + '"><strong></strong><span></span></div><div class="btn-row" style="margin-top:0.6rem"><button class="btn" type="button" id="next"></button></div>';
        fb.querySelector('strong').textContent = ok ? 'Certo!' : 'Cuidado!';
        fb.querySelector('.feedback span').textContent = c.why;
        $('next').textContent = q.i + 1 < CASES.length ? 'Próxima situação' : 'Ver resultado';
        $('next').addEventListener('click', function () { q.i++; renderQuiz(); });
        $('next').focus();
      });
    });
  }

  /* ---------- CONVÍVIO: plano ---------- */
  var PLANO = [
    { name: 'Movimento', opts: ['Caminhar 10 minutos', 'Alongar ao acordar', 'Entrar no grupo de caminhada'] },
    { name: 'Alimentação', opts: ['Beber mais água', 'Trocar um industrializado por uma fruta', 'Trocar uma receita com um vizinho'] },
    { name: 'Mente e descanso', opts: ['Respirar 2 minutos por dia', 'Deixar o celular longe da cama', 'Dormir em horário regular'] },
    { name: 'Financeiro', opts: ['Anotar os gastos', 'Separar um valor para imprevistos', 'Checar se é golpe antes de pagar'] },
    { name: 'Convívio e propósito', opts: ['Conversar com um vizinho', 'Ir a um encontro do bairro', 'Reservar um tempo para minha fé ou propósito'] }
  ];
  var plano = load('vb2-plano', {});
  var proposito = load('vb2-proposito', '');
  (function () {
    var box = $('plano-form');
    PLANO.forEach(function (d, i) {
      var fs = document.createElement('fieldset');
      var lg = document.createElement('legend'); lg.textContent = d.name; fs.appendChild(lg);
      var sc = document.createElement('div'); sc.className = 'scale';
      d.opts.forEach(function (o, j) {
        var w = document.createElement('div'); w.className = 'opt'; w.style.flexBasis = '12rem';
        var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'p' + i; inp.id = 'p' + i + '-' + j; inp.checked = plano[i] === j;
        inp.addEventListener('change', function () { plano[i] = j; save('vb2-plano', plano); renderPlano(); });
        var lb = document.createElement('label'); lb.htmlFor = inp.id; lb.textContent = o;
        w.appendChild(inp); w.appendChild(lb); sc.appendChild(w);
      });
      fs.appendChild(sc); box.appendChild(fs);
    });
    $('proposito').value = proposito;
    $('proposito').addEventListener('input', function () { proposito = $('proposito').value; save('vb2-proposito', proposito); renderPlano(); });
  })();
  function renderPlano() {
    var ul = $('plano-list'); ul.innerHTML = ''; var any = false;
    PLANO.forEach(function (d, i) {
      if (typeof plano[i] === 'number') { any = true; var li = document.createElement('li'); li.textContent = d.name + ': ' + d.opts[plano[i]]; ul.appendChild(li); }
    });
    if (proposito.trim()) { any = true; var p = document.createElement('li'); p.textContent = 'O que dá sentido à minha vida: ' + proposito.trim(); ul.appendChild(p); }
    if (!any) { var e = document.createElement('li'); e.textContent = 'Escolha um passo em cada área para montar o seu plano.'; ul.appendChild(e); }
  }

  /* ---------- COMO ESTOU ---------- */
  var DIMS = [
    { name: 'Movimento', q: 'Me movimentei (caminhei, me alonguei, brinquei) na maior parte dos dias.', tip: 'Combine uma caminhada curta com um vizinho. Comece com 10 minutos.' },
    { name: 'Alimentação', q: 'Comi alimentos frescos e bebi água na maior parte dos dias.', tip: 'Troque uma refeição industrializada por comida fresca e beba água ao longo do dia.' },
    { name: 'Mente e descanso', q: 'Dormi bem e consegui relaxar ao longo da semana.', tip: 'Deixe o celular fora do quarto à noite e experimente a respiração guiada.' },
    { name: 'Financeiro', q: 'Consegui acompanhar meus gastos e pagar as contas em dia.', tip: 'Preencha o orçamento do mês e anote seus gastos por uma semana.' },
    { name: 'Convívio e propósito', q: 'Conversei com vizinhos, amigos ou familiares e me senti acompanhado(a).', tip: 'Procure alguém do bairro para conversar ou participe de um encontro da comunidade.' }
  ];
  var LEVELS = ['Nunca', 'Raramente', 'Às vezes', 'Quase sempre', 'Sempre'];
  function renderForm() {
    var f = $('form'); f.innerHTML = '';
    DIMS.forEach(function (d, i) {
      var fs = document.createElement('fieldset');
      var lg = document.createElement('legend'); lg.innerHTML = '<span class="dimn"></span><span class="qt"></span>';
      lg.querySelector('.dimn').textContent = d.name; lg.querySelector('.qt').textContent = d.q; fs.appendChild(lg);
      var sc = document.createElement('div'); sc.className = 'scale';
      LEVELS.forEach(function (lv, j) {
        var o = document.createElement('div'); o.className = 'opt';
        var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'd' + i; inp.id = 'd' + i + '-' + (j + 1); inp.value = String(j + 1);
        var lb = document.createElement('label'); lb.htmlFor = inp.id; lb.textContent = lv;
        o.appendChild(inp); o.appendChild(lb); sc.appendChild(o);
      });
      fs.appendChild(sc); f.appendChild(fs);
    });
    var err = document.createElement('div'); err.className = 'err'; err.id = 'err'; err.hidden = true; err.setAttribute('role', 'alert');
    err.textContent = 'Responda todas as cinco perguntas para ver o resultado.'; f.appendChild(err);
    var row = document.createElement('div'); row.className = 'btn-row';
    var go = document.createElement('button'); go.type = 'submit'; go.className = 'btn'; go.textContent = 'Ver meu resultado';
    row.appendChild(go); f.appendChild(row);
  }
  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var vals = [];
    for (var i = 0; i < DIMS.length; i++) {
      var sel = document.querySelector('input[name="d' + i + '"]:checked');
      if (!sel) { $('err').hidden = false; return; }
      vals.push(parseInt(sel.value, 10));
    }
    $('err').hidden = true; showResult(vals);
  });
  function showResult(vals) {
    var prev = load('vb2-bem', null);
    var res = $('result');
    var min = Math.min.apply(null, vals), low = vals.indexOf(min);
    var html = '<h3>Seu resultado</h3><div class="bars">';
    DIMS.forEach(function () { html += '<div class="bar-row"><span class="name"></span><span class="meter" role="img"><i></i></span><span class="val"></span></div>'; });
    html += '</div><div class="card cream"><h3></h3><p></p></div><p class="note"></p><div class="btn-row"><button class="btn alt" type="button" id="redo">Refazer</button></div>';
    res.innerHTML = html;
    var rows = res.querySelectorAll('.bar-row');
    DIMS.forEach(function (d, i) {
      rows[i].querySelector('.name').textContent = d.name;
      rows[i].querySelector('.meter i').style.width = (vals[i] / 5 * 100) + '%';
      rows[i].querySelector('.meter').setAttribute('aria-label', d.name + ': ' + vals[i] + ' de 5');
      rows[i].querySelector('.val').textContent = vals[i] + ' de 5' + (prev ? ' (antes: ' + prev.vals[i] + ')' : '');
    });
    var tip = res.querySelector('.card');
    if (min >= 4) { tip.querySelector('h3').textContent = 'Muito bem!'; tip.querySelector('p').textContent = 'Todas as áreas estão em bom nível. Continue assim e incentive quem está perto de você.'; }
    else { tip.querySelector('h3').textContent = 'Para começar: ' + DIMS[low].name; tip.querySelector('p').textContent = DIMS[low].tip; }
    res.querySelector('.note').textContent = (prev ? 'Comparado com o resultado de ' + prev.date + '. ' : '') + 'Este resultado serve para refletir e não é um exame.';
    var t = new Date();
    save('vb2-bem', { date: String(t.getDate()).padStart(2, '0') + '/' + String(t.getMonth() + 1).padStart(2, '0'), vals: vals });
    res.hidden = false;
    $('redo').addEventListener('click', function () { res.hidden = true; renderForm(); $('form').scrollIntoView({ block: 'start' }); });
    res.scrollIntoView({ block: 'start' });
  }

  renderMov(); renderLista(); renderOrc(); renderQuiz(); renderPlano(); renderForm(); route();
})();
