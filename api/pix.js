/* Pix do Mercado Pago · Studio Marta Andreolli
   Roda no servidor (Vercel). A chave do Mercado Pago NUNCA vai para o navegador:
   ela fica salva no Firestore (private/mercadopago), preenchida no painel > Pagamento.

   Ações (POST JSON, com o login Google da cliente em "Authorization: Bearer <idToken>"):
     { action: 'create', bookingId }  -> cria (ou reaproveita) o Pix do sinal e devolve QR Code + copia e cola
     { action: 'status', bookingId }  -> consulta o Mercado Pago; só confirma o agendamento se o pagamento estiver APROVADO
   Webhook (o Mercado Pago chama sozinho): POST /api/pix?action=webhook
     -> confirma mesmo que a cliente feche a tela antes de a confirmação chegar. */
const admin = require('firebase-admin');
const crypto = require('crypto');

const MP = 'https://api.mercadopago.com';
const EXPIRE_MIN = 30;

class HttpErr extends Error { constructor(status, code, message) { super(message || code); this.status = status; this.code = code; } }

function getDb() {
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new HttpErr(500, 'server_config', 'Falta a variável FIREBASE_SERVICE_ACCOUNT no servidor.');
    const sa = JSON.parse(raw);
    if (sa.private_key) sa.private_key = sa.private_key.replace(/\\n/g, '\n');
    admin.initializeApp({ credential: admin.credential.cert(sa) });
  }
  return admin.firestore();
}

const parseMoney = s => {
  const m = String(s || '').replace(/\s/g, '').match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/);
  return m ? parseFloat(m[1].replace(/\./g, '') + '.' + (m[2] || '0')) || 0 : 0;
};

async function getToken(db) {
  let t = '';
  try { const s = await db.doc('private/mercadopago').get(); t = ((s.exists && s.data().token) || '').trim(); } catch (e) {}
  t = t || (process.env.MP_ACCESS_TOKEN || '').trim();
  if (!t) throw new HttpErr(503, 'not_configured', 'A chave do Mercado Pago ainda não foi cadastrada no painel.');
  return t;
}

async function getCfg(db) {
  const s = await db.doc('site/content').get();
  const pay = (s.exists && s.data().pay) || {};
  return { on: !!pay.on, pct: Math.min(100, Math.max(1, parseInt(pay.pct, 10) || 30)) };
}

