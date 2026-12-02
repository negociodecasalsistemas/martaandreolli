/* Sino de notificações do cabeçalho do site. Cada conta tem a sua.
   Aba 1 · Notificações: o que mudou nos agendamentos (cliente: confirmado, comparecimento, cancelado pelo studio;
           administradora: novos agendamentos e cancelamentos feitos pela cliente).
   Aba 2 · Agendamentos: lista limpa por situação (Em aberto, Confirmado, Compareceu, Cancelado).
           Cliente vê os dela; administradora vê todos.
   As notificações são calculadas a partir dos próprios agendamentos (não precisa de coleção nova nem de regra nova no Firestore).
   O que já foi lido fica guardado neste aparelho, separado por conta. */
(function () {
  if (/[?&]admin=1/.test(location.search)) return;
  if (!window.firebase || !window.FB_CFG || !window.AG) return;
  var hact = document.querySelector('.hact'); if (!hact) return;

  var DAYN = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var MONN = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad = function (n) { return ('0' + n).slice(-2); };
  var fmtDay = function (k) { var p = String(k).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return DAYN[d.getDay()] + ', ' + d.getDate() + ' de ' + MONN[d.getMonth()]; };
  var todayKey = function () { var t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); };

  /* situação de um agendamento -> chave da aba */
  var KEY = { pendente: 'open', confirmado: 'ok', compareceu: 'att', cancelado: 'no' };
  var LABEL = { open: 'Em aberto', ok: 'Confirmado', att: 'Compareceu', no: 'Cancelado' };
  var ORDER = ['open', 'ok', 'att', 'no'];

  var ICON = {
    bell: '<path d="M6 16.5V11a6 6 0 1112 0v5.5l1.6 2H4.4z"/><path d="M10 20.6a2.2 2.2 0 004 0"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.6"/>',
    att: '<circle cx="9.5" cy="8.5" r="3.4"/><path d="M3.5 19.5c.4-3.3 2.6-5.2 6-5.2 1.3 0 2.4.3 3.3.8"/><path d="M14.6 17.2l2.2 2.2 3.8-4.2"/>',
    no: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    open: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    novo: '<path d="M12 5v14M5 12h14"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; };

  /* ---------- estilo ---------- */
  var css = document.createElement('style'); css.id = 'nt-css';
  css.textContent = ''
    + '.hnot{position:relative;flex:none}'
    + '.hbell{position:relative;width:46px;height:46px;border-radius:50%;padding:0;border:1.5px solid var(--line,#ece4da);background:#fff;color:var(--purple-deep,#16120f);cursor:pointer;display:grid;place-items:center;transition:transform .35s var(--ease,ease),border-color .3s,background .3s,color .3s}'
    + '.hbell:hover{border-color:var(--purple,#a0704a);transform:translateY(-1px)}'
    + '.hbell[aria-expanded="true"]{background:var(--grad);color:#fff;border-color:transparent}'
    + '.hbell svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transform-origin:50% 12%}'
    + '.hbell.ring svg{animation:nt-ring 1.1s var(--ease,ease)}'
    + '@keyframes nt-ring{15%{rotate:16deg}30%{rotate:-13deg}45%{rotate:9deg}60%{rotate:-6deg}75%{rotate:3deg}}'
    + '.hbadge{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#c0392b;color:#fff;font:700 .68rem/20px var(--body,sans-serif);text-align:center;border:2px solid #fff;box-sizing:content-box;transform:translate(1px,-1px);pointer-events:none}'
    + '.hbadge[hidden]{display:none}'
    + '.hbadge.pop{animation:nt-pop .5s var(--ease,ease)}'
    + '@keyframes nt-pop{from{scale:.3}60%{scale:1.25}}'
    + '.npanel{position:fixed;z-index:9990;width:min(430px,calc(100vw - 20px));max-height:min(78vh,660px);display:flex;flex-direction:column;background:#fff;color:var(--ink,#16120f);border:1px solid var(--line,#ece4da);border-radius:22px;box-shadow:0 30px 70px -20px rgba(60,35,15,.35);font-family:var(--body,sans-serif);overflow:hidden;opacity:0;visibility:hidden;translate:0 -8px;transition:opacity .25s,translate .35s var(--ease,ease),visibility .25s}'
    + '.npanel.on{opacity:1;visibility:visible;translate:0 0}'
    + '.nhead{padding:16px 18px 0}'
    + '.nhead h3{margin:0 0 12px;font:italic 500 1.7rem/1 var(--display,Georgia,serif)}'
    + '.ntabs{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:0;padding:4px;border-radius:999px;background:var(--lilac,#f2eadf)}'
    + '.ntabs i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:999px;background:#fff;box-shadow:0 4px 12px -4px rgba(60,35,15,.3);transition:transform .35s var(--ease,ease)}'
    + '.ntabs.t2 i{transform:translateX(100%)}'
    + '.ntabs button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:7px;border:0;background:none;padding:9px 6px;border-radius:999px;font:600 .84rem var(--body,sans-serif);color:var(--muted,#776d63);cursor:pointer;transition:color .3s}'
    + '.ntabs button.on{color:var(--ink,#16120f)}'
    + '.ntabs em{font-style:normal;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#c0392b;color:#fff;font-size:.66rem;line-height:18px;font-weight:700}'
    + '.ntabs em[hidden]{display:none}'
    + '.nbody{overflow:auto;padding:14px 14px 16px;overscroll-behavior:contain;flex:1}'
    + '.nchips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}'
    + '.nchip{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1.5px solid var(--line,#ece4da);background:#fff;font:600 .78rem var(--body,sans-serif);color:var(--muted,#776d63);cursor:pointer;transition:all .3s var(--ease,ease)}'
    + '.nchip b{font-weight:700;font-size:.7rem;padding:1px 7px;border-radius:999px;background:var(--lilac,#f2eadf);color:var(--ink,#16120f)}'
    + '.nchip.on{background:var(--grad);border-color:transparent;color:#fff}.nchip.on b{background:rgba(255,255,255,.25);color:#fff}'
    + '.nitem{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;padding:12px;border-radius:16px;border:0;background:none;font:inherit;color:inherit;cursor:pointer;position:relative;transition:background .25s}'
    + '.nitem:hover{background:var(--mist,#faf7f3)}'
    + '.nitem.new{background:#fbf5ec}'
    + '.nitem.new::after{content:"";position:absolute;top:16px;right:14px;width:9px;height:9px;border-radius:50%;background:#c0392b}'
    + '.nic{flex:none;width:40px;height:40px;border-radius:50% 50% 50% 10px;display:grid;place-items:center;color:#fff;background:var(--grad)}'
    + '.nic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    + '.nic.no{background:linear-gradient(135deg,#d9695a,#a3392b)}.nic.ok,.nic.att{background:linear-gradient(135deg,#5fae7c,#2e6b43)}.nic.open,.nic.novo{background:linear-gradient(135deg,#d9b25f,#b0842a)}'
    + '.ntx{min-width:0;flex:1;padding-right:14px}'
    + '.ntx b{display:block;font-weight:700;font-size:.92rem;line-height:1.35}'
    + '.ntx span{display:block;color:var(--muted,#776d63);font-size:.84rem;line-height:1.45;overflow-wrap:anywhere}'
    + '.ntx small{display:block;margin-top:3px;color:#a89a8b;font-size:.74rem}'
    + '.nempty{text-align:center;padding:34px 18px;color:var(--muted,#776d63);font-size:.9rem}'
    + '.nempty .nic{margin:0 auto 12px;width:52px;height:52px;background:var(--lilac,#f2eadf);color:var(--purple,#a0704a)}'
    + '.nempty .nic svg{width:26px;height:26px}'
    + '.ncard{border:1px solid var(--line,#ece4da);border-radius:18px;padding:14px;margin:0 0 10px;background:#fff}'
    + '.ncard-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}'
    + '.ncard-h b{font-size:.95rem;line-height:1.3}'
    + '.ncard-h small{display:block;color:var(--muted,#776d63);font-weight:500;font-size:.8rem}'
    + '.npill{flex:none;padding:4px 11px;border-radius:999px;font-size:.64rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;background:#fbf1d6;color:#8a6414}'
    + '.npill.ok,.npill.att{background:#e3f1e6;color:#2e6b43}.npill.no{background:#f8e5e1;color:#a3392b}'
    + '.npill.att{background:#dfe9f7;color:#2a4f86}'
    + '.nwho{margin:8px 0 0;font-weight:600;font-size:.88rem}'
    + '.nwhat{margin:6px 0 0;color:var(--muted,#776d63);font-size:.85rem;line-height:1.5}'
    + '.nwhat div{display:flex;gap:8px}.nwhat div b{color:var(--ink,#16120f);font-weight:600;flex:none}'
    + '.nact{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}'
    + '.nact button,.nact a{font:600 .78rem var(--body,sans-serif);padding:8px 14px;border-radius:999px;border:1.5px solid var(--lilac-2,#e3d3c0);background:#fff;color:var(--ink,#16120f);cursor:pointer;text-decoration:none;transition:all .25s var(--ease,ease)}'
    + '.nact button:hover,.nact a:hover{border-color:var(--purple,#a0704a);transform:translateY(-1px)}'
    + '.nact .pri{background:var(--grad);color:#fff;border-color:transparent}'
    + '.nact .dng{color:#a3392b;border-color:#f0cfc9}'
    + '.nmore{display:block;margin:4px auto 0;padding:9px 18px;border-radius:999px;border:1.5px solid var(--line,#ece4da);background:#fff;font:600 .8rem var(--body,sans-serif);color:var(--muted,#776d63);cursor:pointer}'
    + '.ntoast{position:fixed;z-index:9995;left:50%;bottom:max(22px,env(safe-area-inset-bottom,0px));translate:-50% 30px;opacity:0;max-width:calc(100vw - 32px);padding:12px 18px;border-radius:999px;background:#16120f;color:#fff;font:600 .86rem var(--body,sans-serif);box-shadow:0 18px 40px -12px rgba(0,0,0,.5);transition:all .4s var(--ease,ease);pointer-events:none}'
    + '.ntoast.on{opacity:1;translate:-50% 0}'
    + '@media(max-width:620px){.hbell{width:42px;height:42px}.npanel{left:10px!important;right:10px!important;width:auto}}'
    + '@media(prefers-reduced-motion:reduce){.hbell.ring svg,.hbadge.pop{animation:none}.npanel{transition:none}}';
  document.head.appendChild(css);

  /* ---------- estrutura ---------- */
  var wrap = document.createElement('div'); wrap.className = 'hnot'; wrap.hidden = true; wrap.setAttribute('data-noedit', '');
  wrap.innerHTML = '<button class="hbell" id="hBell" type="button" aria-label="Notificações" aria-haspopup="dialog" aria-expanded="false">' + svg('bell') + '<span class="hbadge" id="hBadge" hidden>0</span></button>';
  var acc = document.getElementById('hAcc');
  hact.insertBefore(wrap, acc || hact.firstChild);
  var bell = wrap.querySelector('#hBell'), badge = wrap.querySelector('#hBadge');

  var panel = document.createElement('div'); panel.className = 'npanel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Notificações'); panel.setAttribute('data-noedit', '');
  panel.innerHTML = '<div class="nhead"><h3>Notificações</h3><div class="ntabs" id="nTabs"><i></i>'
    + '<button type="button" data-t="n" class="on">Notificações <em id="nCount" hidden>0</em></button>'
    + '<button type="button" data-t="a">Agendamentos</button></div></div><div class="nbody" id="nBody"></div>';
  document.body.appendChild(panel);
  var toastEl = document.createElement('div'); toastEl.className = 'ntoast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl);
  var body = panel.querySelector('#nBody'), tabs = panel.querySelector('#nTabs'), countEl = panel.querySelector('#nCount');
  var toastT; function toast(m) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 4200); }

  /* ---------- estado ---------- */
  if (!firebase.apps.length) firebase.initializeApp(window.FB_CFG);
  var auth = firebase.auth(), db = firebase.firestore(), OWNER = (window.OWNER_EMAIL || '').toLowerCase();
  var S = { uid: '', admin: false, raw: [], groups: [], events: [], unsub: null, tab: 'n', filt: '', open: false, seen: 0, seenOpen: 0, first: true, top: 0, lim: {} };
  var seenKey = function () { return 'ma_notif_seen_' + S.uid; };
  function loadSeen() {
    var v = 0; try { v = +localStorage.getItem(seenKey()) || 0; } catch (e) {}
    S.seen = v || (Date.now() - 7 * 864e5); /* primeira vez: só conta a última semana */
  }
  function saveSeen(t) { S.seen = t; try { localStorage.setItem(seenKey(), String(t)); } catch (e) {} }
  var latestAt = function () { return S.events.reduce(function (m, e) { return Math.max(m, +e.at || 0); }, 0); };
  function markSeen() { var l = latestAt(); if (l > S.seen) { saveSeen(l); paintBadge(false); } }

  var maxTs = function (g, k) { return g.reduce(function (m, b) { return Math.max(m, +b[k] || 0); }, 0); };
  var shortWhat = function (b) { return b.items.length > 1 ? b.items.length + ' serviços' : b.items[0].name; };

  /* monta as notificações a partir dos agendamentos */
  function compute() {
    S.groups = AG.groups(S.raw).map(function (g) { return { g: g, b: AG.merge(g) }; });
    var ev = [], cutoff = Date.now() - 45 * 864e5;
    S.groups.forEach(function (x) {
      var g = x.g, b = x.b, st = b.status, manual = g.every(function (y) { return y.uid === 'manual'; });
      var by = g.some(function (y) { return y.cancelledBy; }), when = fmtDay(b.date) + ' às ' + b.t, who = (b.nome || '') + ' ' + (b.sobrenome || '');
      function add(k, at, title, text, go) { if (at && at > cutoff) ev.push({ k: k, at: at, title: title, text: text, go: go, id: b.id }); }
      if (S.admin) {
        if (manual) return;
        add('novo', +b.createdAt || maxTs(g, 'createdAt'), 'Novo agendamento', who.trim() + ' · ' + when + ' · ' + shortWhat(b), 'open');
        if (st === 'cancelado' && !by) add('no', maxTs(g, 'cancelledAt'), 'Agendamento cancelado pela cliente', who.trim() + ' · ' + when, 'no');
      } else {
        if (st === 'confirmado' || st === 'compareceu') add('ok', maxTs(g, 'confirmedAt'), 'Agendamento confirmado', when + ' · ' + shortWhat(b), 'ok');
        if (st === 'compareceu') add('att', maxTs(g, 'attendedAt'), 'Presença registrada', 'Obrigada pela visita! ' + when, 'att');
        var falta = g.some(function (y) { return y.cancelReason === 'falta'; });
        if (st === 'cancelado' && by) add('no', maxTs(g, 'cancelledAt'), falta ? 'Agendamento cancelado por não comparecimento ao local' : 'Agendamento cancelado pelo studio', when + '. O horário foi liberado.', 'no');
      }
    });
    ev.sort(function (a, b) { return b.at - a.at; });
    S.events = ev.slice(0, 40);
  }
  var unread = function () { return S.events.filter(function (e) { return e.at > S.seen; }).length; };

  function rel(at) {
    var d = Date.now() - at, m = Math.floor(d / 6e4);
    if (m < 1) return 'agora'; if (m < 60) return 'há ' + m + ' min';
    var h = Math.floor(m / 60); if (h < 24) return 'há ' + h + ' h';
    var dd = new Date(at); if (h < 48) return 'ontem'; return pad(dd.getDate()) + '/' + pad(dd.getMonth() + 1);
  }

  /* ---------- desenho ---------- */
  function paintBadge(ring) {
    var n = unread();
    badge.hidden = !n; badge.textContent = n > 9 ? '9+' : n;
    countEl.hidden = !n; countEl.textContent = n > 9 ? '9+' : n;
    bell.setAttribute('aria-label', n ? 'Notificações (' + n + ' novas)' : 'Notificações');
    if (ring && n) {
      bell.classList.remove('ring'); badge.classList.remove('pop'); void bell.offsetWidth; bell.classList.add('ring'); badge.classList.add('pop');
    }
  }
  function drawNotifs() {
    if (!S.events.length) {
      body.innerHTML = '<div class="nempty"><div class="nic">' + svg('bell') + '</div>Nenhuma notificação por enquanto.<br>' + (S.admin ? 'Novos agendamentos aparecem aqui.' : 'Quando o studio confirmar o seu horário, você é avisada aqui.') + '</div>';
      return;
    }
    body.innerHTML = S.events.map(function (e) {
      var isNew = e.at > S.seenOpen;
      return '<button type="button" class="nitem' + (isNew ? ' new' : '') + '" data-go="' + e.go + '"><span class="nic ' + e.k + '">' + svg(e.k === 'novo' ? 'novo' : e.k) + '</span>'
        + '<span class="ntx"><b>' + esc(e.title) + '</b><span>' + esc(e.text) + '</span><small>' + rel(e.at) + '</small></span></button>';
    }).join('');
  }
  function listFor(k) {
    var tk = todayKey();
    var l = S.groups.filter(function (x) { return KEY[x.b.status] === k; });
    var key = function (x) { return x.b.date + ' ' + x.b.t; };
    if (k === 'open' || k === 'ok') l.sort(function (a, b) { return key(a) < key(b) ? -1 : 1; }); /* próximos primeiro */
    else l.sort(function (a, b) { return key(a) < key(b) ? 1 : -1; }); /* mais recentes primeiro */
    if (k === 'ok') { /* agendamentos já passados e ainda não marcados ficam no fim */
      var up = l.filter(function (x) { return x.b.date >= tk; }), old = l.filter(function (x) { return x.b.date < tk; });
      l = up.concat(old);
    }
    return l;
  }
  function card(x) {
    var b = x.b, k = KEY[b.status], tk = todayKey();
    var what = b.items.length > 1
      ? b.items.map(function (i) { return '<div><b>' + esc(i.t) + '</b><span>' + esc(i.name) + '</span></div>'; }).join('') + '<div><b>Total</b><span>' + esc(b.price) + '</span></div>'
      : '<div><span>' + esc(b.items[0].name) + (b.price ? ' · ' + esc(b.price) : '') + '</span></div>';
    var acts = '';
    if (S.admin) {
      acts += '<a class="pri" target="_blank" rel="noopener" href="' + esc(new URL('./?v=' + b.id, location.href).href) + '">' + (k === 'open' ? 'Revisar e confirmar' : k === 'ok' ? 'Validar presença' : 'Detalhes') + '</a>';
      if (k === 'ok' || k === 'att' || k === 'no') acts += '<button type="button" data-print="' + esc(b.id) + '">Imprimir</button>';
    } else {
      if (k === 'ok' || k === 'att' || k === 'no') acts += '<button type="button" class="pri" data-print="' + esc(b.id) + '">Imprimir comanda</button>';
      if (k === 'open' && window.maWaLink) { var w = window.maWaLink(b.id); if (w) acts += '<a class="pri" target="_blank" rel="noopener" href="' + esc(w) + '">Confirmar por WhatsApp</a>'; }
      if (k === 'open' && b.date >= tk) acts += '<button type="button" class="dng" data-cancel="' + esc(b.id) + '">Cancelar</button>';
    }
    return '<div class="ncard"><div class="ncard-h"><b>' + esc(fmtDay(b.date)) + '<small>' + esc(b.items.length > 1 ? 'a partir das ' + b.t : 'às ' + b.t) + '</small></b><span class="npill ' + k + '">' + LABEL[k] + '</span></div>'
      + (S.admin ? '<p class="nwho">' + esc((b.nome || '') + ' ' + (b.sobrenome || '')) + ' <span style="font-weight:500;color:var(--muted,#776d63)">· ' + esc((b.wa ? 'WhatsApp ' : 'Tel. ') + (b.tel || '')) + '</span></p>' : '')
      + '<div class="nwhat">' + what + '</div>' + (acts ? '<div class="nact">' + acts + '</div>' : '') + '</div>';
  }
  function drawList() {
    var counts = {}; ORDER.forEach(function (k) { counts[k] = listFor(k).length; });
    if (!S.filt || !counts.hasOwnProperty(S.filt)) S.filt = counts.open ? 'open' : counts.ok ? 'ok' : counts.att ? 'att' : counts.no ? 'no' : 'open';
    var chips = '<div class="nchips">' + ORDER.map(function (k) { return '<button type="button" class="nchip' + (k === S.filt ? ' on' : '') + '" data-f="' + k + '">' + LABEL[k] + ' <b>' + counts[k] + '</b></button>'; }).join('') + '</div>';
    var l = listFor(S.filt), lim = S.lim[S.filt] || 15, shown = l.slice(0, lim);
    body.innerHTML = chips + (shown.length ? shown.map(card).join('') + (l.length > lim ? '<button type="button" class="nmore" data-more="1">Mostrar mais (' + (l.length - lim) + ')</button>' : '')
      : '<div class="nempty"><div class="nic">' + svg(S.filt) + '</div>Nenhum agendamento ' + (S.filt === 'open' ? 'em aberto' : LABEL[S.filt].toLowerCase()) + '.</div>');
  }
  function draw() {
    if (S.tab === 'n') drawNotifs(); else drawList();
    tabs.classList.toggle('t2', S.tab === 'a');
    [].forEach.call(tabs.querySelectorAll('button'), function (b) { b.classList.toggle('on', b.dataset.t === S.tab); });
  }

  /* ---------- abrir / fechar ---------- */
  function place() {
    var r = bell.getBoundingClientRect();
    panel.style.top = (r.bottom + 10) + 'px';
    panel.style.right = Math.max(10, window.innerWidth - r.right) + 'px';
    panel.style.left = 'auto';
  }
  function openP() {
    S.open = true; S.seenOpen = S.seen; place();
    panel.classList.add('on'); bell.setAttribute('aria-expanded', 'true');
    draw();
    markSeen();
  }
  function closeP() { S.open = false; panel.classList.remove('on'); bell.setAttribute('aria-expanded', 'false'); }
  bell.onclick = function (e) { e.stopPropagation(); S.open ? closeP() : openP(); };
  document.addEventListener('pointerdown', function (e) { if (S.open && !panel.contains(e.target) && !wrap.contains(e.target)) closeP(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.open) { closeP(); bell.focus(); } });
  window.addEventListener('resize', function () { if (S.open) place(); });
  window.addEventListener('scroll', function () { if (S.open) place(); }, { passive: true });

  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-t]'); if (!b) return;
    S.tab = b.dataset.t; body.scrollTop = 0; draw();
    if (S.tab === 'n') markSeen();
  });

  var findGroup = function (id) {
    var one = S.raw.filter(function (x) { return x.id === id; })[0];
    return one ? S.raw.filter(function (x) { return AG.groupKey(x) === AG.groupKey(one); }) : [];
  };
  body.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-f],[data-more],[data-print],[data-cancel]'); if (!t) return;
    if (t.dataset.go) { S.tab = 'a'; S.filt = t.dataset.go; body.scrollTop = 0; draw(); return; }
    if (t.dataset.f) { S.filt = t.dataset.f; body.scrollTop = 0; drawList(); return; }
    if (t.dataset.more) { S.lim[S.filt] = (S.lim[S.filt] || 15) + 15; drawList(); return; }
    if (t.dataset.print) {
      var g = findGroup(t.dataset.print); if (g.length && window.printComanda) printComanda(Object.assign({}, AG.merge(g), { cancelReason: (g.find(function (d) { return d.cancelReason; }) || {}).cancelReason || null }), window.studioInfo ? studioInfo(document) : {});
      return;
    }
    if (t.dataset.cancel) cancel(t.dataset.cancel);
  });

  function cancel(id) {
    var list = findGroup(id).filter(function (x) { return x.status !== 'cancelado'; }); if (!list.length) return;
    var many = list.length > 1;
    UI.confirm(many ? 'Os ' + list.length + ' serviços serão cancelados e os horários liberados.' : 'O horário será liberado e outra pessoa poderá reservá-lo.', { title: 'Cancelar agendamento?', ok: 'Cancelar agendamento', cancel: 'Manter', danger: true }).then(function (yes) {
      if (!yes) return;
      var batch = db.batch();
      list.forEach(function (b) {
        batch.update(db.doc('bookings/' + b.id), { status: 'cancelado', cancelledAt: Date.now() });
        batch.delete(db.doc('slots/' + b.date + '_' + b.t.replace(':', '')));
      });
      batch.commit().then(function () { toast('Agendamento cancelado'); }).catch(function () { toast('Não foi possível cancelar'); });
    });
  }

  /* ---------- dados em tempo real ---------- */
  function stop() { if (S.unsub) S.unsub(); S.unsub = null; S.raw = []; S.groups = []; S.events = []; S.first = true; }
  function listen(all) {
    var q = all ? db.collection('bookings') : db.collection('bookings').where('uid', '==', S.uid);
    S.unsub = q.onSnapshot(function (s) {
      var prev = S.events.length ? S.events[0].at : 0, was = S.first;
      S.raw = s.docs.map(function (d) { var o = d.data(); o.id = d.id; return o; });
      compute(); S.first = false;
      var top = S.events.length ? S.events[0] : null;
      var fresh = !was && top && top.at > prev && top.at > S.seen;
      paintBadge(!!fresh);
      if (fresh && !(top.k === 'ok' && !S.admin)) toast(top.title + (S.admin && top.k === 'novo' ? ': ' + top.text.split(' · ')[0] : ''));
      if (S.open) { if (S.tab === 'n') markSeen(); draw(); }
    }, function (err) {
      /* administradora sem permissão para ler tudo: cai para as reservas da própria conta */
      if (all) { stop(); S.admin = false; listen(false); }
    });
  }
  function isAdmin(u) {
    var em = (u.email || '').toLowerCase();
    if (em === OWNER && u.emailVerified) return Promise.resolve(true);
    return db.doc('admins/' + em).get().then(function (s) { return s.exists; }).catch(function () { return false; });
  }
  auth.onAuthStateChanged(function (u) {
    stop(); closeP();
    if (!u) { wrap.hidden = true; S.uid = ''; return; }
    S.uid = u.uid; S.admin = false; S.tab = 'n'; S.filt = ''; S.lim = {}; loadSeen();
    wrap.hidden = false; paintBadge(false);
    var mine = u.uid;
    isAdmin(u).then(function (ok) {
      if (S.uid !== mine) return; /* trocou de conta enquanto verificava */
      S.admin = !!ok; listen(!!ok);
    });
  });
})();
