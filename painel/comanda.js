/* Comanda de agendamento: página elegante para imprimir (usa um iframe oculto, sem pop-up).
   Usada pelo site (cliente), pela página confirmar.html e pelo painel. */
(function () {
  var DAYN = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  var MONN = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* lê endereço e telefone que já estão no site (rodapé / onde estamos) */
  window.studioInfo = function (doc) {
    try {
      /* o editor do painel põe atributos nas quebras de linha (<br data-eid>), por isso aceita qualquer <br> */
      var clean = function (id) {
        var el = doc.getElementById(id); if (!el) return '';
        var box = doc.createElement('textarea');
        box.innerHTML = el.innerHTML.replace(/<br[^>]*>|<\/(div|p)>/gi, '\n').replace(/<[^>]+>/g, '');
        return box.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).join(' · ');
      };
      /* usa o endereço do bloco "Onde estamos"; o do rodapé fica como reserva */
      var main = [clean('gAddr1'), clean('gAddr2')].filter(Boolean).join(' · ');
      return { addr: main || clean('gAddrF'), tel: clean('locTel') };
    } catch (x) { return {}; }
  };

  /* link do WhatsApp: no celular usa wa.me; no computador usa o WhatsApp Web (o aplicativo de Windows troca os emojis por “�”) */
  window.waUrl = function (num, text) {
    var mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''), t = encodeURIComponent(text);
    return mob ? 'https://wa.me/' + num + '?text=' + t : 'https://web.whatsapp.com/send?phone=' + num + '&text=' + t;
  };

  /* link que o QR Code da comanda abre: confirmar.html?v=CODIGO (a administradora lê com a câmera do celular).
     Funciona tanto a partir do site quanto do painel e da página de confirmação. */
  window.verifyUrl = function (id) {
    var u = new URL(location.href); u.hash = ''; u.search = '';
    u.pathname = u.pathname.replace(/\/painel\/[^\/]*$/, '/').replace(/[^\/]*$/, '');
    return u.href + '?v=' + encodeURIComponent(id);
  };

  window.comandaHTML = function (b, o) {
    o = o || {};
    var addr = o.addr || 'R. Gonçalves Crespo, nº 388 · Vila Adélia, Sorocaba – SP · CEP 18080-140';
    var parts = addr.split(' · ');
    var tel = o.tel || '(15) 99605-4322';
    var ok = b.status === 'confirmado' || b.status === 'compareceu';
    var p = String(b.date).split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
    var code = String(b.id || '').slice(-6).toUpperCase();
    var contato = (b.wa ? 'WhatsApp ' : 'Telefone ') + (b.tel || '');
    var many = !!(b.items && b.items.length > 1);
    /* carimbo no canto superior direito conforme a situação do agendamento */
    var S = b.status, st = [], WARN = '#b0842a', OKC = '#2e6b43', NOC = '#a3392b', DONE = '#8f5f3a';
    if (S === 'cancelado') st.push(['Cancelado', b.cancelReason === 'falta' ? 'Não compareceu ao local' : '', NOC]);
    else {
      var pctTxt = (b.payPct || 30) + '%';
      st.push(S === 'pendente' ? ['Aguardando Pagamento', 'Sinal de ' + pctTxt, WARN] : ['Pago', b.paymentId ? 'Pix · Sinal de ' + pctTxt : 'Sinal de 30%', OKC]);
      if (S === 'compareceu') st.push(['Serviço realizado', 'Obrigado pela preferência!', DONE]);
    }
    var stamps = '<div class="stamps">' + st.map(function (x) { return '<div class="st" style="color:' + x[2] + ';border-color:' + x[2] + '">' + e(x[0]) + (x[1] ? '<small>' + e(x[1]) + '</small>' : '') + '</div>'; }).join('') + '</div>';
    /* linha de sinal abaixo da confirmação: sem API, o sinal de 30% é obrigatório; com API, mostra que foi pago */
    var sinal = (function (p) { var m = String(p || '').replace(/\s/g, '').match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/); if (!m) return ''; return 'R$ ' + (parseFloat(m[1].replace(/\./g, '') + '.' + (m[2] || '0')) * 0.3).toFixed(2).replace('.', ','); })(b.price);
    var dep = (o.payOn || b.paymentId) ? (ok ? '<div class="dep">Pagamento de ' + (b.payPct || 30) + '% efetuado por Pix</div>' : '') : (S === 'cancelado' ? '' : '<div class="dep">Confirmação apenas mediante ao pagamento de 30% do valor total' + (sinal ? ' (' + e(sinal) + ')' : '') + '</div>');
    var qr = ''; /* QR Code só para agendamento confirmado: é ele que prova que a comanda é verdadeira */
    try { if ((ok || S === 'cancelado') && b.id && window.QR) qr = QR.svg(o.vurl || verifyUrl(b.id)); } catch (x) { qr = ''; }
    var rows = [['Cliente', (b.nome || '') + ' ' + (b.sobrenome || '')]].concat(
      many ? b.items.map(function (x) { return [x.t, x.name + (x.price ? ' — ' + x.price : '')]; }).concat([['Total', b.price]])
        : [['Serviço', (b.svcName || '') + (b.opt ? ' · ' + b.opt : '')], b.price ? ['Valor', b.price] : null],
      [['Data', DAYN[dt.getDay()] + ', ' + dt.getDate() + ' de ' + MONN[dt.getMonth()] + ' de ' + dt.getFullYear()],
        many ? null : ['Horário', b.t], ['Contato', contato]]
    ).filter(Boolean).map(function (r) { return '<tr><th>' + e(r[0]) + '</th><td' + (r[0] === 'Valor' || r[0] === 'Total' ? ' class="val"' : '') + '>' + e(r[1]) + '</td></tr>'; }).join('');

    return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comanda · Marta Andreolli</title>'
      + '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;600;700&display=swap" rel="stylesheet">'
      + '<style>'
      + '@page{size:A4 portrait;margin:0}'
      + '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
      + 'html,body{margin:0;padding:0;background:#fff}'
      + 'body{width:210mm;height:297mm;display:flex;align-items:center;justify-content:center;font-family:Manrope,system-ui,-apple-system,"Segoe UI",sans-serif;color:#16120f}'
      + '.sheet{position:relative;width:202mm;height:289mm;background:linear-gradient(165deg,#fbf6ef 0%,#fff 58%);border-radius:5mm}'
      + '.frame{position:absolute;inset:0;border:.4mm solid #b88555;border-radius:5mm}'
      + '.frame:after{content:"";position:absolute;inset:1.8mm;border:.2mm solid #e3d3c0;border-radius:3.6mm}'
      + '.in{position:relative;height:100%;padding:11mm 11mm 9mm;display:flex;flex-direction:column;align-items:center;text-align:center}'
      + '.mono{width:15mm;height:15mm;border-radius:50% 50% 50% 3mm;background:linear-gradient(135deg,#b88555,#8f5f3a 55%,#5c3a22);color:#fff;display:flex;align-items:center;justify-content:center;font:500 8mm/1 "Cormorant Garamond",Georgia,serif}'
      + '.brand{margin-top:3.2mm;font-weight:700;font-size:3.3mm;letter-spacing:.34em;text-transform:uppercase;padding-left:.34em}'
      + '.tag{white-space:nowrap;margin-top:1mm;font-size:2.7mm;letter-spacing:.14em;color:#776d63;text-transform:uppercase}'
      + '.orn{display:flex;align-items:center;gap:3mm;width:64%;margin:5mm 0 5mm}.orn i{flex:1;height:.25mm;background:#d9c2a6}.orn b{width:1.7mm;height:1.7mm;transform:rotate(45deg);background:#b88555}'
      + '.seal{width:13mm;height:13mm;border-radius:50%;background:linear-gradient(135deg,#b88555,#8f5f3a);display:flex;align-items:center;justify-content:center}'
      + 'h1{white-space:nowrap;margin:4mm 0 1.6mm;font:italic 500 10.5mm/1.02 "Cormorant Garamond",Georgia,serif;color:#16120f}'
      + '.hi{max-width:92mm;font-size:3.3mm;line-height:1.5;color:#776d63}'
      + '.when{display:flex;margin:6mm 0 4mm;border:.25mm solid #e3d3c0;border-radius:3.5mm;background:#fff;overflow:hidden}'
      + '.when>div{padding:4mm 8mm;display:flex;flex-direction:column;align-items:center;justify-content:center}'
      + '.when .d{border-right:.25mm solid #e3d3c0}'
      + '.when small{font-size:2.5mm;letter-spacing:.18em;text-transform:uppercase;color:#a0704a;font-weight:700}'
      + '.when b{font:500 14mm/1 "Cormorant Garamond",Georgia,serif;color:#16120f}'
      + '.when em{font-style:normal;font-size:3mm;color:#776d63}'
      + 'table{width:100%;border-collapse:collapse;margin-top:2mm;text-align:left}'
      + 'th{width:26%;padding:2.6mm 0;font-size:2.5mm;letter-spacing:.16em;text-transform:uppercase;color:#a0704a;font-weight:700;border-bottom:.2mm solid #ece4da;vertical-align:top}'
      + 'td.val{font:500 6mm/1 "Cormorant Garamond",Georgia,serif;color:#8f5f3a}'
      + 'td{padding:2.4mm 0;font-size:3.5mm;font-weight:600;border-bottom:.2mm solid #ece4da;text-align:right}'
      + '.foot{margin-top:auto;width:100%;padding-top:5mm}'
      + '.note{font-size:2.9mm;line-height:1.5;color:#776d63;max-width:96mm;margin:0 auto}'
      + '.addr{margin-top:4mm;font-size:3mm;font-weight:600}.addr span{display:block;font-weight:400;color:#776d63;margin-top:.8mm}'
      + '.code{margin-top:4mm;font-size:2.5mm;letter-spacing:.22em;text-transform:uppercase;color:#b9a590}'
      + '.ver{margin-top:3.2mm;display:flex;align-items:center;justify-content:center;gap:4.5mm;text-align:left}'
      + '.ver .qr{flex:none;width:27mm;height:27mm;padding:2.2mm;background:#fff;border:.3mm solid #e3d3c0;border-radius:2mm}'
      + '.ver .qr svg{display:block;width:100%;height:100%}'
      + '.ver .vt{max-width:58mm;font-size:2.6mm;line-height:1.45;color:#776d63}'
      + '.ver .vt b{display:block;margin-bottom:.8mm;font-size:2.7mm;letter-spacing:.2em;text-transform:uppercase;color:#a0704a}'
      + '.ver .vt em{display:block;margin-top:1mm;font-style:normal;font-weight:700;letter-spacing:.16em;color:#16120f}'
      + '.thanks{margin-top:3mm;font:italic 500 5mm/1 "Cormorant Garamond",Georgia,serif;color:#8f5f3a}'
      + '.stamps{position:absolute;top:9mm;right:10mm;z-index:2;display:flex;flex-direction:column;align-items:flex-end;gap:2.6mm;transform:rotate(-9deg);pointer-events:none;mix-blend-mode:multiply}'
      + '.st{border:1mm double;border-radius:2mm;padding:1.6mm 3.2mm;font:800 4mm/1.05 Manrope,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;text-align:center;background:transparent;white-space:nowrap;opacity:.9;text-shadow:.15mm 0 0 currentColor}'
      + '.st small{display:block;font:700 2.3mm/1.2 Manrope,system-ui,sans-serif;letter-spacing:.06em;text-transform:none;margin-top:.8mm}'
      + '.dep{margin-top:2.6mm;font-size:2.7mm;font-weight:700;color:#8f5f3a}'
      + '.in>*{flex-shrink:0}.in>.orn{margin:3.5mm 0}.in>.when{margin:4mm 0 2mm}th,td{line-height:1.3}.in>.foot{padding-top:3mm}'
      + (many || qr ? 'td{font-size:3mm;padding:1.7mm 0}th{padding:1.9mm 0}td.val{font-size:5mm}.orn{margin:3mm 0}h1{font-size:8.5mm;margin-top:1mm}.when{margin:3mm 0 1mm}.when>div{padding:2.5mm 8mm}.when b{font-size:11mm}.note{font-size:2.6mm}' : '')
      + (many && b.items.length > 4 ? 'td{font-size:2.8mm;padding:1.1mm 0}th{padding:1.2mm 0}td.val{font-size:4.4mm}.in{padding-top:8mm}.mono{width:12mm;height:12mm;font-size:6.5mm}.orn{margin:2mm 0}.when{margin:2mm 0 0}.when>div{padding:1.6mm 7mm}.when b{font-size:9mm}.ver .qr{width:24mm;height:24mm;padding:1.8mm}.addr{margin-top:2.5mm}.thanks{margin-top:2mm}' : '')
      + '</style></head><body><div class="sheet"><div class="frame"></div>' + stamps + '<div class="in">'
      + '<div class="mono">M</div><div class="brand">Marta Andreolli</div><div class="tag">Studio de beleza</div>'
      + '<div class="orn"><i></i><b></b><i></i></div>'
      + (ok && !many ? '<div class="seal"><svg viewBox="0 0 16 16" width="7mm" height="7mm" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg></div>' : '')
      + '<h1>' + (S === 'cancelado' ? 'Agendamento cancelado' : ok ? 'Agendamento confirmado' : 'Agendamento reservado') + '</h1>'
      + '<p class="hi">' + (S === 'cancelado' ? (b.cancelReason === 'falta' ? 'Olá, ' + e(b.nome) + '. Este agendamento foi cancelado por não comparecimento ao local.' : 'Olá, ' + e(b.nome) + '. Este agendamento foi cancelado.') : ok ? 'Tudo certo, ' + e(b.nome) + '! Seu horário está garantido. Apresente esta comanda ao chegar.' : 'Olá, ' + e(b.nome) + '. Seu horário está reservado e aguarda a confirmação do studio.') + '</p>'
      + '<div class="when"><div class="d"><small>' + e(MONN[dt.getMonth()].slice(0, 3)) + '</small><b>' + ('0' + dt.getDate()).slice(-2) + '</b><em>' + e(DAYN[dt.getDay()]) + '</em></div>'
      + '<div><small>' + (many ? 'Início' : 'Horário') + '</small><b>' + e(b.t) + '</b><em>' + e(many ? b.items.length + ' serviços' : b.svcName || '') + '</em></div></div>'
      + '<table>' + rows + '</table>'
      + '<div class="foot"><p class="note">Chegue com alguns minutos de antecedência. Se houver qualquer imprevisto, avise com antecedência pelo WhatsApp para podermos reorganizar a agenda.</p>'
      + '<div class="addr">' + e(parts[0]) + (parts.length > 1 ? '<span>' + e(parts.slice(1).join(' · ')) + '</span>' : '') + '<span>' + e(tel) + '</span></div>'
      + dep + '<div class="thanks">Obrigada pela confiança</div>'
      + (qr ? '<div class="ver"><div class="qr">' + qr + '</div><div class="vt"><b>Verificação</b>' + (S === 'cancelado' ? 'Esta comanda está cancelada e não é válida para atendimento.' : 'Apresente este código ao chegar. O studio lê o QR Code para confirmar que este agendamento existe e registrar a sua presença.') + '<em>Comanda nº ' + e(code) + '</em></div></div>'
        : code ? '<div class="code">Comanda nº ' + e(code) + '</div>' : '')
      + '</div></div></div></body></html>';
  };

  /* imprime sem abrir pop-up: escreve a comanda em um iframe invisível e chama print() */
  var printNow = function (b, o) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0';
    document.body.appendChild(f);
    var w = f.contentWindow, d = w.document;
    d.open(); d.write(window.comandaHTML(b, o)); d.close();
    var fontsReady = (d.fonts && d.fonts.ready) ? Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 1800); })]) : Promise.resolve();
    setTimeout(function () {
      fontsReady.then(function () {
        try { w.focus(); w.print(); } catch (x) { window.UI ? UI.alert('Não foi possível abrir a impressão neste aparelho.', { kind: 'warn', title: 'Impressão indisponível' }) : null; }
        setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 60000);
      });
    }, 250);
  };

  /* PDF: gera o arquivo no próprio navegador (bibliotecas carregadas sob demanda) */
  var libs = {};
  var loadLib = function (url, key) {
    return libs[key] || (libs[key] = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = url; sc.onload = res;
      sc.onerror = function () { rej(new Error('não foi possível carregar o gerador de PDF (verifique a internet)')); };
      document.head.appendChild(sc);
    }));
  };
  /* desenha a comanda numa imagem (base do PDF e da versão em imagem) */
  var renderCanvas = async function (b, o, prog) {
    prog = prog || function () {};
    prog(1, 'Preparando o gerador');
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0';
    document.body.appendChild(f);
    try {
      var d = f.contentWindow.document; d.open(); d.write(window.comandaHTML(b, o)); d.close();
      await new Promise(function (r) { setTimeout(r, 400); });
      if (d.fonts && d.fonts.ready) await Promise.race([d.fonts.ready, new Promise(function (r) { setTimeout(r, 1800); })]);
      prog(2, 'Montando a comanda');
      var sheet = d.querySelector('.sheet'), canvas = null;
      /* motor principal: desenha a comanda como o navegador mostra (fontes, bordas e espaçamentos) */
      try {
        await loadLib('https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js', 'h2i');
        if (window.htmlToImage && window.htmlToImage.toCanvas) {
          canvas = await window.htmlToImage.toCanvas(sheet, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true, width: sheet.offsetWidth, height: sheet.offsetHeight });
        }
      } catch (err) { canvas = null; }
      /* reserva caso o motor principal não carregue */
      if (!canvas) {
        await loadLib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'h2c');
        canvas = await window.html2canvas(sheet, { scale: 2, backgroundColor: '#ffffff', useCORS: true, windowWidth: 794 });
      }
      prog(3, 'Desenhando a página');
      return canvas;
    } finally { if (f.parentNode) f.parentNode.removeChild(f); }
  };
  var fileBase = function (b) { return String(b.nome || 'cliente').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + (b.date || ''); };
  var makePdf = async function (b, o, prog) {
    var canvas = await renderCanvas(b, o, prog);
    await loadLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'jspdf'); (prog || function () {})(4, 'Criando o PDF');
    var W2 = canvas.width / 2, H2 = canvas.height / 2;
    var pdf = new window.jspdf.jsPDF({ unit: 'px', format: [W2, H2], orientation: 'portrait' });
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, W2, H2); (prog || function () {})(5, 'Finalizando o arquivo');
    return new File([pdf.output('blob')], 'comanda-' + fileBase(b) + '.pdf', { type: 'application/pdf' });
  };
  var makeImage = async function (b, o, prog) {
    var canvas = await renderCanvas(b, o, prog); (prog || function () {})(4, 'Criando a imagem');
    var blob = await new Promise(function (res) { canvas.toBlob(res, 'image/png'); });
    return new File([blob], 'comanda-' + fileBase(b) + '.png', { type: 'image/png' });
  };
  /* entrega o arquivo: menu de compartilhar do aparelho, ou download se não houver */
  var shareFile = async function (file) {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Comanda' }); return;
    }
    var url = URL.createObjectURL(file), a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  };
  var sharePdf = async function (b, o, prog) { var f = await makePdf(b, o, prog); (prog || function () {})(6, 'Pronto'); await shareFile(f); };
  var shareImage = async function (b, o, prog) { var f = await makeImage(b, o, prog); (prog || function () {})(5, 'Pronto'); await shareFile(f); };

  /* ao clicar em Imprimir, a pessoa escolhe entre imprimir ou compartilhar em PDF */
  var BTN = 'padding:14px;border-radius:14px;border:1px solid #e6ddd2;background:#faf6f0;font:600 15px system-ui,sans-serif;color:#16120f;cursor:pointer';
  var BTN_MAIN = 'padding:14px;border-radius:14px;border:0;background:linear-gradient(135deg,#b88555,#8f5f3a);font:600 15px system-ui,sans-serif;color:#fff;cursor:pointer';
  var chooser = function (b, o) {
    var old = document.getElementById('cmChoose'); if (old) old.remove();
    var wrap = document.createElement('div'); wrap.id = 'cmChoose';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(22,18,15,.45);display:flex;align-items:center;justify-content:center;padding:20px';
    wrap.innerHTML = '<div style="background:#fff;border-radius:20px;padding:22px;max-width:340px;width:100%;box-shadow:0 30px 60px -30px rgba(0,0,0,.5)">'
      + '<h3 style="margin:0 0 6px;font:700 18px system-ui,sans-serif;color:#16120f">Comanda</h3>'
      + '<p style="margin:0 0 16px;font:400 14px system-ui,sans-serif;color:#6b625a">Como você quer usar a comanda?</p>'
      + '<div style="display:grid;gap:10px">'
      + '<button type="button" data-c="pdf" style="' + BTN_MAIN + '">Compartilhar em PDF</button>'
      + '<button type="button" data-c="img" style="' + BTN_MAIN + '">Compartilhar como imagem</button>'
      + '<button type="button" data-c="print" style="' + BTN + '">Imprimir</button>'
      + '<button type="button" data-c="x" style="' + BTN + '">Cancelar</button>'
      + '</div><p data-msg style="font:400 13px system-ui,sans-serif;color:#6b625a;margin:12px 0 0"></p></div>';
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); };
    wrap.onclick = async function (e) {
      if (e.target === wrap) return close();
      var k = e.target.closest && e.target.closest('[data-c]'); if (!k) return;
      var c = k.dataset.c;
      if (c === 'x') return close();
      if (c === 'print') { close(); printNow(b, o); return; }
      var box = wrap.firstChild, steps = 6, t0 = Date.now();
      box.innerHTML = '<h3 style="margin:0 0 6px;font:700 18px system-ui,sans-serif;color:#16120f">Gerando ' + (c === 'img' ? 'imagem' : 'PDF') + '</h3>'
        + '<p style="margin:0 0 14px;font:400 14px system-ui,sans-serif;color:#6b625a">Aguarde um instante, estamos preparando a comanda.</p>'
        + '<div style="height:10px;border-radius:999px;background:#f1ebe3;overflow:hidden"><i data-bar style="display:block;height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#b88555,#8f5f3a);transition:width .35s ease"></i></div>'
        + '<p data-step style="margin:10px 0 0;font:400 13px system-ui,sans-serif;color:#6b625a">Iniciando…</p>';
      var bar = box.querySelector('[data-bar]'), lab = box.querySelector('[data-step]');
      var prog = function (n, text) { bar.style.width = Math.round(n / steps * 100) + '%'; lab.textContent = text + ' (' + n + ' de ' + steps + ')'; };
      var kind = c === 'img' ? 'imagem' : 'PDF';
      lab.textContent = 'Iniciando…';
      try { if (c === 'img') await shareImage(b, o, prog); else await sharePdf(b, o, prog); close(); }
      catch (err) {
        if (err && err.name === 'AbortError') return close();
        box.innerHTML = '<h3 style="margin:0 0 6px;font:700 18px system-ui,sans-serif;color:#16120f">Não foi possível gerar o PDF</h3>'
          + '<p style="margin:0 0 16px;font:400 14px system-ui,sans-serif;color:#6b625a">' + String(err && err.message || err).replace(/[<>&]/g, '') + '</p>'
          + '<button type="button" data-c="x" style="' + BTN + ';width:100%">Fechar</button>';
      }
    };
  };
  window.printComanda = function (b, o) { chooser(b, o); };
})();
