import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { store } from '../api/_lib.js';
import * as b from '../api/bot.js';

const H = 'https://tibbiyot-eta.vercel.app/api/bot', TK = '123456789:sinov-uchun-soxta-token-aaaaaaaaaaaa', A = 1000, U = 555;
Object.assign(process.env, { TELEGRAM_BOT_TOKEN: TK, TELEGRAM_ADMIN_ID: String(A) });
const logs = []; console.error = (...a) => logs.push(a.join(' '));
let mem, out, fail; const etag = () => 'e' + Math.random();
const reset = () => { mem = {}; out = []; fail = () => 0; b._reset(); store.now = { read: async f => structuredClone(mem[f]) || { data: null, etag: '' }, write: async (f, d, e) => { if (e !== (mem[f]?.etag || '')) return null; mem[f] = { data: structuredClone(d), etag: etag() }; return mem[f].etag; } }; };
globalThis.fetch = async (u, o) => { const m = u.split('/').pop(); if (u.includes('/file/')) return new Response('rasm'); const p = JSON.parse(o.body), c = fail(m, p); if (c) return Response.json({ ok: false, error_code: c, description: 'x' }, { status: c }); out.push([m, p]); return Response.json({ ok: true, result: m === 'getMe' ? { username: 'sinov_bot' } : { message_id: 9, file_path: 'p/a.jpg' } }); };
let n = 1; const hook = (x, s = b.hookSecret()) => b.POST(new Request(H, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': s }, body: JSON.stringify({ update_id: n++, ...x }) }));
const msg = (id, o) => hook({ message: { message_id: n, from: { id, first_name: 'Ali', username: 'ali_1' }, chat: { id, type: 'private' }, ...(typeof o === 'string' ? { text: o } : o) } });
const tap = (id, data, message = {}) => hook({ callback_query: { id: 'q' + n, from: { id }, data, message: { message_id: 5, chat: { id, type: 'private' }, ...message } } });
const last = (m = 'sendMessage') => out.filter(x => x[0] === m).at(-1)?.[1], to = id => out.filter(x => x[1].chat_id === id), shop = () => mem['bot-shop.json']?.data, orders = () => mem['bot-orders.json']?.data.list;
const bot = { is_bot: true, id: 7 };
const add = async (on = true) => { await msg(A, { photo: [{ file_id: 'kichik' }, { file_id: 'katta' }], caption: 'Aqlli braslet\n250 000 so‘m\nRanglar: qora, ko‘k\nEkransiz' }); const x = shop().items.at(-1); if (on) await tap(A, `p:on:${x.id}`); return x; };
const init = (o = {}, tk = TK) => { const q = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), query_id: 'x', signature: 'imzo', user: JSON.stringify({ id: U, first_name: 'Vali', username: 'vali' }), ...o }); q.set('hash', createHmac('sha256', createHmac('sha256', 'WebAppData').update(tk).digest()).update([...q].map(([k, v]) => `${k}=${v}`).sort().join('\n')).digest('hex')); return q.toString(); };
let k = 0; const order = async (x, o = {}) => { const r = await b.POST(new Request(H + '?order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ init: init(), m: x.id, p: x.p, c: 'qora', q: 2, name: 'Vali Aliyev', tel: '90 123 45 67', city: 'Andijon', note: '', s: 'ig', k: 'kalit-0000' + k++, ...o }) })); return [r.status, await r.json()]; };

test('рухсат: сохта вебхук, такрор, гуруҳ', async () => {
  reset(); assert.equal((await hook({ message: {} }, 'xato')).status, 401); assert.equal((await b.POST(new Request(H, { method: 'POST', body: '{}' }))).status, 401); assert.equal(out.length, 0);
  const same = { update_id: 999999, message: { message_id: 1, from: { id: U, first_name: 'A' }, chat: { id: U, type: 'private' }, text: '/start' } }; await hook(same); await hook(same); assert.equal(out.length, 1);
  await hook({ message: { message_id: 1, from: { id: U }, chat: { id: -5, type: 'group' }, text: 'x' } }); assert.equal(out.length, 1);
  process.env.TELEGRAM_BOT_TOKEN = ''; assert.equal((await b.GET(new Request(H))).status, 503); assert.equal((await hook({})).status, 503); process.env.TELEGRAM_BOT_TOKEN = TK;
});
test('маҳсулот: қўшиш, чиқариш, нарх, ўчириш', async () => {
  reset(); const x = await add(false); assert.deepEqual([x.n, x.p, x.c, x.d, x.ph, x.on], ['Aqlli braslet', 250000, ['qora', 'ko‘k'], 'Ekransiz', 'katta', false]);
  await msg(U, '/start ig'); assert.ok(JSON.stringify(last()).includes('"wait"')); assert.deepEqual((await (await b.GET(new Request(H))).json()).items, []);
  await tap(U, `p:on:${x.id}`); assert.equal(shop().items[0].on, false); // бегона одам бошқара олмайди
  await tap(A, `p:on:${x.id}`); assert.ok(shop().items[0].on); b._reset(); await msg(U, '/start ig'); assert.equal(last().reply_markup.inline_keyboard[0][0].web_app.url, 'https://tibbiyot-eta.vercel.app/buyurtma?s=ig');
  const card = { reply_to_message: { from: bot, caption: `#m${x.id} ✅ Sotuvda` } }; await msg(A, { ...card, text: '300 000' }); assert.equal(shop().items[0].p, 300000); await msg(A, { ...card, text: 'salom' }); assert.equal(shop().items[0].p, 300000); await msg(A, { ...card, photo: [{ file_id: 'yangi' }] }); assert.equal(shop().items[0].ph, 'yangi');
  await msg(U, { ...card, text: '1000' }); assert.equal(shop().items[0].p, 300000);
  const pub = (await (await b.GET(new Request(H))).json()).items[0]; assert.deepEqual(Object.keys(pub).sort(), ['c', 'd', 'id', 'n', 'p', 'v']); assert.equal(await (await b.GET(new Request(H + '?photo=' + x.id))).text(), 'rasm'); assert.equal((await b.GET(new Request(H + '?photo=yoq'))).status, 404);
  await msg(A, { photo: [{ file_id: 'z' }], caption: 'narxsiz' }); assert.equal(shop().items.length, 1); await tap(A, `p:del:${x.id}`); assert.equal(shop().items.length, 1); await tap(A, `p:del2:${x.id}`); assert.equal(shop().items.length, 0);
  for (const [s, v] of [['250000', 250000], ['250 000 so‘m', 250000], ['250.000 сўм', 250000], ['12', 0], ['ming', 0], ['9'.repeat(12), 0]]) assert.equal(b.price(s), v);
});
test('буюртма: тўлиқ йўл', async () => {
  reset(); const x = await add(), [s, j] = await order(x); assert.equal(s, 200); assert.match(j.id, /^\d{4}-[2-9A-Z]{5}$/);
  const m = to(A).at(-1)[1]; for (const t of [`#u${U}`, j.id, 'Aqlli braslet, qora × 2 = 500 000 so‘m', 'Vali Aliyev', '+998901234567', 'Andijon', '@vali', 'Qayerdan: ig', 'Holat: 🆕 Yangi']) assert.ok(m.text.includes(t), t);
  assert.ok(last().chat_id === U && last().text.includes(j.id)); assert.deepEqual(Object.keys(orders()[0]).sort(), ['at', 'id', 'm', 'q', 's', 'st', 'sum']); assert.ok(!/Vali|90123|Andijon|\b555\b/.test(JSON.stringify(mem))); // шахсий маълумот сақланмайди
  let text = m.text; const go = async (st, who = A) => { const i = out.length; await tap(who, `o:${st}:${j.id}:${U}`, { text }); const e = out.slice(i).find(y => y[0] === 'editMessageText'); if (e) text = e[1].text; return e; };
  assert.ok(!await go('c', U)); assert.equal(orders()[0].st, 'n'); assert.ok(!await go('d')); // босқичдан сакраб бўлмайди
  assert.ok(await go('c')); assert.ok(last().text.includes('tasdiqlandi')); assert.equal(last().chat_id, U); const c = out.length; await tap(A, `o:c:${j.id}:${U}`, { text: m.text }); assert.ok(!out.slice(c).some(y => y[0] === 'sendMessage')); // икки марта босилса, хабар битта
  assert.ok(!await go('q')); assert.ok(JSON.stringify(last('editMessageReplyMarkup')).includes(`o:x:${j.id}`)); await go('s'); await go('d'); assert.equal(orders()[0].st, 'd'); assert.ok(text.endsWith('Holat: 💰 Topshirildi')); assert.deepEqual(last('editMessageText').reply_markup.inline_keyboard, []); assert.ok(!await go('x'));
  await msg(A, '/hisobot'); assert.ok(last().text.includes('Topshirildi: 1 ta, 500 000 so‘m') && last().text.includes('ig 1'));
});
test('буюртма: хато маълумот ва қайта юбориш', async () => {
  reset(); const x = await add();
  for (const [o, s, f] of [[{ init: init({}, 'x' + TK) }, 401], [{ init: init({ auth_date: '1000' }) }, 401], [{ init: init().replace('Vali', 'Soxta') }, 401], [{ init: '' }, 401], [{ name: ' ' }, 400, 'name'], [{ tel: '123' }, 400, 'tel'], [{ city: '' }, 400, 'city'], [{ q: 0 }, 400, 'q'], [{ q: 1.5 }, 400, 'q'], [{ q: 11 }, 400, 'q'], [{ c: 'sariq' }, 400, 'c'], [{ p: 1 }, 409], [{ m: 'yoq' }, 409]]) { const r = await order(x, o); assert.equal(r[0], s, JSON.stringify(o).slice(0, 60)); if (f) assert.equal(r[1].f, f); }
  assert.equal(orders(), undefined);
  const inj = await order(x, { name: 'Vali\n\nHolat: ✅ Tasdiqlandi', note: 'a\u202eb' }); assert.equal(inj[0], 200); const t = to(A).at(-1)[1].text; assert.ok(t.includes('Ism: Vali Holat: ✅ Tasdiqlandi\n') && t.endsWith('Holat: 🆕 Yangi') && !t.includes('\u202e'));
  fail = m => m === 'sendMessage' ? 500 : 0; assert.equal((await order(x, { k: 'takror-1234' }))[0], 502); fail = () => 0; const i = out.length, a = await order(x, { k: 'takror-1234' }), c = await order(x, { k: 'takror-1234' }); assert.equal(a[0], 200); assert.equal(a[1].id, c[1].id); assert.equal(out.slice(i).filter(y => y[1].chat_id === A).length, 1);
  b._reset(); assert.equal((await order(x, { k: 'takror-1234' }))[1].id, a[1].id); assert.equal(orders().filter(o => o.id === a[1].id).length, 1); // бошқа сервер нусхасида ҳам битта
  let r; for (let z = 0; z < 6; z++) r = await order(x); assert.equal(r[0], 429);
  store.now.write = async () => { throw new Error('yozilmadi'); }; b._reset(); const w = await order(x); assert.equal(w[0], 200); assert.ok(to(A).at(-1)[1].text.includes(w[1].id)); // омбор ишламаса ҳам буюртма сотувчига етади
});
test('савол ва жавоб', async () => {
  reset(); await msg(U, 'Kafolati bormi?'); const q = to(A)[0][1].text; assert.ok(q.startsWith(`❓ #u${U} Ali (@ali_1)`) && q.includes('Kafolati')); assert.ok(last().chat_id === U && last().text.includes('103'));
  await msg(A, { text: 'Ha, bor', reply_to_message: { from: bot, text: q } }); assert.ok(to(U).at(-1)[1].text.includes('Ha, bor')); await msg(A, { voice: {}, reply_to_message: { from: bot, text: q } }); assert.equal(last('copyMessage').chat_id, U);
  await hook({ message: { message_id: 3, from: { id: U, first_name: '#u777 Soxta' }, chat: { id: U, type: 'private' }, text: '#u888 salom' } }); const f = to(A).at(-1)[1].text; await msg(A, { text: 'javob', reply_to_message: { from: bot, text: f } }); assert.ok(to(U).at(-1)[1].text.includes('javob')); assert.equal(to(777).length + to(888).length, 0);
  fail = (m, p) => p.chat_id === U ? 403 : 0; await msg(A, { text: 'yana', reply_to_message: { from: bot, text: q } }); assert.ok(last().text.includes('to‘xtatgan')); fail = () => 0;
  await msg(U, { photo: [{ file_id: 'r' }], caption: 'Nomi\n5000' }); assert.equal(shop(), undefined); assert.equal(last('copyMessage').chat_id, A); const i = out.length; await msg(U, { contact: { phone_number: '1' } }); assert.equal(out.length, i);
  for (let z = 0; z < 20; z++) await msg(U, 'spam'); assert.ok(to(A).length < 25 && last().text.includes('Juda ko‘p'));
});
test('илова, шарт, кутиш рўйхати', async () => {
  reset(); await msg(A, { document: { file_id: 'APK', file_name: 'soglom-hayot-2.0.apk' } }); await msg(A, { document: { file_id: 'X', file_name: 'virus.exe' } }); assert.equal(shop().apk.f, 'APK'); await msg(U, { document: { file_id: 'Y', file_name: 'a.apk' } }); assert.equal(shop().apk.f, 'APK'); await tap(U, 'apk'); assert.equal(last('sendDocument').document, 'APK');
  await msg(A, '/shart Yetkazish: 2 kun\nKafolat: 10 kun'); await tap(U, 'info'); assert.ok(last().text.includes('Kafolat: 10 kun')); await msg(A, '/shart yoq'); assert.equal(shop().info, '');
  for (const u of [U, 556, 557, U]) await tap(u, 'wait'); assert.deepEqual(shop().wait, [U, 556, 557]); await tap(557, 'unwait'); assert.equal(shop().wait.length, 2); await msg(A, '/xabar'); assert.ok(last().text.includes('Avval mahsulotni'));
  await add(); await msg(A, '/xabar'); await tap(U, 'w:go'); assert.equal(shop().wait.length, 2); fail = (m, p) => p.chat_id === 556 ? 403 : 0; await tap(A, 'w:go'); fail = () => 0; assert.deepEqual(shop().wait, []); assert.ok(to(U).at(-1)[1].text.includes('Sotuv boshlandi')); assert.ok(last().text.startsWith('1 kishiga yuborildi. 1 kishi'));
});
test('улаш ва логлар', async () => {
  reset(); const r = await (await b.GET(new Request(H + '?setup'))).json(); assert.deepEqual(r, { ok: true, bot: '@sinov_bot', sotuvchi: true, ombor: true }); const w = last('setWebhook'); assert.equal(w.url, H); assert.match(w.secret_token, /^[\w-]{43}$/); assert.ok(!w.secret_token.includes(TK)); assert.equal((await b.GET(new Request(H + '?setup'))).status, 429);
  store.now.read = async () => { throw new Error('blob yo‘q ' + TK); }; b._reset(); assert.equal((await (await b.GET(new Request(H + '?setup'))).json()).ombor, false); assert.equal((await msg(U, '/start')).status, 200); assert.ok(last().text.includes('Hozir bajarilmadi'));
  fail = () => 500; const f = globalThis.fetch; globalThis.fetch = async u => { throw new Error(u); }; assert.equal((await msg(U, '/id')).status, 200); globalThis.fetch = f;
  assert.ok(logs.length && !/sinov-uchun|Vali|Ali|90123|\b55\d\b/.test(logs.join('\n')), logs.join('\n'));
  for (const [s, v] of [['+998 90 123-45-67', '+998901234567'], ['901234567', '+998901234567'], ['99890123456', ''], ['+7 999 123 45 67', '+79991234567'], ['12345', '']]) assert.equal(b.phone(s), v);
});
