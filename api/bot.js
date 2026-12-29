// Telegram сотув боти. Мижоз → каталог, буюртма (мини-илова /buyurtma), савол. Сотувчи → маҳсулот, буюртма ҳолати, жавоб.
// Исм, телефон ва манзил фақат сотувчининг Telegram чатига боради: бу ерда ҳам, логда ҳам сақланмайди.
// Калитлар фақат Vercel созламасида: TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_ID. Улаш: GET /api/bot?setup
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { json, body, store } from './_lib.js';

const PROD = 'https://tibbiyot-eta.vercel.app', SHOP = 'bot-shop.json', ORDERS = 'bot-orders.json', DAY = 86400e3;
const token = () => process.env.TELEGRAM_BOT_TOKEN || '', admin = () => +process.env.TELEGRAM_ADMIN_ID || 0;
export const ready = () => /^\d{6,14}:[\w-]{30,80}$/.test(token());
const mac = (key, s) => createHmac('sha256', key).update(s).digest();
export const hookSecret = () => mac(token(), 'soglom-webhook').toString('base64url');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const log = (w, e) => console.error('bot', w, e?.code || e?.name || 'Error');
const clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, n) : '';
export const som = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' so‘m';

/* ---- Telegram ---- */
async function tg(method, params = {}) {
  let r, j; try { r = await fetch(`https://api.telegram.org/bot${token()}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params), signal: AbortSignal.timeout(9000) }); j = await r.json(); }
  catch (e) { throw Object.assign(new Error(method), { code: 'tarmoq' }); } // асл хато матнида токенли манзил бўлиши мумкин
  if (!j?.ok) throw Object.assign(new Error(method), { code: j?.error_code || r.status, desc: String(j?.description || '') });
  return j.result;
}
const say = (chat_id, text, rows) => tg('sendMessage', { chat_id, text: text.slice(0, 4000), link_preview_options: { is_disabled: true }, ...(rows ? { reply_markup: { inline_keyboard: rows } } : {}) });
const quiet = p => p.catch(e => { log('yuborish', e); return null; });
const cb = (text, callback_data) => ({ text, callback_data });

/* ---- сақлаш: каталог ва ҳисоб (шахсий маълумотсиз) ---- */
const EMPTY = { items: [], apk: null, info: '', wait: [] };
let cache = null;
export const _reset = () => { cache = null; seen.clear(); hits.clear(); setupAt = 0; };
export async function shop(fresh) { if (!fresh && cache && Date.now() - cache.at < 30e3) return cache.d; const d = { ...EMPTY, ...(await store.now.read(SHOP)).data }; cache = { d, at: Date.now() }; return d; }
async function edit(file, base, fn) {
  for (let i = 0; i < 5; i++) { const r = await store.now.read(file), d = { ...structuredClone(base), ...r.data }, out = fn(d); if (out === false) return d; if (await store.now.write(file, d, r.etag) !== null) { if (file === SHOP) cache = { d, at: Date.now() }; return d; } }
  throw Object.assign(new Error('saqlash'), { code: 'band' });
}
const editShop = fn => edit(SHOP, EMPTY, fn), editOrders = fn => edit(ORDERS, { list: [] }, fn);

/* ---- такрор ва ортиқча сўров: ҳар сервер нусхасида алоҳида саналади ---- */
const seen = new Set(), hits = new Map();
const once = k => { if (seen.has(k)) return false; if (seen.size > 2000) seen.clear(); seen.add(k); return true; };
const limit = (k, n, ms) => { const now = Date.now(); let h = hits.get(k); if (!h || now - h.at > ms) h = { n: 0, at: now }; if (hits.size > 3000) hits.clear(); h.n++; hits.set(k, h); return h.n > n; };

/* ---- мижоз ---- */
const form = (s, m) => `${PROD}/buyurtma?${new URLSearchParams({ ...(m ? { m } : {}), ...(s ? { s } : {}) })}`;
/* компьютерда (bot/local.mjs) мини-илова йўқ: ўша тугма буюртмани чат ичида бошлайди */
export const conf = { chat: false };
const buy = (s, m) => ({ text: '🛍 Buyurtma berish', ...(conf.chat ? { callback_data: `b:${m || ''}:${s || ''}` } : { web_app: { url: form(s, m) } }) });
export const live = d => d.items.filter(x => x.on);
async function menu(chat, src) {
  const d = await shop(), on = live(d).length;
  const rows = [on ? [buy(src)] : [cb('🔔 Sotuv boshlansa, xabar bering', 'wait')]];
  if (on) rows.push([cb('⌚ Mahsulotlar', 'list')]);
  if (d.apk) rows.push([cb('📲 Ilovani yuklash', 'apk')]);
  if (d.info) rows.push([cb('🚚 Yetkazish va kafolat', 'info')]);
  rows.push([cb('❓ Savol berish', 'ask')]);
  return say(chat, `Assalomu alaykum! Bu «Sog‘lom hayot 30+» boti.\n\n${on ? 'Bu yerda mahsulot buyurtma qilasiz, ilovani yuklab olasiz va savol berasiz.' : 'Mahsulot hali sotuvda emas. Tugmani bossangiz, sotuv boshlanganda xabar beramiz.'}\n\nKerakli bo‘limni tanlang 👇`, rows);
}
const cardText = x => `${x.n}\n💰 ${som(x.p)}${x.c.length ? `\n🎨 ${x.c.join(', ')}` : ''}${x.d ? `\n\n${x.d}` : ''}`;
const photo = (chat_id, x, caption, rows) => tg('sendPhoto', { chat_id, photo: x.ph, caption: caption.slice(0, 1000), reply_markup: { inline_keyboard: rows } });
async function list(chat) {
  const l = live(await shop()); if (!l.length) return menu(chat);
  for (const x of l.slice(0, 10)) await photo(chat, x, cardText(x) + '\n\nQurilma tibbiy asbob emas.', [[buy('', x.id)]]);
}
async function apk(chat) {
  const { apk: a } = await shop(); if (!a) return say(chat, 'Ilova fayli hozircha qo‘yilmagan.');
  return tg('sendDocument', { chat_id: chat, document: a.f, caption: 'Android uchun «Sog‘lom hayot 30+».\n\nO‘rnatish:\n1. Faylni yuklab, oching.\n2. Telefon so‘rasa, Telegram uchun «Noma’lum ilovalarni o‘rnatish»ga ruxsat bering.\n3. O‘rnatib bo‘lgach, shu ruxsatni qaytarib o‘chiring.\n\nIlova tashxis qo‘ymaydi va shifokor o‘rnini bosmaydi.' });
}
const who = u => `${clean([u.first_name, u.last_name].filter(Boolean).join(' '), 60) || 'Ismsiz'}${u.username ? ` (@${u.username})` : ''}`;
/* мижоз белгиси доим биринчи қаторда, исмдан олдин: сохта исм жавобни бошқа одамга буролмайди */
const uidOf = m => +(/^[^\n#]{0,40}#u(\d{1,15})\b/.exec(m?.text || '')?.[1] || 0), itemOf = m => /^#m(\w{1,12})\b/.exec(m?.caption || m?.text || '')?.[1];

async function client(m) {
  const id = m.chat.id, t = m.text || '', cmd = /^\/(\w+)(?:@\w+)?(?:\s+([\w-]{1,20}))?/.exec(t);
  if (cmd?.[1] === 'start') return menu(id, cmd[2]);
  if (cmd?.[1] === 'mahsulotlar') return list(id);
  if (cmd?.[1] === 'ilova') return apk(id);
  if (cmd?.[1] === 'id') return say(id, `Sizning ID: ${id}`);
  if (cmd) return menu(id);
  if (m.contact) return; // мини-илова рақамни ўзи олади
  if (!admin()) return say(id, 'Sotuvchi hali ulanmagan. Keyinroq yozing.');
  if (limit('q' + id, 15, 600e3)) return say(id, 'Juda ko‘p xabar yubordingiz. 10 daqiqadan keyin yozing.');
  const head = `❓ #u${id} ${who(m.from)}`;
  if (t) await say(admin(), `${head}\n\n${t}`); else { await say(admin(), `${head}\n\nquyidagi xabarni yubordi 👇`); await tg('copyMessage', { chat_id: admin(), from_chat_id: id, message_id: m.message_id }); }
  if (!limit('a' + id, 1, 600e3)) await say(id, 'Xabaringiz sotuvchiga yetdi, javob shu yerga keladi.\n\nAhvolingiz og‘ir bo‘lsa, kutmang: 103 ga qo‘ng‘iroq qiling.');
}

/* ---- сотувчи ---- */
const HELP = `Mahsulot qo‘shish: rasm yuboring, tagiga yozing:

Aqlli braslet
250000
ranglar: qora, ko‘k, oq
Qisqa tavsif

Narx yoki rasmni o‘zgartirish: mahsulot kartasiga javob (reply) qilib yangi narx yoki rasm yuboring.
Mijozga javob: uning xabariga yoki buyurtmasiga javob (reply) yozing.
Ilova: .apk faylni shu yerga yuboring.

/mahsulot — hamma mahsulot
/shart matn — yetkazish, to‘lov, kafolat va qaytarish shartlari
/hisobot — sotuv hisoboti
/xabar — kutayotganlarga xabar berish
/mijoz — bot mijozga qanday ko‘rinadi`;
async function panel(id) {
  const d = await shop(true), n = live(d).length, ok = (v, t) => `${v ? '✅' : '❗️'} ${t}`;
  return say(id, `Sotuvchi bo‘limi\n\n${[ok(n, n ? `Sotuvda: ${n} ta mahsulot` : 'Sotuvda mahsulot yo‘q'), ok(d.apk, d.apk ? `Ilova: ${d.apk.n}` : 'Ilova fayli yuborilmagan'), ok(d.info, d.info ? 'Yetkazish va kafolat matni bor' : 'Yetkazish va kafolat matni yozilmagan (/shart)'), `🔔 Kutayotganlar: ${d.wait.length}`].join('\n')}\n\n${HELP}`);
}
const itemRows = (x, del) => del ? [[cb('Ha, o‘chirish', `p:del2:${x.id}`), cb('Yo‘q', `p:no:${x.id}`)]] : [[x.on ? cb('🙈 Yashirish', `p:off:${x.id}`) : cb('✅ Sotuvga chiqarish', `p:on:${x.id}`), cb('🗑 O‘chirish', `p:del:${x.id}`)]];
const itemCard = (id, x) => photo(id, x, itemText(x), itemRows(x));
const itemText = x => `#m${x.id} ${x.on ? '✅ Sotuvda' : '🙈 Yashirin'}\n${cardText(x)}`;
export function parseItem(s) {
  const l = String(s || '').split('\n').map(x => clean(x, 700)).filter(Boolean), n = (l[0] || '').slice(0, 60), p = price(l[1]);
  if (!n || !p) return null;
  const i = l.findIndex((x, k) => k > 1 && /^ranglar?i?\s*:/i.test(x)), c = i < 0 ? [] : [...new Set(l[i].replace(/^[^:]*:/, '').split(/[,;]/).map(x => clean(x, 24)).filter(Boolean))].slice(0, 10);
  return { n, p, c, d: l.filter((_, k) => k > 1 && k !== i).join('\n').slice(0, 600) };
}
export const price = s => { const m = /^(\d[\d\s.,]*)\s*(so[‘’'`ʻ]?m|сўм|сум)?$/i.exec(clean(s, 40)); const n = m ? +m[1].replace(/\D/g, '') : 0; return n >= 1000 && n <= 100_000_000 ? n : 0; };
const big = m => m.photo?.at(-1)?.file_id;

async function seller(m) {
  const id = m.chat.id, t = (m.text || '').trim(), re = m.reply_to_message, own = re?.from?.is_bot, to = own && uidOf(re), mid = own && itemOf(re);
  if (mid) {
    const p = price(t), f = parseItem(m.caption || t), ph = big(m); if (!p && !f && !ph) return say(id, 'Narx (masalan 250000), rasm yoki to‘liq matn yuboring.');
    let x; await editShop(d => { x = d.items.find(y => y.id === mid); if (!x) return false; if (ph) x.ph = ph; if (f) Object.assign(x, f); else if (p) x.p = p; });
    return x ? itemCard(id, x) : say(id, 'Bu mahsulot o‘chirilgan.');
  }
  if (to && !t.startsWith('/')) {
    try { if (t) await say(to, `💬 Sotuvchi javobi:\n\n${t}`); else await tg('copyMessage', { chat_id: to, from_chat_id: id, message_id: m.message_id }); return say(id, 'Mijozga yuborildi ✅'); }
    catch (e) { log('javob', e); return say(id, e.code === 403 ? 'Yuborilmadi: mijoz botni to‘xtatgan. Telefon orqali bog‘laning.' : 'Yuborilmadi. Birozdan keyin qayta urining.'); }
  }
  if (re && !t.startsWith('/')) return say(id, 'Kimga javob ekanini bilolmadim. #u raqami bor xabarga javob (reply) qiling.');
  if (m.document) {
    if (!/\.apk$/i.test(m.document.file_name || '')) return say(id, 'Faqat .apk fayl saqlanadi.');
    const n = clean(m.document.file_name, 80); await editShop(d => { d.apk = { f: m.document.file_id, n }; }); return say(id, `Ilova saqlandi: ${n}. Mijozlarga endi shu fayl boradi.`);
  }
  if (m.photo) {
    const f = parseItem(m.caption); if (!f) return say(id, 'Rasm tagiga 1-qatorda nomini, 2-qatorda narxini yozing. Namuna: /start');
    const x = { id: createHash('sha256').update(String(m.message_id) + Date.now()).digest('hex').slice(0, 8), ...f, ph: big(m), on: false };
    let full = false; await editShop(d => { if (d.items.length >= 30) { full = true; return false; } d.items.push(x); }); if (full) return say(id, 'Mahsulot 30 tadan oshmasin. Eskisini o‘chiring.');
    if (/w\W*h\W*o\W*o\W*p/i.test(x.n + x.d)) await say(id, '⚠️ «WHOOP» birovning brendi. Mahsulot asl bo‘lmasa, bu nomni yozmang.');
    return itemCard(id, x);
  }
  const cmd = /^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/.exec(t);
  switch (cmd?.[1]) {
    case 'mahsulot': { const { items } = await shop(true); if (!items.length) return say(id, 'Hali mahsulot yo‘q. Rasm yuborib qo‘shing: /start'); for (const x of items) await itemCard(id, x); return; }
    case 'shart': { const s = cmd[2].trim().slice(0, 1500); if (!s) return say(id, `Hozirgi matn:\n\n${(await shop(true)).info || 'yozilmagan'}\n\nO‘zgartirish: /shart va matn. O‘chirish: /shart yoq`); const off = /^yo[‘’'`ʻ]?q$/i.test(s); await editShop(d => { d.info = off ? '' : s; }); return say(id, off ? 'Matn o‘chirildi.' : 'Saqlandi. Mijoz «Yetkazish va kafolat» bo‘limida ko‘radi.'); }
    case 'hisobot': return say(id, report((await store.now.read(ORDERS)).data?.list || []));
    case 'xabar': { const d = await shop(true); if (!d.wait.length) return say(id, 'Kutayotgan odam yo‘q.'); if (!live(d).length) return say(id, `${d.wait.length} kishi kutmoqda. Avval mahsulotni sotuvga chiqaring.`); return say(id, `${d.wait.length} kishiga «Sotuv boshlandi» xabari yuborilsinmi?`, [[cb('Ha, yuborish', 'w:go')]]); }
    case 'mijoz': return menu(id, 'sinov');
    case 'id': return say(id, `Sizning ID: ${id}`);
    default: return panel(id);
  }
}

/* ---- буюртма ---- */
const ST = { n: '🆕 Yangi', c: '✅ Tasdiqlandi', s: '🚚 Yuborildi', d: '💰 Topshirildi', x: '❌ Bekor qilindi' }, NEXT = { n: ['c', 'x'], c: ['s', 'x'], s: ['d', 'x'], d: [], x: [] };
const ACT = { c: '✅ Tasdiqlash', s: '🚚 Yuborildi', d: '💰 Topshirildi', x: '❌ Bekor qilish' };
const TELL = { c: 'tasdiqlandi ✅', s: 'yo‘lga chiqdi 🚚', d: 'topshirildi. Xaridingiz uchun rahmat! Savol bo‘lsa, shu yerga yozing.', x: 'bekor qilindi. Savolingiz bo‘lsa, shu yerga yozing.' };
const orderRows = (st, oid, uid) => NEXT[st].length ? [NEXT[st].map(a => cb(ACT[a], `o:${a === 'x' ? 'q' : a}:${oid}:${uid}`))] : [];
const stOf = text => Object.keys(ST).find(k => text.endsWith('\nHolat: ' + ST[k]));
export function report(l, now = Date.now()) {
  if (!l.length) return 'Hali buyurtma yo‘q.';
  const part = (name, days) => { const x = l.filter(o => now - o.at < days * DAY), n = s => x.filter(o => o.st === s), sum = a => a.reduce((k, o) => k + o.sum, 0); return `${name}: ${x.length} ta buyurtma\nTopshirildi: ${n('d').length} ta, ${som(sum(n('d')))}\nJarayonda: ${n('n').length + n('c').length + n('s').length} ta, bekor: ${n('x').length} ta`; };
  const src = {}; l.filter(o => now - o.at < 30 * DAY && o.s).forEach(o => { src[o.s] = (src[o.s] || 0) + 1; });
  const top = Object.entries(src).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', ');
  return `📊 Hisobot\n\n${part('24 soat', 1)}\n\n${part('7 kun', 7)}\n\n${part('30 kun', 30)}${top ? `\n\nQayerdan kelgan (30 kun): ${top}` : ''}`;
}
/* Telegram имзоси: мини-илова маълумотини фақат шу бот токени билан текшириб бўлади */
export function initUser(s, now = Date.now()) {
  try {
    const q = new URLSearchParams(String(s).slice(0, 4000)), h = q.get('hash') || ''; if (!/^[0-9a-f]{64}$/.test(h)) return null;
    const line = skip => [...q].filter(([k]) => !skip.includes(k)).map(([k, v]) => `${k}=${v}`).sort().join('\n'), key = mac('WebAppData', token());
    if (![['hash'], ['hash', 'signature']].some(x => same(mac(key, line(x)).toString('hex'), h))) return null;
    const at = +q.get('auth_date') * 1000; if (!(at > now - DAY && at < now + 300e3)) return null;
    const u = JSON.parse(q.get('user')); return Number.isSafeInteger(u?.id) && u.id > 0 ? u : null;
  } catch { return null; }
}
export const phone = s => { const d = String(s || '').replace(/\D/g, ''); return d.length === 9 ? '+998' + d : /^998/.test(d) ? d.length === 12 ? '+' + d : '' : d.length >= 10 && d.length <= 15 && !d.startsWith('0') ? '+' + d : ''; };
export function orderId(uid, k, now = Date.now()) { const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', h = createHash('sha256').update(`${uid}|${k}`).digest(), d = new Date(now + 5 * 3600e3).toISOString(); return d.slice(5, 7) + d.slice(8, 10) + '-' + [...h.subarray(0, 5)].map(b => A[b % 32]).join(''); }

async function order(req) {
  const b = await body(req, 8000), u = b && initUser(b.init); if (!u) return json(401, { err: 'Sahifa eskirgan. Uni yoping va botdan qayta oching.' });
  return place(u, b);
}
/* u: Telegram тасдиқлаган одам */
export async function place(u, b) {
  if (!admin()) return json(503, { err: 'Sotuvchi hali ulanmagan. Keyinroq urinib ko‘ring.' });
  const name = clean(b.name, 60), tel = phone(b.tel), city = clean(b.city, 150), note = clean(b.note, 300), q = b.q, k = clean(b.k, 40), src = /^[\w-]{1,20}$/.test(b.s) ? b.s : '';
  const bad = name.length < 2 ? ['name', 'Ismingizni yozing.'] : !tel ? ['tel', 'Telefon raqami to‘liq emas. Masalan: 90 123 45 67'] : city.length < 3 ? ['city', 'Shahar va manzilni yozing.'] : !(Number.isInteger(q) && q >= 1 && q <= 10) ? ['q', 'Soni 1 dan 10 gacha bo‘lsin.'] : k.length < 8 ? ['', 'Sahifani qayta oching.'] : null;
  if (bad) return json(400, { f: bad[0], err: bad[1] });
  const x = live(await shop(true)).find(i => i.id === b.m); if (!x) return json(409, { err: 'Bu mahsulot hozir sotuvda yo‘q. Sahifani qayta oching.' });
  if (x.p !== b.p) return json(409, { err: `Narx o‘zgargan: ${som(x.p)}. Sahifani qayta oching.` }); // мижоз кўрган нарх билан олади
  const c = x.c.length ? x.c.find(i => i === b.c) : ''; if (c === undefined) return json(400, { f: 'c', err: 'Rangni tanlang.' });
  const id = orderId(u.id, k), sum = x.p * q;
  const old = await store.now.read(ORDERS); if (old.data?.list?.some(o => o.id === id)) return json(200, { ok: true, id }); // жавоб йўлда йўқолиб, қайта юборилган
  if (limit('o' + u.id, 5, 3600e3)) return json(429, { err: 'Juda ko‘p buyurtma. Bir soatdan keyin urinib ko‘ring yoki botga yozing.' });
  if (!once('o' + id)) return json(200, { ok: true, id });
  try { await say(admin(), `🛍 #u${u.id} Buyurtma №${id}\n\n${x.n}${c ? `, ${c}` : ''} × ${q} = ${som(sum)}\n\nIsm: ${name}\nTelefon: ${tel}\nManzil: ${city}${note ? `\nIzoh: ${note}` : ''}\nTelegram: ${who(u)}${src ? `\nQayerdan: ${src}` : ''}\n\nHolat: ${ST.n}`, orderRows('n', id, u.id)); }
  catch (e) { seen.delete('o' + id); log('buyurtma', e); return json(502, { err: 'Buyurtma yuborilmadi. Yana bir marta bosing.' }); }
  await Promise.all([editOrders(d => { d.list = [{ id, m: x.id, q, sum, st: 'n', at: Date.now(), ...(src ? { s: src } : {}) }, ...d.list].slice(0, 3000); }).catch(e => log('hisob', e)),
    quiet(say(u.id, `Buyurtma №${id} qabul qilindi ✅\n\n${x.n}${c ? `, ${c}` : ''} × ${q}\nJami: ${som(sum)}\n\nSotuvchi ${tel} raqamiga qo‘ng‘iroq qilib, to‘lov va yetkazishni kelishadi. Raqam xato bo‘lsa, shu yerga yozing.`))]);
  return json(200, { ok: true, id });
}

/* ---- тугмалар ---- */
async function press(q) {
  const id = q.from.id, m = q.message, [a, b, c, d] = String(q.data || '').split(':'), done = (text, alert) => quiet(tg('answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text, show_alert: !!alert } : {}) }));
  if (['o', 'p', 'w'].includes(a) && id !== admin()) return done();
  if (a === 'o') {
    const at = { chat_id: m.chat.id, message_id: m.message_id }, st = stOf(m.text || ''), rows = r => tg('editMessageReplyMarkup', { ...at, reply_markup: { inline_keyboard: r } });
    if (!st) return done('Bu xabar eskirgan.', true);
    if (b === 'b') { await quiet(rows(orderRows(st, c, d))); return done(); }
    if (!NEXT[st].includes(b === 'q' ? 'x' : b)) return done('Holat allaqachon o‘zgargan.');
    if (b === 'q') { await quiet(rows([[cb('Ha, bekor qilish', `o:x:${c}:${d}`), cb('Orqaga', `o:b:${c}:${d}`)]])); return done(); }
    if (!once(`s${c}${b}`)) return done();
    try { await tg('editMessageText', { ...at, text: m.text.slice(0, m.text.lastIndexOf('\n')) + '\nHolat: ' + ST[b], link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: orderRows(b, c, d) } }); } catch (e) { seen.delete(`s${c}${b}`); log('holat', e); return done('O‘zgarmadi. Qayta bosing.', true); }
    const [, sent] = await Promise.all([editOrders(o => { const x = o.list.find(i => i.id === c); if (!x) return false; x.st = b; }).catch(e => log('hisob', e)), quiet(say(+d, `Buyurtma №${c} ${TELL[b]}`))]);
    return done(sent ? 'Mijozga xabar yuborildi' : 'Holat o‘zgardi, lekin mijozga xabar bormadi. Qo‘ng‘iroq qiling.', !sent);
  }
  if (a === 'p') {
    const at = { chat_id: m.chat.id, message_id: m.message_id }; let x;
    if (b === 'del2') { await editShop(s => { s.items = s.items.filter(i => i.id !== c); }); await quiet(tg('editMessageCaption', { ...at, caption: 'O‘chirildi.' })); return done('O‘chirildi'); }
    const s = b === 'on' || b === 'off' ? await editShop(s => { x = s.items.find(i => i.id === c); if (!x) return false; x.on = b === 'on'; }) : await shop(true); x ||= s.items.find(i => i.id === c);
    if (!x) return done('Bu mahsulot o‘chirilgan.', true);
    await quiet(tg('editMessageCaption', { ...at, caption: itemText(x), reply_markup: { inline_keyboard: itemRows(x, b === 'del') } }));
    if (b === 'on' && s.wait.length) await say(id, `🔔 ${s.wait.length} kishi sotuvni kutmoqda. Xabar berish: /xabar`);
    return done(b === 'on' ? 'Sotuvga chiqdi' : b === 'off' ? 'Yashirildi' : '');
  }
  if (a === 'w') {
    await done('Yuborilmoqda…'); const l = [...(await shop(true)).wait], sent = [], gone = []; if (!l.length || !once('w' + m.message_id)) return;
    for (let i = 0; i < l.length; i += 20) { // Telegram секундига 30 тадан ортиқ хабарни рад этади
      if (i) await new Promise(r => setTimeout(r, 1000));
      await Promise.all(l.slice(i, i + 20).map(u => menuNews(u).then(() => sent.push(u), e => { if (e.code === 403 || e.code === 400) gone.push(u); else log('xabar', e); })));
    }
    const drop = new Set([...sent, ...gone]); await editShop(s => { s.wait = s.wait.filter(u => !drop.has(u)); });
    const left = l.length - drop.size; return say(id, `${sent.length} kishiga yuborildi.${gone.length ? ` ${gone.length} kishi botni to‘xtatgan.` : ''}${left ? ` ${left} kishiga bormadi, /xabar bilan qayta yuboring.` : ''}`);
  }
  if (limit('c' + id, 40, 60e3)) return done('Biroz sekinroq bosing.');
  await done();
  if (a === 'list') return list(id);
  if (a === 'apk') return apk(id);
  if (a === 'info') return say(id, (await shop()).info || 'Bu bo‘lim hali yozilmagan. Savolingizni shu yerga yozing.');
  if (a === 'ask') return say(id, 'Savolingizni shu yerga yozing. Rasm yoki ovozli xabar ham yuborsa bo‘ladi.');
  if (a === 'wait') { if (!(await shop()).wait.includes(id)) await editShop(s => { if (s.wait.includes(id) || s.wait.length >= 5000) return false; s.wait.push(id); }); return say(id, 'Yozib qo‘ydik. Sotuv boshlanganda bir marta xabar beramiz.', [[cb('Xabar kerak emas', 'unwait')]]); }
  if (a === 'unwait') { await editShop(s => { if (!s.wait.includes(id)) return false; s.wait = s.wait.filter(u => u !== id); }); return say(id, 'Ro‘yxatdan chiqarildingiz.'); }
}
const menuNews = u => say(u, 'Sotuv boshlandi! Siz xabar berishni so‘ragan edingiz.', [[buy('kutgan')], [cb('⌚ Mahsulotlar', 'list')]]);

/* ---- улаш: вебхук, буйруқлар ва тавсиф. Такрор чақирса ҳам зарари йўқ ---- */
export const CMD = { pub: [['start', 'Bosh menyu'], ['mahsulotlar', 'Mahsulotlar va narxlar'], ['ilova', 'Ilovani yuklash']], own: [['start', 'Sotuvchi bo‘limi'], ['mahsulot', 'Hamma mahsulot'], ['hisobot', 'Sotuv hisoboti'], ['shart', 'Yetkazish va kafolat matni'], ['xabar', 'Kutayotganlarga xabar'], ['mijoz', 'Mijoz ko‘rinishi']] };
let setupAt = 0;
async function setup() {
  if (Date.now() - setupAt < 20e3) return json(429, { err: 'Birozdan keyin qayta oching.' }); setupAt = Date.now();
  try {
    const me = await tg('getMe'), { pub, own } = CMD, C = l => l.map(([command, description]) => ({ command, description }));
    await tg('setWebhook', { url: PROD + '/api/bot', secret_token: hookSecret(), allowed_updates: ['message', 'callback_query'], max_connections: 20 });
    await Promise.all([tg('setMyCommands', { commands: C(pub) }), tg('setMyDescription', { description: '«Sog‘lom hayot 30+»: ilovani yuklab oling, mahsulot buyurtma qiling va savol bering.' }), tg('setMyShortDescription', { short_description: '«Sog‘lom hayot 30+» rasmiy boti: ilova va buyurtma.' })].map(quiet));
    const adm = admin() ? !!await quiet(tg('setMyCommands', { commands: C(own), scope: { type: 'chat', chat_id: admin() } })) : false; // сотувчи ҳали START босмаган бўлса, false
    const ok = await shop(true).then(() => true, () => false);
    return json(200, { ok: adm && ok, bot: '@' + me.username, sotuvchi: adm, ombor: ok });
  } catch (e) { log('ulash', e); return json(502, { err: e.code === 401 || e.code === 404 ? 'Token noto‘g‘ri.' : 'Telegram javob bermadi.' }); }
}

export async function GET(req) {
  const q = new URL(req.url).searchParams; if (!ready()) return json(503, { err: 'Bot hali sozlanmagan.' });
  if (q.has('setup')) return setup();
  try {
    const l = live(await shop());
    if (q.has('photo')) {
      const x = l.find(i => i.id === q.get('photo')); if (!x) return json(404, { err: 'Rasm yo‘q' });
      const f = await tg('getFile', { file_id: x.ph }), r = await fetch(`https://api.telegram.org/file/bot${token()}/${f.file_path}`, { signal: AbortSignal.timeout(9000) }).catch(() => null);
      return r?.ok ? new Response(r.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=3600, s-maxage=86400' } }) : json(502, { err: 'Rasm ochilmadi' });
    }
    return json(200, { items: l.map(({ id, n, p, c, d, ph }) => ({ id, n, p, c, d, v: createHash('sha256').update(ph).digest('hex').slice(0, 8) })) });
  } catch (e) { log('ochish', e); return json(503, { err: 'Hozir ochilmadi. Birozdan keyin urinib ko‘ring.' }); }
}
export async function POST(req) {
  if (!ready()) return json(503, { err: 'Bot hali sozlanmagan.' });
  if (new URL(req.url).searchParams.has('order')) try { return await order(req); } catch (e) { log('buyurtma', e); return json(503, { err: 'Hozir qabul qilinmadi. Birozdan keyin yana bosing.' }); }
  if (!same(req.headers.get('x-telegram-bot-api-secret-token') || '', hookSecret())) return json(401, { err: 'Ruxsat yo‘q' });
  const u = await body(req, 400_000); if (!u || !once('u' + u.update_id)) return json(200, {});
  const q = u.callback_query, m = u.message, id = q ? q.from?.id : m?.chat?.id;
  try { if (q?.message?.chat?.type === 'private') await press(q); else if (m?.chat?.type === 'private' && m.from && !m.from.is_bot) await (id === admin() ? seller(m) : client(m)); }
  catch (e) { log('xabar', e); if (e.code !== 403) await quiet(say(id, id === admin() ? 'Bajarilmadi. Vercel’da Blob ombori ulanganini tekshiring yoki qayta urining.' : 'Hozir bajarilmadi. Birozdan keyin qayta urining.')); }
  return json(200, {}); // хато бўлса ҳам 200: акс ҳолда Telegram ўша хабарни қайта-қайта юборади
}
