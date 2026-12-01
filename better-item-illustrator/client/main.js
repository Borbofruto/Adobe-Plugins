/* Better Item para Illustrator - painel CEP. Fala com o ExtendScript por __adobe_cep__. */
(function () {
  'use strict';
  var cep = window.__adobe_cep__;
  var UNIT = { pt: 1, px: 1, mm: 72 / 25.4 };
  var STORE = 'betterItem.settings.v2';
  var state = {
    tab: 'arrange', target: 'objects', orientation: 'global', mode: 'spacing', pointView: 'coords',
    angles: [0, 90, 45, 60, 30], lengths: []
  };
  var tf = null;
  var hasKey = false;   // existe uma chave do Better Item no documento (última resposta do Illustrator)        // última leitura do painel Transformar (coordenadas do documento, pt)

  function $(id) { return document.getElementById(id); }
  function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function extensionPath() {
    var p = decodeURI(cep.getSystemPath('extension'));
    if (navigator.platform.indexOf('Win') === 0) { return p.replace('file:///', ''); }
    return p.replace('file://', '');
  }

  function evalScript(code, cb) {
    if (!cep) { status('Este painel precisa rodar dentro do Illustrator.', true); return; }
    cep.evalScript(code, cb || function () {});
  }

  function status(msg, isError) {
    var el = $('status');
    el.textContent = msg || '';
    el.className = 'status' + (isError ? ' error' : '');
  }

  function call(payload, done, quiet, always) {
    evalScript('BIH.run(' + JSON.stringify(payload) + ')', function (raw) {
      var res;
      try { res = JSON.parse(raw); } catch (e) {
        if (!quiet) { status('Resposta inesperada do Illustrator: ' + raw, true); }
        if (always) { always(); }
        return;
      }
      if (res.key !== undefined) {
        hasKey = !!res.key;
        $('keyInfo').textContent = $('alignKeyInfo').textContent = res.key ? 'Chave: ' + res.key : 'Nenhuma chave.';
        refreshKeyNote();
      }
      if (!res.ok) { if (!quiet) { status(res.message, true); } }
      else {
        if (res.message && !quiet) { status(res.message, false); }
        if (done) { done(res); }
      }
      if (always) { always(); }
    });
  }

  /*
   * Edição em tempo real: cada mudança é enviada na hora. Se o Illustrator ainda está
   * aplicando a anterior, guarda só a mais recente e envia quando ele terminar.
   * build() monta o pedido no momento do envio, com o estado mais novo.
   */
  var inflight = false, pending = null;
  function live(build) {
    if (inflight) { pending = build; return; }
    var job = build();
    if (!job) { return; }
    inflight = true;
    call(job.payload, job.done, job.quiet, function () {
      inflight = false;
      if (pending) { var next = pending; pending = null; live(next); }
    });
  }

  /*
   * Campo numérico com o comportamento do Illustrator: digitar, flechinhas, setas do
   * teclado e roda do mouse (com o campo focado) mudam o valor na hora.
   * Shift = passo x10, Alt = passo x0,1.
   */
  function bindNumeric(input, step, onValue) {
    var timer = null, lastGood = input.value;
    function flash() {
      input.classList.add('invalid');
      setTimeout(function () { input.classList.remove('invalid'); }, 900);
    }
    function apply(v) { lastGood = String(round(v, 4)); onValue(v); }
    // Digitando: só um número vai na hora; uma conta espera Enter ou a saída do campo.
    function emit() {
      clearTimeout(timer); timer = null;
      if (!BICalc.isPlainNumber(input.value)) { return; }
      var v = BICalc.evaluate(input.value);
      if (v !== null) { apply(v); }
    }
    // Enter ou saída do campo: resolve a conta e mostra o resultado no lugar dela.
    function confirm() {
      clearTimeout(timer); timer = null;
      var txt = input.value;
      if (/^\s*$/.test(txt)) { return; }
      var v = BICalc.evaluate(txt);
      if (v === null) {
        input.value = lastGood; flash();
        status('Expressão inválida: ' + txt, true);
        return;
      }
      v = round(v, 4);
      input.value = String(v);
      if (!BICalc.isPlainNumber(txt) || String(v) !== lastGood) { apply(v); }
    }
    // Digitando, espera uma pausa curta: "100" não passa por 1 e 10 no documento.
    // Flechinhas, setas e roda aplicam na hora.
    function onInput(ev) {
      if (ev && ev.inputType && /^(insert|delete)/.test(ev.inputType)) {
        clearTimeout(timer); timer = setTimeout(emit, 350);
      } else { emit(); }
    }
    function nudge(dir, ev) {
      var k = ev.shiftKey ? 10 : (ev.altKey ? 0.1 : 1);
      var cur = BICalc.evaluate(input.value);
      if (cur === null) { cur = BICalc.evaluate(lastGood) || 0; }
      var v = round(cur + dir * step * k, 4);
      input.value = String(v);
      apply(v);
    }
    input.addEventListener('focus', function () { if (BICalc.evaluate(input.value) !== null) { lastGood = input.value; } });
    input.addEventListener('input', onInput);
    input.addEventListener('blur', confirm);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); nudge(ev.key === 'ArrowUp' ? 1 : -1, ev); }
      else if (ev.key === 'Enter') { confirm(); input.select(); }
      else if (ev.key === 'Escape') { input.value = lastGood; input.blur(); }
    });
    input.addEventListener('wheel', function (ev) {
      if (document.activeElement !== input) { return; }
      ev.preventDefault();
      nudge(ev.deltaY < 0 ? 1 : -1, ev);
    }, { passive: false });

    // Flechinhas próprias (campo de texto aceita contas, então não usa as do navegador).
    // Segurar repete; o foco continua no campo.
    var wrap = document.createElement('span'), spin = document.createElement('span');
    wrap.className = 'num'; spin.className = 'spin';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input); wrap.appendChild(spin);
    [[1, '\u25B4', 'Aumentar'], [-1, '\u25BE', 'Diminuir']].forEach(function (d) {
      var b = document.createElement('button'), hold = null, rep = null;
      b.type = 'button'; b.tabIndex = -1; b.textContent = d[1]; b.title = d[2];
      function stop() { clearTimeout(hold); clearInterval(rep); hold = rep = null; }
      b.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
        if (input.disabled) { return; }
        if (document.activeElement !== input) { input.focus(); }
        nudge(d[0], ev);
        hold = setTimeout(function () { rep = setInterval(function () { nudge(d[0], ev); }, 70); }, 400);
      });
      b.addEventListener('mouseup', stop);
      b.addEventListener('mouseleave', stop);
      spin.appendChild(b);
    });
  }

  // Valor de um campo numérico (aceita contas). Devolve NaN se não der para resolver.
  function num(input) { var v = BICalc.evaluate(input.value); return v === null ? NaN : v; }

  function unitFactor() { return UNIT[$('unit').value] || 1; }
  function round(v, d) { var k = Math.pow(10, d); return Math.round(v * k) / k; }
  function fmt(pt) { return String(round(pt / unitFactor(), 3)) + ' ' + $('unit').value; }

  // ---------------------------------------------------------------- abas e segmentos
  function bindSeg(name, selector) {
    var box = document.querySelector(selector || '.seg[data-name="' + name + '"]');
    var buttons = Array.prototype.slice.call(box.querySelectorAll('button'));
    function paint() {
      buttons.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-value') === state[name]); });
      refresh();
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        state[name] = b.getAttribute('data-value');
        save(); paint();
        if (name === 'tab' && state.tab === 'transform') { readTransform(); }
        if (name === 'pointView') { renderTransform(); }
      });
    });
    paint();
  }

  /*
   * Grupo de ícones ligado a um campo escondido (data-input): clicar escolhe o valor e
   * avisa o campo com 'change', como faria um menu. paintInputSegs() redesenha depois de load().
   */
  function bindInputSegs() {
    all('[data-input]').forEach(function (box) {
      var input = $(box.getAttribute('data-input'));
      all('[data-input="' + box.getAttribute('data-input') + '"] button').forEach(function (b) {
        b.addEventListener('click', function () {
          if (input.value === b.getAttribute('data-value')) { return; }
          input.value = b.getAttribute('data-value');
          input.dispatchEvent(new Event('change'));
          paintInputSegs();
        });
      });
    });
    paintInputSegs();
  }
  function paintInputSegs() {
    all('[data-input]').forEach(function (box) {
      var v = $(box.getAttribute('data-input')).value;
      Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-value') === v);
      });
    });
  }

  // Indicação discreta da chave atual, só com "Alinhar a objeto-chave".
  function refreshKeyNote() {
    $('alignKeyInfo').classList.toggle('hidden', $('alignRef').value !== 'key');
  }

  function refresh() {
    refreshKeyNote();
    document.body.classList.toggle('dist-y', $('distAxis').value === 'v');
    all('.page').forEach(function (p) { p.classList.toggle('on', p.id === 'page-' + state.tab); });
    document.body.classList.toggle('view-coords', state.pointView === 'coords');
    document.body.classList.toggle('view-vector', state.pointView === 'vector');
    $('angleRow').classList.toggle('hidden', state.orientation !== 'angle');
    $('spacingRow').classList.toggle('hidden', state.mode !== 'spacing');
    $('endsRow').classList.toggle('hidden', state.mode !== 'between');
    all('.unitLabel').forEach(function (s) { s.textContent = $('unit').value; });
    var basis = $('distBasis').value, hint = '';
    if (basis === 'contact') {
      hint = 'Até contato mede a geometria real dos contornos (sem a espessura do traço). Com valor 0, os itens se encostam.';
    } else if (basis === 'gap') {
      hint = 'Vão entre limites: distância entre as caixas projetadas na direção.';
    } else if (basis === 'mass') {
      hint = 'Centro de massa: centroide da área preenchida; traços sem preenchimento usam o centroide da linha.';
    }
    if (state.mode === 'spacing') { hint += (hint ? ' ' : '') + 'A chave, se estiver na seleção, fica parada.'; }
    $('spacingHint').textContent = hint;
  }

  // ---------------------------------------------------------------- persistência
  var FIELDS = ['angle', 'alignRef', 'alignBasis', 'distAxis', 'distBasis', 'spacing', 'unit', 'ends', 'pivot',
               ];
  var CHECKS = ['linkWH', 'moveHandles', 'useAngles', 'useLengths', 'sense', 'keepSmooth'];
  function save() {
    var s = { tab: state.tab, target: state.target, orientation: state.orientation, mode: state.mode,
              pointView: state.pointView, angles: state.angles, lengths: state.lengths };
    FIELDS.forEach(function (f) { s[f] = $(f).value; });
    CHECKS.forEach(function (f) { s[f] = $(f).checked; });
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
  }
  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { s = null; }
    if (!s) { return; }
    ['tab', 'target', 'orientation', 'mode', 'pointView', 'angles', 'lengths'].forEach(function (k) {
      if (s[k] !== undefined) { state[k] = s[k]; }
    });
    FIELDS.forEach(function (f) { if (s[f] !== undefined) { $(f).value = s[f]; } });
    CHECKS.forEach(function (f) { if (s[f] !== undefined) { $(f).checked = s[f]; } });
  }

  function applySkin() {
    try {
      var env = JSON.parse(cep.getHostEnvironment());
      var c = env.appSkinInfo.panelBackgroundColor.color;
      var r = Math.round(c.red), g = Math.round(c.green), b = Math.round(c.blue);
      var root = document.documentElement.style;
      root.setProperty('--bg', 'rgb(' + r + ',' + g + ',' + b + ')');
      if ((r + g + b) / 3 > 128) {
        root.setProperty('--panel', '#ffffff'); root.setProperty('--line', '#c8c8c8');
        root.setProperty('--text', '#222222'); root.setProperty('--muted', '#666666'); root.setProperty('--error', '#b3261e');
        root.setProperty('--scroll-track', 'rgba(0,0,0,.05)'); root.setProperty('--scroll-thumb', 'rgba(0,0,0,.22)'); root.setProperty('--scroll-thumb-hover', 'rgba(0,0,0,.34)');
      } else {
        root.setProperty('--panel', 'rgb(' + Math.min(255, r + 12) + ',' + Math.min(255, g + 12) + ',' + Math.min(255, b + 12) + ')');
        root.setProperty('--line', 'rgb(' + Math.min(255, r + 28) + ',' + Math.min(255, g + 28) + ',' + Math.min(255, b + 28) + ')');
        root.setProperty('--text', '#e6e6e6'); root.setProperty('--muted', '#a8a8a8'); root.setProperty('--error', '#ff8a80');
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------- alinhar
  function common() {
    return { target: state.target, orientation: state.orientation, angle: num($('angle')) || 0 };
  }

  function bindArrange() {
    all('button.align').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = common();
        p.action = 'align';
        p.axis = b.getAttribute('data-axis');
        p.edge = b.getAttribute('data-edge');
        p.reference = $('alignRef').value;
        p.basis = $('alignBasis').value;
        call(p);
      });
    });
    // Sessão de edição do espaçamento: enquanto o campo está focado, a ordem da primeira
    // distribuição é mantida (itens que se cruzam com valores negativos não trocam de lugar).
    var distSession = null;
    function settingsKey() { return [state.target, state.orientation, $('angle').value, $('distAxis').value, $('distBasis').value].join('|'); }
    bindNumeric($('angle'), 1, function () { save(); });
    bindNumeric($('spacing'), 1, function () {
      if (state.mode !== 'spacing') { return; }
      live(function () {
        var p = distPayload();
        if (distSession && distSession.key === settingsKey()) { p.order = distSession.order; p.orderSig = distSession.sig; }
        return { payload: p, quiet: false, done: function (res) {
          if (res.order) { distSession = { key: settingsKey(), order: res.order, sig: res.sig }; }
        } };
      });
    });
    $('spacing').addEventListener('blur', function () { distSession = null; });
    function distPayload() {
      var p = common();
      p.action = 'distribute';
      p.axis = $('distAxis').value;
      p.basis = $('distBasis').value;
      p.mode = state.mode;
      p.ends = $('ends').value;
      p.spacing = (num($('spacing')) || 0) * unitFactor();
      p.tolerance = 0.02;
      return p;
    }
    $('distribute').addEventListener('click', function () { distSession = null; call(distPayload()); });
    $('inspect').addEventListener('click', function () {
      var p = common();
      p.action = 'inspect';
      p.axis = $('distAxis').value;
      p.basis = $('distBasis').value;
      p.tolerance = 0.02;
      call(p, function (res) {
        if (!res.gaps || res.gaps.length === 0) { status('Selecione pelo menos dois itens para medir.'); return; }
        var txt = res.uniform ? 'Espaçamento atual uniforme: ' + fmt(res.gaps[0]) + '.'
                              : 'Espaçamento misto: de ' + fmt(res.min) + ' a ' + fmt(res.max) + ' (' + res.gaps.map(fmt).join(', ') + ').';
        if (res.fallback) { txt += ' ' + res.fallback + ' par(es) sem contato possível usaram os limites.'; }
        status(txt);
      });
    });
    /*
     * Objeto-chave como no Illustrator: clicar no ícone "Alinhar ao objeto-chave" já entra na
     * escolha (o ícone pulsa). O painel guarda a seleção, o próximo clique num objeto vira a chave
     * e a seleção volta. Clicar no ícone de novo troca a chave; Esc ou 30 s cancelam.
     * Com Pontos ou Segmentos, a chave é o ponto ou segmento selecionado no momento do clique.
     */
    var pick = null, keyBtn = $('toKeyBtn');
    function endPick() {
      if (!pick) { return; }
      clearInterval(pick.timer); clearTimeout(pick.limit); pick = null;
      keyBtn.classList.remove('picking');
      call({ action: 'keyInfo' }, null, true);
    }
    function cancelPick(msg) {
      if (!pick) { return; }
      endPick();
      call({ action: 'pickCancel' }, function () { if (msg) { status(msg, false); } });
    }
    function startPick(res) {
      if (pick) { clearInterval(pick.timer); clearTimeout(pick.limit); }
      status(res.message, false);
      $('alignKeyInfo').textContent = 'Clique no objeto que será a chave. Esc cancela.';
      keyBtn.classList.add('picking');
      pick = {
        busy: false,
        timer: setInterval(function () {
          if (!pick || pick.busy) { return; }
          pick.busy = true;
          call({ action: 'pickPoll' }, function (r) {
            if (pick) { pick.busy = false; }
            if (!r.picking) { endPick(); if (r.message) { status(r.message, false); } }
          }, true, function () { if (pick) { pick.busy = false; } });
        }, 250),
        limit: setTimeout(function () { cancelPick('Tempo esgotado: nenhuma chave escolhida.'); }, 30000)
      };
    }
    keyBtn.addEventListener('click', function () {
      if (pick) { return; }
      call({ action: 'setKey', target: state.target, pick: true }, function (res) { if (res.picking) { startPick(res); } });
    });
    $('setKey').addEventListener('click', function () { call({ action: 'setKey', target: state.target }, function (res) { if (res.picking) { startPick(res); } }); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && pick) { cancelPick('Escolha da chave cancelada.'); } });
    $('clearKey').addEventListener('click', function () { call({ action: 'clearKey' }); });
  }

  // ---------------------------------------------------------------- transformar
  // Prancheta: X = x - esquerda, Y = topo - y (Y para baixo, como o painel Transformar).
  function toAbX(x) { return x - tf.artboard[0]; }
  function toAbY(y) { return tf.artboard[1] - y; }
  function fromAbX(x) { return x + tf.artboard[0]; }
  function fromAbY(y) { return tf.artboard[1] - y; }

  function pivot() { var p = $('pivot').value.split(','); return { px: p[0], py: p[1] }; }

  // Só não sobrescreve o campo que a pessoa está editando agora (painel com foco).
  function setVal(input, v) {
    if (document.activeElement === input && document.hasFocus()) { return; }
    input.value = v === null || v === undefined || isNaN(v) ? '' : String(v);
  }

  function vec(anchor, h) {
    var dx = h[0] - anchor[0], dy = h[1] - anchor[1], L = Math.sqrt(dx * dx + dy * dy);
    return { len: L, ang: L > 1e-9 ? Math.atan2(dy, dx) * 180 / Math.PI : 0 };
  }

  function renderTransform() {
    var f = unitFactor();
    $('tfObject').classList.add('hidden');
    $('tfPoint').classList.add('hidden');
    if (!tf || tf.mode === 'none') { $('tfTitle').textContent = 'Nada selecionado'; return; }
    if (tf.mode === 'object') {
      $('tfTitle').textContent = tf.count === 1 ? 'Objeto' : tf.count + ' objetos';
      $('tfObject').classList.remove('hidden');
      all('#tfObject input.tf').forEach(function (inp) {
        var k = inp.getAttribute('data-field'), v;
        if (k === 'x') { v = toAbX(tf.x) / f; }
        else if (k === 'y') { v = toAbY(tf.y) / f; }
        else if (k === 'w') { v = tf.w / f; }
        else if (k === 'h') { v = tf.h / f; }
        else { v = tf.rotation; }
        setVal(inp, round(v, 3));
      });
      $('rotNote').textContent = (tf.rotationSource === 'illustrator'
          ? 'Rotação guardada pelo Illustrator.'
          : 'Rotação inferida pela geometria (eixo principal da área ou menor retângulo envolvente).') +
        ' L e A são medidas nos eixos girados.' +
        (tf.single ? '' : ' Com vários objetos, o conjunto gira em volta do ponto de referência.');
      return;
    }
    $('tfTitle').textContent = tf.count === 1 ? 'Ponto de ancoragem' : 'Ponto 1 de ' + tf.count;
    $('tfPoint').classList.remove('hidden');
    all('#tfPoint input.pt').forEach(function (inp) {
      var part = inp.getAttribute('data-part'), c = inp.getAttribute('data-c'), p = tf[part], v;
      if (c === '0') { v = toAbX(p[0]) / f; }
      else if (c === '1') { v = toAbY(p[1]) / f; }
      else if (c === 'len') { v = vec(tf.anchor, p).len / f; }
      else { v = vec(tf.anchor, p).ang; }
      setVal(inp, round(v, 3));
      inp.disabled = tf.count !== 1;
    });
    $('pointNote').textContent = tf.count !== 1 ? 'Para editar as posições, selecione um único ponto. O tipo vale para todos os selecionados.' : '';
    all('#tfPoint .types button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-type') === tf.handleType); });
  }

  var reading = false, lastEdit = 0;

  // A rotação inferida é módulo 90°; mantém a continuidade do valor mostrado quando a
  // leitura nova difere da anterior (ou do valor pedido) por um múltiplo exato de 90°.
  function setState(next, requested) {
    var ref = requested !== null && requested !== undefined ? requested
            : (tf && tf.mode === 'object' && next && next.sig === tf.sig ? tf.rotation : null);
    if (next && next.mode === 'object' && ref !== null && next.rotationSource === 'inferred') {
      var k = Math.round((ref - next.rotation) / 90);
      if (k !== 0 && Math.abs(ref - next.rotation - 90 * k) < 1e-6) { next.rotation = next.rotation + 90 * k; }
    }
    tf = next; renderTransform();
  }
  function readTransform(quiet) {
    if (inflight || reading || Date.now() - lastEdit < 400) { return; }
    var p = pivot();
    p.action = 'read';
    reading = true;
    call(p, function (res) { setState(res, null); }, quiet !== false, function () { reading = false; });
  }

  function applyObjectField(k, raw) {
    lastEdit = Date.now();
    live(function () {
      if (!tf || tf.mode !== 'object') { return null; }
      var p = pivot(), v;
      if (k === 'x') { v = fromAbX(raw * unitFactor()); }
      else if (k === 'y') { v = fromAbY(raw * unitFactor()); }
      else if (k === 'w' || k === 'h') { v = raw * unitFactor(); if (!(v > 0)) { return null; } }
      else { v = raw; }
      p.action = 'applyObject'; p.field = k; p.value = v; p.linked = $('linkWH').checked;
      if (k === 'rotation') { p.base = tf.rotation; } // valor absoluto: gira só a diferença
      return { payload: p, quiet: true, done: function (res) { setState(res.state, k === 'rotation' ? v : null); } };
    });
  }

  function applyPointField(part, c, raw) {
    lastEdit = Date.now();
    live(function () {
      if (!tf || tf.mode !== 'point' || tf.count !== 1) { return null; }
      var f = unitFactor(), anchor = tf.anchor.slice(), left = tf.left.slice(), right = tf.right.slice(), cur, d, v, t;
      var obj = { anchor: anchor, left: left, right: right };
      if (c === '0' || c === '1') {
        cur = obj[part].slice();
        if (c === '0') { obj[part][0] = fromAbX(raw * f); } else { obj[part][1] = fromAbY(raw * f); }
        if (part === 'anchor' && $('moveHandles').checked) {
          d = [obj.anchor[0] - cur[0], obj.anchor[1] - cur[1]];
          left[0] += d[0]; left[1] += d[1]; right[0] += d[0]; right[1] += d[1];
        }
      } else {
        v = vec(anchor, obj[part]);
        if (c === 'len') { v.len = Math.max(0, raw * f); } else { v.ang = raw; }
        t = v.ang * Math.PI / 180;
        obj[part][0] = anchor[0] + v.len * Math.cos(t);
        obj[part][1] = anchor[1] + v.len * Math.sin(t);
      }
      return { payload: { action: 'applyPoint', edited: part, anchor: anchor, left: left, right: right }, quiet: true,
               done: function (res) { tf = res.state; renderTransform(); } };
    });
  }

  function bindTransform() {
    $('tfRefresh').addEventListener('click', function () { readTransform(false); });
    $('pivot').addEventListener('change', function () { save(); readTransform(); });

    all('#tfObject input.tf').forEach(function (inp) {
      var k = inp.getAttribute('data-field');
      bindNumeric(inp, 1, function (v) { applyObjectField(k, v); });
    });
    all('#tfPoint input.pt').forEach(function (inp) {
      var part = inp.getAttribute('data-part'), c = inp.getAttribute('data-c');
      bindNumeric(inp, 1, function (v) { applyPointField(part, c, v); });
    });

    // Ao voltar para a prancheta, o campo perde o foco e a leitura volta a atualizar tudo.
    window.addEventListener('blur', function () {
      var a = document.activeElement;
      if (a && a.tagName === 'INPUT') { a.blur(); }
    });

    // Acompanha a seleção: evento do Illustrator, se existir, e leitura leve frequente.
    try { cep.addEventListener('afterSelectionChanged', function () { if (state.tab === 'transform') { readTransform(); } }); } catch (e) {}
    setInterval(function () {
      if (state.tab !== 'transform' || document.hidden) { return; }
      readTransform();
    }, 300);
  }

  // ---------------------------------------------------------------- alças
  // Itens editáveis: digitar, flechinhas, setas e roda mudam o valor na hora (Shift x10, Alt x0,1).
  function renderLists() {
    function draw(listEl, arr, key, toShown, fromShown, suffix, min) {
      listEl.innerHTML = '';
      arr.forEach(function (v, i) {
        var li = document.createElement('li');
        var inp = document.createElement('input');
        inp.type = 'text'; inp.inputMode = 'decimal'; inp.className = 'item';
        inp.value = String(round(toShown(v), 4));
        li.appendChild(inp);
        bindNumeric(inp, 1, function (shown) {
          var val = fromShown(shown);
          if (min !== undefined && !(val > min)) { inp.classList.add('invalid'); return; }
          inp.classList.remove('invalid');
          state[key][i] = val; save();
        });
        inp.addEventListener('blur', function () { inp.value = String(round(toShown(state[key][i]), 4)); inp.classList.remove('invalid'); });
        var unitSpan = document.createElement('span'); unitSpan.className = 'suffix'; unitSpan.textContent = suffix(); li.appendChild(unitSpan);
        [['up', -1, 'Subir prioridade'], ['down', 1, 'Descer prioridade'], ['trash', 0, 'Remover']].forEach(function (b) {
          var btn = document.createElement('button');
          btn.innerHTML = BIIcons.svg(b[0]); btn.title = b[2]; btn.className = 'ghost icon';
          btn.addEventListener('click', function () {
            var list = state[key];
            if (b[1] === 0) { list.splice(i, 1); }
            else {
              var j = i + b[1];
              if (j < 0 || j >= list.length) { return; }
              var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
            }
            save(); renderLists();
          });
          li.appendChild(btn);
        });
        listEl.appendChild(li);
      });
    }
    function ident(v) { return v; }
    draw($('angleList'), state.angles, 'angles', ident, ident, function () { return '°'; });
    draw($('lengthList'), state.lengths, 'lengths',
      function (v) { return v / unitFactor(); }, function (v) { return v * unitFactor(); },
      function () { return $('unit').value; }, 0);
    $('angleEmpty').classList.toggle('hidden', state.angles.length > 0);
    $('lengthEmpty').classList.toggle('hidden', state.lengths.length > 0);
  }

  function bindTypes() {
    all('.types button').forEach(function (b) {
      b.addEventListener('click', function () {
        lastEdit = 0;
        call({ action: 'setHandleType', type: b.getAttribute('data-type') }, function () { readTransform(); });
      });
    });
    $('recalc').addEventListener('click', function () { call({ action: 'recalcHandles' }, function () { readTransform(); }); });
  }

  function bindHandles() {
    function addAngle() {
      var v = num($('angleAdd'));
      if (isNaN(v)) { return; }
      state.angles.push(v); $('angleAdd').value = ''; $('useAngles').checked = true; save(); renderLists();
    }
    function addLength() {
      var v = num($('lengthAdd'));
      if (isNaN(v) || v <= 0) { status('A magnitude precisa ser maior que zero.', true); return; }
      state.lengths.push(v * unitFactor()); $('lengthAdd').value = ''; $('useLengths').checked = true; save(); renderLists();
    }
    bindNumeric($('angleAdd'), 1, function () {});
    bindNumeric($('lengthAdd'), 1, function () {});
    $('angleAddBtn').addEventListener('click', addAngle);
    $('lengthAddBtn').addEventListener('click', addLength);
    $('angleAdd').addEventListener('keydown', function (e) { if (e.key === 'Enter') { addAngle(); } });
    $('lengthAdd').addEventListener('keydown', function (e) { if (e.key === 'Enter') { addLength(); } });
    $('snap').addEventListener('click', function () {
      var wantA = $('useAngles').checked, wantL = $('useLengths').checked;
      if (wantA && !state.angles.length) { status('A lista de ângulos está marcada mas vazia.', true); return; }
      if (wantL && !state.lengths.length) { status('A lista de magnitudes está marcada mas vazia.', true); return; }
      if (!wantA && !wantL) { status('Marque pelo menos uma lista (ângulos ou magnitudes).', true); return; }
      call({ action: 'snapHandles', useAngles: wantA, angles: state.angles, sense: $('sense').checked,
             angleTolerance: 0, keepSmooth: $('keepSmooth').checked,
             useLengths: wantL, lengths: state.lengths, lengthTolerance: 0 });
    });
  }

  // ---------------------------------------------------------------- início
  function init() {
    BIIcons.apply();
    load();
    bindSeg('tab', '.tabs'); bindSeg('target'); bindSeg('orientation'); bindSeg('mode'); bindSeg('pointView');
    FIELDS.forEach(function (f) { $(f).addEventListener('change', function () { save(); refresh(); }); });
    CHECKS.forEach(function (f) { $(f).addEventListener('change', save); });
    // Trocar a unidade converte os valores digitados (10 pt viram 3,528 mm, não 10 mm).
    var prevUnit = $('unit').value;
    $('unit').addEventListener('change', function () {
      var k = (UNIT[prevUnit] || 1) / unitFactor();
      ['spacing', 'lengthAdd'].forEach(function (id) {
        var v = num($(id));
        if (!isNaN(v)) { $(id).value = String(round(v * k, 4)); }
      });
      prevUnit = $('unit').value; save();
      renderLists(); renderTransform();
    });
    bindInputSegs();
    bindArrange(); bindTransform(); bindHandles(); bindTypes();
    renderLists();

    if (!cep) { status('Este painel precisa rodar dentro do Illustrator.', true); return; }
    applySkin();
    var base = extensionPath() + '/host/';
    evalScript('$.evalFile(' + JSON.stringify(base + 'core.jsx') + ');$.evalFile(' + JSON.stringify(base + 'host.jsx') + ');"pronto"',
      function (r) {
        if (r !== 'pronto') { status('Falha ao carregar os scripts: ' + r, true); return; }
        call({ action: 'keyInfo' });
        if (state.tab === 'transform') { readTransform(); }
      });
  }

  document.addEventListener('DOMContentLoaded', init);
}());
