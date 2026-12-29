// Буюртмани чат ичида олиш: компьютерда ишлаганда мини-илова ўрнига. Ҳолат фақат хотирада туради.
import { randomBytes } from 'node:crypto';
import { shop, live, place, phone, som } from '../api/bot.js';
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

export function chat(tg) {
  const S = new Map(), cb = (text, callback_data) => ({ text, callback_data });
  const say = (chat_id, text, reply_markup) => tg('sendMessage', { chat_id, text, ...(reply_markup ? { reply_markup } : {}) }), rows = r => ({ inline_keyboard: r }), stale = id => say(id, 'Bu tugma eskirgan. Qaytadan boshlang: /start');
  const ask = {
    c: (id, s) => say(id, `${s.x.n}, ${som(s.x.p)}\n\nRangini tanlang:`, rows(s.x.c.map((c, i) => [cb(c, `bc:${i}`)]))),
    q: id => say(id, 'Nechta olasiz?', rows([[1, 2, 3, 4, 5].map(n => cb(String(n), `bq:${n}`))])),
    name: (id, s) => say(id, 'Ismingizni yozing.', s.nick.length > 1 ? rows([[cb(s.nick, 'bn')]]) : undefined),
    tel: id => say(id, 'Telefon raqamingizni yozing yoki pastdagi tugmani bosing.\nMasalan: 90 123 45 67', { keyboard: [[{ text: '📱 Raqamimni yuborish', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true }),
    city: id => say(id, 'Shahar va manzilni yozing.\nMasalan: Andijon, Baliqchi tumani', { remove_keyboard: true }),
    ok: (id, s) => say(id, `Tekshiring:\n\n${s.x.n}${s.c ? `, ${s.c}` : ''} × ${s.q}\nJami: ${som(s.x.p * s.q)}\n\nIsm: ${s.name}\nTelefon: ${s.tel}\nManzil: ${s.city}\n\nBu ma’lumot faqat shu buyurtma uchun sotuvchiga yuboriladi. Hozir pul to‘lanmaydi.`, rows([[cb('✅ Buyurtma berish', 'by'), cb('❌ Bekor', 'bx')]])),
  };
  const go = (id, s, step) => { s.step = step; return ask[step](id, s); }, next = (id, s) => go(id, s, !s.c && s.x.c.length ? 'c' : !s.q ? 'q' : !s.name ? 'name' : !s.tel ? 'tel' : !s.city ? 'city' : 'ok');

  async function press(q) {
    const id = q.from.id, [a, v, src] = q.data.split(':'), s = S.get(id); await tg('answerCallbackQuery', { callback_query_id: q.id }).catch(() => 0);
    if (a === 'b') {
      const l = live(await shop(true)), x = l.length === 1 && !v ? l[0] : l.find(i => i.id === v); if (!l.length || v && !x) return say(id, 'Bu mahsulot hozir sotuvda yo‘q. /start');
      if (!x) return say(id, 'Mahsulotni tanlang:', rows(l.map(i => [cb(`${i.n} · ${som(i.p)}`, `b:${i.id}:${src || ''}`)])));
      if (S.size > 5000) S.clear(); const n = { x, src, k: randomBytes(9).toString('hex'), c: x.c.length === 1 ? x.c[0] : '', nick: clean([q.from.first_name, q.from.last_name].filter(Boolean).join(' '), 60) }; S.set(id, n); return next(id, n);
    }
    if (a === 'bx') { S.delete(id); return say(id, 'Bekor qilindi. Qaytadan boshlash: /start'); }
    if (!s || s.step !== { bc: 'c', bq: 'q', bn: 'name', by: 'ok' }[a]) return stale(id);
    if (a === 'bc') { s.c = s.x.c[+v]; if (!s.c) return stale(id); }
    if (a === 'bq') s.q = Math.min(5, Math.max(1, Math.trunc(+v) || 1));
    if (a === 'bn') s.name = s.nick;
    if (a !== 'by') return next(id, s);
    s.step = 'yuborilmoqda'; // икки марта босилса, битта буюртма
    const j = await place(q.from, { m: s.x.id, p: s.x.p, c: s.c, q: s.q, name: s.name, tel: s.tel, city: s.city, s: s.src, k: s.k }).then(r => r.json(), () => ({ err: 'Buyurtma yuborilmadi. Yana bir marta bosing.' }));
    if (j.ok) return S.delete(id); // тасдиқ хабарини place() ўзи юборади
    s.step = 'ok'; return say(id, j.err.replace('Sahifani qayta oching.', 'Qaytadan boshlang: /start'));
  }
  async function text(m) {
    const id = m.chat.id, s = S.get(id), t = clean(m.text, 150);
    if (s.step === 'tel') { const p = phone(m.contact?.phone_number || t); if (!p) return say(id, 'Raqam to‘liq emas. Masalan: 90 123 45 67'); s.tel = p; return next(id, s); }
    if (s.step === 'name' || s.step === 'city') { const min = s.step === 'name' ? 2 : 3; if (t.length < min) return say(id, s.step === 'name' ? 'Ismingizni matn qilib yozing.' : 'Shahar va manzilni matn qilib yozing.'); s[s.step] = s.step === 'name' ? t.slice(0, 60) : t; return next(id, s); }
    return say(id, 'Yuqoridagi tugmalardan birini bosing. Buyurtmani to‘xtatish: /start');
  }
  /* true: хабар шу ерда ҳал бўлди, ботнинг ўзига ўтмайди */
  return async u => {
    const q = u.callback_query, m = u.message;
    if (q?.message?.chat?.type === 'private' && /^b([cq]?:|[nyx]$)/.test(q.data || '')) { await press(q); return true; }
    if (m?.chat?.type !== 'private' || !S.has(m.chat.id)) return false;
    if (m.text?.startsWith('/')) { S.delete(m.chat.id); return false; }
    await text(m); return true;
  };
}