async function mp(token, path, opts) {
  const r = await fetch(MP + path, Object.assign({}, opts, {
    headers: Object.assign({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, (opts && opts.headers) || {})
  }));
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new HttpErr(502, 'mp_error', 'Mercado Pago: ' + (j.message || j.error || r.status));
  return j;
}

async function authUser(req) {
  const h = String(req.headers.authorization || '');
  const m = h.match(/^Bearer (.+)$/i);
  if (!m) throw new HttpErr(401, 'no_auth', 'Entre com sua conta Google para pagar.');
  try { return await admin.auth().verifyIdToken(m[1]); }
  catch (e) { throw new HttpErr(401, 'bad_auth', 'Sua sessão expirou. Entre de novo.'); }
}

/* todas as reservas feitas juntas (mesma conta e mesmo instante de criação) */
async function loadGroup(db, bookingId) {
  const s = await db.doc('bookings/' + bookingId).get();
  if (!s.exists) throw new HttpErr(404, 'not_found', 'Agendamento não encontrado.');
  const b = Object.assign({ id: s.id }, s.data());
  let list = [b];
  if (b.createdAt) {
    const q = await db.collection('bookings').where('uid', '==', b.uid).where('createdAt', '==', b.createdAt).get();
    list = q.docs.map(d => Object.assign({ id: d.id }, d.data()));
  }
  list.sort((a, c) => (a.id < c.id ? -1 : 1));
  return list;
}

const groupDoc = (db, list) => db.doc('pixPayments/' + list[0].id);
const totalCents = list => list.filter(b => b.status !== 'cancelado').reduce((n, b) => n + Math.round(parseMoney(b.price) * 100), 0);
const brTime = ms => new Date(ms - 3 * 3600 * 1000).toISOString().replace('Z', '-03:00');
const isExpired = p => p.status === 'cancelled' || p.status === 'expired' || (p.status === 'pending' && p.date_of_expiration && new Date(p.date_of_expiration).getTime() < Date.now());
const qrOf = p => { const t = (p.point_of_interaction && p.point_of_interaction.transaction_data) || {}; return { qr: t.qr_code || '', qrBase64: t.qr_code_base64 || '' }; };

/* Confirma os agendamentos do grupo. Só é chamada depois de validar o pagamento no Mercado Pago. */
async function confirmGroup(db, list, payment, pct) {
  const refs = list.map(b => db.doc('bookings/' + b.id));
  const res = await db.runTransaction(async tx => {
    const snaps = await Promise.all(refs.map(r => tx.get(r)));
    let confirmed = 0, cancelled = 0;
    snaps.forEach(s => {
      const d = s.data() || {};
      if (d.status === 'pendente') {
        const slot = { date: d.date, t: d.t, status: 'confirmado', uid: d.uid, bid: s.id };
        if (d.dur) slot.dur = d.dur;
        tx.update(s.ref, {
          status: 'confirmado', confirmedAt: Date.now(), confirmedBy: 'mercadopago',
          paymentId: String(payment.id), paymentMethod: 'pix', paidAt: Date.now(),
          paidAmount: Number(payment.transaction_amount), payPct: pct || null
        });
        tx.set(db.doc('slots/' + d.date + '_' + String(d.t).replace(':', '')), slot);
        confirmed++;
      } else if (d.status === 'cancelado') cancelled++;
    });
    return { confirmed, cancelled };
  });
  if (res.cancelled && !res.confirmed) {
    await db.doc('pixPayments/' + list[0].id).set({ paidButCancelled: true, needsRefund: true, refundNote: 'Pagamento aprovado depois do cancelamento do agendamento.' }, { merge: true });
    return 'paid_cancelled';
  }
  return 'approved';
}

/* valida e confirma: pagamento aprovado, Pix, mesmo valor e mesma referência criados por este servidor */
async function settle(db, token, list, paymentId) {
  const gd = await groupDoc(db, list).get();
  const g = gd.exists ? gd.data() : null;
  const known = g && g.pays && g.pays[paymentId];
  if (!known) throw new HttpErr(404, 'no_payment', 'Pagamento não encontrado para este agendamento.');
  const p = await mp(token, '/v1/payments/' + encodeURIComponent(paymentId));
  const ok = p.status === 'approved' && p.payment_method_id === 'pix'
    && Math.round(Number(p.transaction_amount) * 100) === known.amount && p.external_reference === g.ref;
  if (ok) return { status: await confirmGroup(db, list, p, g.pct), payment: p };
  if (p.status === 'approved') throw new HttpErr(409, 'mismatch', 'Pagamento não confere com o agendamento. Fale com o studio.');
  if (p.status === 'rejected' || p.status === 'refunded' || p.status === 'charged_back') return { status: 'failed', payment: p };
  return { status: isExpired(p) ? 'expired' : 'pending', payment: p };
}

async function create(req, db, user, body) {
  const list = await loadGroup(db, String(body.bookingId || ''));
  if (list[0].uid !== user.uid) throw new HttpErr(403, 'forbidden', 'Este agendamento não é da sua conta.');
  const open = list.filter(b => b.status !== 'cancelado');
  if (!open.length) throw new HttpErr(409, 'cancelled', 'Este agendamento foi cancelado.');
  if (open.every(b => b.status === 'confirmado' || b.status === 'compareceu')) return { status: 'approved' };
  const cfg = await getCfg(db);
  if (!cfg.on) throw new HttpErr(409, 'pay_off', 'O pagamento online está desligado.');
  const token = await getToken(db);

  /* se já existe um Pix em aberto para este agendamento, reaproveita o mesmo QR Code */
  const gref = groupDoc(db, list), gd = await gref.get(), g = gd.exists ? gd.data() : null;
  if (g && g.last) {
    const r = await settle(db, token, list, g.last);
    if (r.status === 'approved' || r.status === 'paid_cancelled') return { status: r.status };
    if (r.status === 'pending') return Object.assign({ status: 'pending', paymentId: g.last, amount: g.pays[g.last].amount / 100, pct: g.pct, expiresAt: r.payment.date_of_expiration }, qrOf(r.payment));
  }

  const total = totalCents(list);
  if (total <= 0) throw new HttpErr(422, 'no_price', 'Este serviço está sob consulta e não tem valor para cobrar online.');
  const amount = Math.max(1, Math.round(total * cfg.pct / 100));
  const ref = 'ma:' + open.map(b => b.id).join(',');
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const first = open[0];
  const payload = {
    transaction_amount: amount / 100,
    description: 'Sinal ' + cfg.pct + '% · Studio Marta Andreolli',
    payment_method_id: 'pix',
    external_reference: ref,
    date_of_expiration: brTime(Date.now() + EXPIRE_MIN * 60000),
    payer: { email: first.email || user.email, first_name: first.nome || undefined, last_name: first.sobrenome || undefined }
  };
  if (host && !/localhost|127\.0\.0\.1/.test(host)) payload.notification_url = 'https://' + host + '/api/pix?action=webhook';
  const p = await mp(token, '/v1/payments', { method: 'POST', headers: { 'X-Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(payload) });
  const q = qrOf(p);
  if (!q.qr) throw new HttpErr(502, 'mp_error', 'O Mercado Pago não devolveu o código Pix. Confira se a conta tem o Pix habilitado.');
  await gref.set({
    ref, uid: list[0].uid, ids: open.map(b => b.id), pct: cfg.pct, last: String(p.id), createdAt: Date.now(),
    pays: { [String(p.id)]: { amount, expires: p.date_of_expiration || null } }
  }, { merge: true });
  return Object.assign({ status: 'pending', paymentId: String(p.id), amount: amount / 100, pct: cfg.pct, expiresAt: p.date_of_expiration }, q);
}

async function status(db, user, body) {
  const list = await loadGroup(db, String(body.bookingId || ''));
  if (list[0].uid !== user.uid) throw new HttpErr(403, 'forbidden', 'Este agendamento não é da sua conta.');
  const open = list.filter(b => b.status !== 'cancelado');
  if (!open.length) return { status: 'cancelled' };
  if (open.every(b => (b.status === 'confirmado' || b.status === 'compareceu') && b.paymentId)) return { status: 'approved' };
  const gd = await groupDoc(db, list).get();
  if (!gd.exists || !gd.data().last) throw new HttpErr(404, 'no_payment', 'Nenhum Pix foi gerado para este agendamento.');
  const token = await getToken(db);
  const r = await settle(db, token, list, gd.data().last);
  return { status: r.status };
}

async function webhook(req, db) {
  const q = req.query || {}, b = req.body || {};
  const id = (b.data && b.data.id) || q['data.id'] || q.id;
  const type = b.type || q.type || q.topic;
  if (!id || (type && type !== 'payment')) return { ok: true };
  const token = await getToken(db);
  const p = await mp(token, '/v1/payments/' + encodeURIComponent(id));
  if (!/^ma:/.test(p.external_reference || '')) return { ok: true };
  const ids = p.external_reference.slice(3).split(',');
  const list = await loadGroup(db, ids[0]);
  /* o grupo é identificado pelo primeiro id; o documento do pagamento só existe se foi criado por este servidor */
  const gd = await groupDoc(db, list).get();
  if (!gd.exists) return { ok: true };
  const r = await settle(db, token, list, String(id));
  return { ok: true, status: r.status };
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const db = getDb();
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if ((req.query && req.query.action) === 'webhook') return res.status(200).json(await webhook(req, db));
    const user = await authUser(req);
    if (body.action === 'create') return res.status(200).json(await create(req, db, user, body));
    if (body.action === 'status') return res.status(200).json(await status(db, user, body));
    throw new HttpErr(400, 'bad_action', 'Ação inválida.');
  } catch (e) {
    const st = e.status || 500;
    if (st >= 500 && !e.status) console.error(e);
    /* o webhook sempre responde 200 para o Mercado Pago não ficar reenviando erros definitivos */
    if ((req.query && req.query.action) === 'webhook' && st < 500) return res.status(200).json({ ok: false });
    return res.status(st).json({ error: e.code || 'server', message: e.message || 'Erro no servidor.' });
  }
};
