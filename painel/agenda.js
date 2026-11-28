/* Motor de horários (usado pelo site, pelo painel e pela página de confirmação).
   Calcula a grade do dia, a duração de cada serviço, os conflitos e o próximo horário livre. */
(function (root) {
  var DEF = { durMode: 'fixa', each: 120, mode: 'fixo', start: '08:00', last: '18:00', close: '20:00', step: 120, lead: 60, week: [0, 1, 2, 3, 4, 5, 6] };
  var WD = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

  var pad = function (n) { return ('0' + n).slice(-2); };
  var isTime = function (t) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(t || ''); };
  var toMin = function (t) { return +String(t).slice(0, 2) * 60 + +String(t).slice(3, 5); };
  var toT = function (m) { return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); };
  var keyOf = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var fromKey = function (k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };

  /* "2h", "1h15", "1h 30min", "1:30", "90 min", "90", "1,5h" -> minutos (0 = não informado) */
  function parseDur(v) {
    if (typeof v === 'number') return v > 0 ? Math.round(v) : 0;
    var s = String(v || '').toLowerCase().replace(/\s+/g, '').replace(',', '.'), m;
    if (!s) return 0;
    if ((m = s.match(/^(\d{1,2}):([0-5]\d)$/))) return +m[1] * 60 + +m[2];
    if ((m = s.match(/^(\d+(?:\.\d+)?)(?:h|hr|hrs|hora|horas)(?:e?(\d{1,2})(?:m|min|minutos)?)?$/))) return Math.round(+m[1] * 60 + +(m[2] || 0));
    if ((m = s.match(/^(\d+)(?:m|min|mins|minutos)?$/))) return +m[1] <= 12 && !/m/.test(s) ? +m[1] * 60 : +m[1];
    return 0;
  }
  function fmtDur(n) {
    var h = Math.floor(n / 60), m = n % 60;
    return h ? h + 'h' + (m ? pad(m) : '') : m + ' min';
  }

  function config(h) {
    h = h || {};
    var step = +h.step >= 5 ? +h.step : DEF.step;
    return {
      mode: /^(fixo|servico|manual)$/.test(h.mode) ? h.mode : DEF.mode,
      start: isTime(h.start) ? h.start : DEF.start,
      last: isTime(h.last) ? h.last : DEF.last,
      close: h.close === '' ? '' : isTime(h.close) ? h.close : DEF.close,
      step: step,
      durMode: h.durMode === 'servico' ? 'servico' : 'fixa',
      each: +h.each >= 5 ? +h.each : DEF.each,
      lead: h.lead === 0 || +h.lead > 0 ? +h.lead : DEF.lead,
      week: Array.isArray(h.week) ? h.week : DEF.week,
      def: Array.isArray(h.def) ? h.def : [],
      days: h.days || {}
    };
  }

  /* duração: item do serviço > duração do trabalho > duração do serviço > intervalo padrão */
  function durationOf(svcId, optId, services, works, fallback) {
    var s = (services || []).filter(function (x) { return x.id === svcId; })[0];
    if (optId) {
      var p = String(optId).split(':'), w = (works || []).filter(function (x) { return x.id === p[0]; })[0];
      if (w) {
        var lines = w.lines || [], l = lines[+p[1]];
        var own = parseDur(l && l.dur); if (own) return own;
        /* a duração geral do trabalho só vale para um item se o trabalho tiver um único serviço */
        if (lines.length <= 1 && parseDur(w.time)) return parseDur(w.time);
        return parseDur(s && s.dur) || parseDur(w.time) || fallback || DEF.step;
      }
    }
    return parseDur(s && s.dur) || fallback || DEF.step;
  }

  /* duração usada na agenda: fixa por serviço (padrão, 2h) ou a cadastrada em cada serviço */
  function durFor(c, svcId, optId, services, works) {
    return c.durMode === 'fixa' ? c.each : durationOf(svcId, optId, services, works, c.step);
  }

  /* encaixa vários serviços em sequência: o 1º no horário "base" e os demais nos próximos horários livres do mesmo dia */
  function plan(c, k, durs, slots, now, base) {
    var tmp = {}, out = [], after = 0;
    Object.keys(slots || {}).forEach(function (id) { tmp[id] = slots[id]; });
    for (var i = 0; i < durs.length; i++) {
      var list = daySlots(c, k, durs[i], tmp, now) || [];
      var hit = list.filter(function (x) { return x.free && (i ? toMin(x.t) >= after : x.t === base); })[0];
      if (!hit) return null;
      out.push({ t: hit.t, end: hit.end, dur: durs[i] });
      tmp['plan' + i] = { date: k, t: hit.t, dur: durs[i] };
      after = toMin(hit.t) + durs[i];
    }
    return out;
  }
  /* horários que a cliente pode escolher como base; "fits" = todos os serviços cabem a partir dele */
  function bases(c, k, durs, slots, now) {
    var l = daySlots(c, k, durs[0], slots, now);
    return l && l.map(function (x) { x.fits = x.free && !!plan(c, k, durs, slots, now, x.t); return x; });
  }
  function nextPlan(c, durs, slots, now, fromK, maxDays) {
    var f = fromKey(fromK);
    for (var i = 0; i <= (maxDays || 90); i++) {
      var k = keyOf(new Date(f.getFullYear(), f.getMonth(), f.getDate() + i));
      var hit = (bases(c, k, durs, slots, now) || []).filter(function (x) { return x.fits; })[0];
      if (hit) return { k: k, t: hit.t };
    }
    return null;
  }

  /* soma dos valores escritos como texto ("a partir de R$ 120") */
  function total(prices) {
    var sum = 0, known = 0, missing = 0, from = false;
    (prices || []).forEach(function (p) {
      var all = String(p || '').match(/R\$\s*\d+(?:\.\d{3})*(?:,\d{1,2})?/gi);
      if (!all) { missing++; return; }
      known++; sum += parseFloat(all[0].replace(/[^\d,]/g, '').replace(',', '.'));
      if (all.length > 1 || /partir/i.test(p)) from = true;
    });
    if (!known) return 'sob consulta';
    var v = 'R$ ' + sum.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.').replace(/,00$/, '');
    return (from ? 'a partir de ' : '') + v + (missing ? ' + ' + missing + (missing > 1 ? ' itens' : ' item') + ' sob consulta' : '');
  }

  /* reservas feitas juntas têm a mesma conta e o mesmo instante de criação */
  var groupKey = function (b) { return b.uid + '|' + (b.createdAt || b.id); };
  function groups(list) {
    var m = {}, out = [];
    (list || []).slice().sort(function (a, b) { return (a.date + a.t) < (b.date + b.t) ? -1 : 1; }).forEach(function (b) {
      var k = groupKey(b); if (!m[k]) out.push(m[k] = []); m[k].push(b);
    });
    return out;
  }
  /* junta um grupo em um "agendamento" só, para mensagens, telas e comanda */
  function merge(list) {
    var act = list.filter(function (b) { return b.status !== 'cancelado'; }), l = (act.length ? act : list).slice().sort(function (a, b) { return a.t < b.t ? -1 : 1; });
    var out = {}; Object.keys(l[0]).forEach(function (k) { out[k] = l[0][k]; });
    /* compareceu = a cliente já foi atendida (validado pelo QR Code da comanda ou pelo painel) */
    out.status = !act.length ? 'cancelado'
      : act.every(function (b) { return b.status === 'compareceu'; }) ? 'compareceu'
      : act.every(function (b) { return b.status === 'confirmado' || b.status === 'compareceu'; }) ? 'confirmado' : 'pendente';
    out.items = l.map(function (b) { return { t: b.t, name: b.svcName + (b.opt ? ' · ' + b.opt : ''), price: b.price || '' }; });
    if (l.length > 1) {
      out.svcName = out.items.map(function (x) { return x.name; }).join(' + '); delete out.opt;
      out.price = total(out.items.map(function (x) { return x.price; }));
    }
    return out;
  }

  /* períodos ocupados de um dia, a partir dos documentos "slots" */
  function busyOf(slots, k, c) {
    var out = [];
    Object.keys(slots || {}).forEach(function (id) {
      var x = slots[id];
      if (!x || x.date !== k || !isTime(x.t)) return;
      var s = toMin(x.t);
      out.push({ s: s, e: s + (+x.dur > 0 ? +x.dur : c.step) });
    });
    return out;
  }
  var clash = function (busy, s, e) { return busy.some(function (b) { return s < b.e && e > b.s; }); };

  /* horários de um dia para um serviço com "dur" minutos. null = studio fechado nesse dia */
  function daySlots(c, k, dur, slots, now) {
    now = now || new Date();
    var custom = c.days[k], list, generated = false;
    if (Array.isArray(custom)) list = custom.slice();
    else if (c.week.indexOf(fromKey(k).getDay()) < 0) return null;
    else if (c.mode === 'manual') list = c.def.slice();
    else {
      generated = true; list = [];
      var step = c.mode === 'servico' ? Math.max(5, dur) : c.step;
      for (var m = toMin(c.start); m <= toMin(c.last); m += step) list.push(toT(m));
    }
    if (!list.length) return null;
    var busy = busyOf(slots, k, c), extra = {};
    /* no modo "pela duração", encaixa também logo após o fim de cada atendimento */
    if (generated && c.mode === 'servico') busy.forEach(function (b) {
      var t = toT(b.e);
      if (b.e >= toMin(c.start) && b.e <= toMin(c.last) && list.indexOf(t) < 0) { list.push(t); extra[t] = 1; }
    });
    list.sort();
    var today = keyOf(now), min = now.getHours() * 60 + now.getMinutes() + c.lead;
    return list.filter(function (t) {
      return !(generated && c.close && toMin(t) + dur > toMin(c.close));
    }).map(function (t) {
      var s = toMin(t), taken = clash(busy, s, s + dur), gone = k < today || (k === today && s <= min);
      return { t: t, end: toT(s + dur), free: !taken && !gone, taken: taken, gone: gone };
    }).filter(function (x) { return x.free || !extra[x.t]; });
  }

  function nextFree(c, dur, slots, now, maxDays) {
    now = now || new Date();
    for (var i = 0; i <= (maxDays || 90); i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i), k = keyOf(d);
      var l = daySlots(c, k, dur, slots, now) || [];
      for (var j = 0; j < l.length; j++) if (l[j].free) return { k: k, t: l[j].t, days: i };
    }
    return null;
  }

  /* "Hoje às 16h", "Amanhã às 8h", "Terça-feira às 10h", "Sábado, 12/12 às 10h30" */
  function nextLabel(n) {
    var d = fromKey(n.k), h = +n.t.slice(0, 2) + 'h' + (n.t.slice(3) === '00' ? '' : n.t.slice(3));
    var day = n.days === 0 ? 'Hoje' : n.days === 1 ? 'Amanhã' : n.days < 7 ? WD[d.getDay()]
      : WD[d.getDay()].replace('-feira', '') + ', ' + pad(d.getDate()) + '/' + pad(d.getMonth() + 1);
    return day + ' às ' + h;
  }

  /* Grava a reserva com a duração. Se as regras antigas do Firestore recusarem o campo novo, grava sem ele. */
  function commit(build) {
    return build(true).commit().catch(function (e) {
      if (!e || e.code !== 'permission-denied') throw e;
      return build(false).commit();
    });
  }

  var api = { durFor: durFor, plan: plan, bases: bases, nextPlan: nextPlan, total: total, groupKey: groupKey, groups: groups, merge: merge, DEF: DEF, parseDur: parseDur, fmtDur: fmtDur, config: config, durationOf: durationOf, busyOf: busyOf, clash: clash, daySlots: daySlots, nextFree: nextFree, nextLabel: nextLabel, toMin: toMin, toT: toT, keyOf: keyOf, commit: commit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.AG = api;
})(this);
