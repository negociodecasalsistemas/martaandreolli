/* Animações que dependem de rolagem, mouse ou tempo. Não roda no editor do painel nem com "reduzir movimento". */
(function () {
  if (/[?&]admin=1/.test(location.search)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement; root.classList.add('fx');
  var fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
  var make = function (tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.setAttribute('data-noedit', ''); if (html) e.innerHTML = html; return e; };

  /* abertura (só na primeira visita da sessão) */
  var seen = false; try { seen = sessionStorage.getItem('ma_intro'); sessionStorage.setItem('ma_intro', '1'); } catch (e) {}
  if (!seen && location.hash !== '#agendar') {
    var intro = make('div', 'fx-intro', '<i>M</i><span>Marta Andreolli</span>'); intro.setAttribute('aria-hidden', 'true');
    document.body.appendChild(intro); setTimeout(function () { intro.remove(); }, 2200);
  }

  /* barra de leitura, voltar ao topo e paralaxe */
  var bar = make('div', 'fx-bar'), top = make('button', 'fx-top', '<svg viewBox="0 0 20 20"><path d="M10 16V4M5 9l5-5 5 5"/></svg>');
  top.type = 'button'; top.setAttribute('aria-label', 'Voltar ao topo');
  top.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
  document.body.appendChild(bar); document.body.appendChild(top);
  var tick = false;
  function onScroll() {
    tick = false;
    var y = window.scrollY, max = root.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    top.classList.toggle('on', y > 600);
    if (y < 900) { var stage = $('.stage'); if (stage && window.innerWidth > 980) stage.style.translate = '0 ' + (y * .09) + 'px'; }
    var now = '';
    $$('main section[id]').forEach(function (s) { if (s.getBoundingClientRect().top < window.innerHeight * .4) now = s.id; });
    $$('.nav a').forEach(function (a) { a.classList.toggle('fx-now', a.getAttribute('href') === '#' + now); });
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* surgimento ao rolar (inclui itens recriados pelo painel) */
  if ('IntersectionObserver' in window) {
    var done = new WeakSet();
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (x) {
        if (!x.isIntersecting) return;
        var el = x.target; io.unobserve(el); el.classList.add('fx-in');
        /* remove as classes no fim para não atrapalhar os efeitos de mouse */
        setTimeout(function () { el.classList.remove('fx-rv', 'fx-in', 'fx-left', 'fx-right', 'fx-zoom'); el.style.removeProperty('--d'); }, 1700);
      });
    }, { threshold: .12 });
    var RULES = [['.sec-head>*', ''], ['#svcGrid .card', ''], ['#mosaic .tile', 'fx-zoom'], ['.about-art', 'fx-left'], ['.about .wrap>div:last-child>*', 'fx-right'], ['#teamGrid .pro', ''], ['.gsum', 'fx-left'], ['.marq', 'fx-right'], ['.loc-card', 'fx-left'], ['.map-frame', 'fx-right'], ['.band .box', 'fx-zoom'], ['.foot>div', '']];
    var scan = function () {
      RULES.forEach(function (r) {
        $$(r[0]).forEach(function (el) {
          if (done.has(el)) return; done.add(el);
          var i = [].indexOf.call(el.parentNode.children, el);
          el.style.setProperty('--d', (Math.min(i, 7) % 4 * .12) + 's');
          el.classList.add('fx-rv'); if (r[1]) el.classList.add(r[1]);
          io.observe(el);
        });
      });
    };
    scan();
    var mo = new MutationObserver(scan);
    ['#svcGrid', '#mosaic', '#teamGrid'].forEach(function (s) { var el = $(s); if (el) mo.observe(el, { childList: true }); });

    /* números que contam */
    var count = new IntersectionObserver(function (list) {
      list.forEach(function (x) {
        if (!x.isIntersecting) return;
        var el = x.target; count.unobserve(el);
        var full = el.textContent, m = full.match(/\d[\d.]*(,\d+)?/); if (!m || el.children.length) return;
        var dec = m[1] ? m[1].length - 1 : 0, end = parseFloat(m[0].replace(/\./g, '').replace(',', '.')), t0 = null, last = full;
        var step = function (t) {
          if (el.textContent !== last) return; /* o conteúdo foi atualizado pelo painel ou pelo Google */
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / 1600), v = end * (1 - Math.pow(1 - p, 3));
          last = p < 1 ? full.replace(m[0], v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })) : full;
          el.textContent = last; if (p < 1) requestAnimationFrame(step);
        };
        setTimeout(function () { last = full = el.textContent; m = full.match(/\d[\d.]*(,\d+)?/); if (m) requestAnimationFrame(step); }, 1500);
      });
    });
    $$('.proof b').forEach(function (el) { count.observe(el); });
  }

  /* pétalas flutuando no topo */
  var hero = $('#hero');
  if (hero) {
    hero.style.overflow = 'hidden';
    for (var i = 0; i < (window.innerWidth < 620 ? 7 : 14); i++) {
      var p = make('span', 'fx-spark'); p.setAttribute('aria-hidden', 'true');
      p.style.cssText = '--s:' + (6 + Math.random() * 10) + 'px;--x:' + (Math.random() * 100) + '%;--t:' + (9 + Math.random() * 9) + 's;--w:' + (-Math.random() * 14) + 's;--dx:' + (Math.random() * 160 - 80) + 'px';
      hero.appendChild(p);
    }
  }

  /* inclinação 3D que segue o mouse */
  if (fine) {
    var tilted = null;
    document.addEventListener('pointermove', function (e) {
      var el = e.target.closest ? e.target.closest('#teamGrid .pro, #mosaic .tile, .gsum, .val') : null;
      if (tilted && tilted !== el) { tilted.style.transform = ''; tilted = null; }
      if (!el || el.classList.contains('fx-rv')) return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = 'perspective(700px) rotateX(' + (-y * 7) + 'deg) rotateY(' + (x * 7) + 'deg) translateY(-4px)'; tilted = el;
    }, { passive: true });
  }

  /* onda ao clicar */
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest ? e.target.closest('.btn, .pill, .gbtn, .opt, .cal-nav') : null; if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, w = make('span', 'fx-ripple');
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.style.overflow = 'hidden';
    w.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
    b.appendChild(w); setTimeout(function () { w.remove(); }, 700);
  });

  /* destaque no resumo quando um dado muda */
  $$('.sum b[id^="sum"]').forEach(function (el) {
    var last = el.textContent;
    new MutationObserver(function () { if (el.textContent === last) return; last = el.textContent; el.classList.remove('fx-bump'); void el.offsetWidth; el.classList.add('fx-bump'); }).observe(el, { childList: true });
  });
})();
