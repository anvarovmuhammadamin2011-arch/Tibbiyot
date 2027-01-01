import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { store, EMPTY, APKURL, HIST, MAIN, validate, publicView, authed, cookie, today } from '../api/_lib.js';
import * as login from '../api/login.js';
import * as content from '../api/content.js';

const H = 'https://x.test', PW = 'sinov-uchun-parol-1';
process.env.ADMIN_PASSWORD = PW; login._delay.ms = 1; console.error = () => {};
let mem, hist, reads;
const reset = () => { mem = { data: EMPTY, etag: '' }; hist = { data: null, etag: '' }; reads = 0; login._reset(); };
store.now = { read: async f => { reads++; return structuredClone(f === HIST ? hist : mem); }, write: async (f, d, e) => { const o = f === HIST ? hist : mem; if (e !== o.etag) return null; o.data = d; return o.etag = 'e' + Math.random(); } };
const rq = (p, method = 'GET', b, h = {}) => new Request(H + p, { method, headers: { host: 'x.test', ...(method === 'GET' ? {} : { origin: H, 'content-type': 'application/json' }), ...h }, body: b === undefined ? undefined : typeof b === 'string' ? b : JSON.stringify(b) });
const enter = async (password = PW, h) => login.POST(rq('/api/login', 'POST', { password }, h));
const ck = r => r.headers.get('set-cookie').split(';')[0];
const item = (o = {}) => ({ id: 'a1', type: 'weather', t: { cy: 'Ёмғир', la: 'Yomgʻir', ru: 'Дождь' }, b: { cy: 'Эҳтиёт бўлинг' }, from: '', to: '', pub: true, ...o });

test('кириш: тўғри, нотўғри, параллел ва 5 мартадан кейин', async () => {
  reset(); const r = await enter(); assert.equal(r.status, 200);
  for (const w of ['HttpOnly', 'Secure', 'SameSite=Strict', '__Host-']) assert.ok(r.headers.get('set-cookie').includes(w), w);
  assert.equal((await enter('xato')).status, 401); assert.equal((await enter(['a'])).status, 401);
  const l = await Promise.all(Array.from({ length: 10 }, () => enter('xato'))); assert.equal(l.filter(x => x.status === 401).length, 3);
  assert.equal((await enter()).status, 429); assert.equal((await enter(PW, { 'x-real-ip': '9' })).status, 200);
});
test('парол йўқ ёки қисқа бўлса, кириб бўлмайди', async () => {
  reset(); for (const p of ['', 'qisqa']) { process.env.ADMIN_PASSWORD = p; assert.equal((await enter(p)).status, 503); assert.equal(authed(rq('/', 'GET', undefined, { cookie: '__Host-admin=9999999999.' + 'a'.repeat(43) })), false); }
  process.env.ADMIN_PASSWORD = PW;
});
test('cookie: сохта, муддати ўтган, парол алмашган', async () => {
  const c = cookie().split(';')[0], g = x => authed(rq('/', 'GET', undefined, { cookie: x })); assert.equal(g('a=1; ' + c + '; b=2'), true);
  assert.equal(g(c.slice(0, -5) + 'AAAAA'), false); assert.equal(g(c.replace(/=\d/, '=9')), false); assert.equal(g(cookie(Date.now() - 9 * 3600e3).split(';')[0]), false); assert.equal(g(''), false);
  process.env.ADMIN_PASSWORD = PW + '2'; assert.equal(g(c), false); process.env.ADMIN_PASSWORD = PW;
});
test('ёзиш: паролсиз, бошқа сайтдан, HTML шаклида', async () => {
  reset(); const cookie = ck(await enter()), b = { data: { ...EMPTY, items: [item()] }, etag: '' };
  assert.equal((await content.PUT(rq('/api/content', 'PUT', b))).status, 401);
  assert.equal((await content.PUT(rq('/api/content', 'PUT', b, { cookie, origin: 'https://yomon.test' }))).status, 403);
  assert.equal((await content.PUT(rq('/api/content', 'PUT', b, { cookie, 'content-type': 'text/plain' }))).status, 400);
  assert.equal((await content.PUT(rq('/api/content', 'PUT', '{buzuq', { cookie }))).status, 400); assert.deepEqual(mem.data, EMPTY);
  assert.equal((await content.PUT(rq('/api/content', 'PUT', b, { cookie }))).status, 200); assert.equal(mem.data.items.length, 1);
  assert.equal((await content.PUT(rq('/api/content', 'PUT', b, { cookie }))).status, 409);
});
test('ўқиш: қоралама ва муддати ўтгани чиқмайди, ҳаммаси фақат админга', async () => {
  reset(); mem = { data: { items: [item(), item({ id: 'q', pub: false }), item({ id: 'o', to: '2020-01-01' }), item({ id: 'k', from: '2099-01-01' })], videos: [], off: [] }, etag: 'z' };
  const r = await content.GET(rq('/api/content')), j = await r.json(); assert.deepEqual(j.items.map(x => x.id), ['a1', 'k']); assert.ok(!('pub' in j.items[0]) && !('etag' in j)); assert.match(r.headers.get('cache-control'), /s-maxage=300/);
  const a = await content.GET(rq('/api/content?all=1')); assert.equal(a.status, 401); assert.match(a.headers.get('cache-control'), /no-store/);
  const f = await content.GET(rq('/api/content?all=1', 'GET', undefined, { cookie: ck(await enter()) })); assert.equal((await f.json()).data.items.length, 4); assert.match(f.headers.get('cache-control'), /no-store/);
  const n = reads; assert.equal((await content.GET(rq('/api/content?x=1'))).status, 400); assert.equal(reads, n);
});
test('сақлаш жойи ишламаса, 503 ва кэшланмайди', async () => { const s = store.now; store.now = { read: async () => { throw new Error('maxfiy token'); } }; const r = await content.GET(rq('/api/content')); assert.equal(r.status, 503); assert.ok(!(await r.text()).includes('token')); assert.match(r.headers.get('cache-control'), /no-store/); store.now = s; });
test('текширув', () => {
  const v = o => validate({ ...EMPTY, ...o }), vid = o => ({ id: 'aaaaaaaaaaa', s: 'food', l: 'ru', min: 5, by: 'x', t: { ru: 'x' }, pub: true, ...o });
  assert.deepEqual(v({ items: [item({ t: { cy: '<b>x</b>' }, zarar: 1 })] }).data.items[0], { ...item(), t: { cy: '<b>x</b>', la: '', ru: '' }, b: { cy: 'Эҳтиёт бўлинг', la: '', ru: '' } });
  for (const o of [{ type: 'x' }, { id: '../a' }, { t: {} }, { t: { cy: 5 } }, { t: { cy: 'x'.repeat(121) } }, { b: { cy: 'x'.repeat(2001) } }, { from: '2026-02-30' }, { from: '2026-02-02', to: '2026-02-01' }]) assert.ok(v({ items: [item(o)] }).err, JSON.stringify(o).slice(0, 50));
  assert.ok(v({ items: [item(), item()] }).err); assert.ok(v({ items: [null] }).err); assert.ok(v({ videos: [vid({ id: '"><script>' })] }).err); assert.ok(v({ videos: [vid({ min: 9999 })] }).err); assert.ok(v({ off: [5] }).err); assert.ok(validate(null).err); assert.ok(!v({ videos: [vid()] }).err);
  assert.equal(today(Date.UTC(2026, 11, 25, 20)), '2026-12-26'); assert.equal(publicView({ ...EMPTY, items: [item({ to: '2026-12-25' })] }, '2026-12-25').items.length, 1);
});

const TX = (o = {}) => ({ v: { t: ['Диабет', 'Диабет'], hab: [['Сув ичинг', 'Пейте воду'], ['Юринг', '']] }, doc: null, pub: true, ...o }), tv = (k, x) => validate({ ...EMPTY, texts: { [k]: x } });
test('матн: шифокор белгиси матнга боғланган', () => {
  const a = tv('dis:diabetes', TX({ doc: { name: 'Др. Синов', date: '2026-01-05' } })).data.texts['dis:diabetes']; assert.match(a.doc.h, /^[0-9a-f]{24}$/);
  assert.deepEqual(tv('dis:diabetes', a).data.texts['dis:diabetes'], a, 'ўзгармаган матнда қолади');
  assert.equal(tv('dis:diabetes', { ...a, v: { ...a.v, t: ['Бошқа', ''] } }).data.texts['dis:diabetes'].doc, null, 'матн ўзгарса тушади');
  const p = publicView({ ...EMPTY, texts: { 'dis:diabetes': a, 'veg:sabzi': { ...a, pub: false } } }).texts; assert.deepEqual(Object.keys(p), ['dis:diabetes']); assert.deepEqual(p['dis:diabetes'].doc, { name: 'Др. Синов', date: '2026-01-05' });
  for (const [k, x] of [['dis:stroke', TX()], ['red', TX()], ['__proto__x', TX()], ['dis:a', {}], ['dis:a', TX({ v: { t: ['', 'x'] } })], ['dis:a', TX({ v: { t: ['x'.repeat(601), ''] } })], ['dis:a', TX({ v: { T1: ['a', ''] } })], ['dis:a', TX({ v: { hab: Array(13).fill(['a', '']) } })], ['dis:a', TX({ v: { t: [5, ''] } })], ['dis:a', TX({ doc: { name: '', date: '2026-01-05' } })], ['dis:a', TX({ doc: { name: 'A', date: '2099-01-01' } })]]) assert.ok(tv(k, x).err, k + JSON.stringify(x).slice(0, 60));
});
test('версия: фақат ишончли ҳавола', async () => {
  const G = 'https://github.com/anvarovmuhammadamin2011-arch/Tibbiyot/releases/', v = (url, name = '1.3') => validate({ ...EMPTY, app: { name, url, b: { cy: 'x' }, pub: true } });
  for (const u of [G + 'download/v1.3/soglom-hayot-1.3.apk', G + 'latest', 'https://tibbiyot-eta.vercel.app/soglom-hayot-1.3.apk']) assert.ok(v(u).data, u);
  for (const u of ['https://yomon.test/a.apk', G + '../../../yomon/x/releases/a.apk', 'http://tibbiyot-eta.vercel.app/a.apk', 'https://tibbiyot-eta.vercel.app.yomon.test/a.apk', 'https://tibbiyot-eta.vercel.app@yomon.test/a.apk', 'javascript:alert(1)', G + 'a\nb', '']) assert.ok(v(u).err, u);
  assert.ok(v(G + 'latest', '1').err); assert.ok(v(G + 'latest', '1.x').err); assert.equal(publicView({ ...EMPTY, app: { ...v(G + 'latest').data.app, pub: false } }).app, null);
  assert.ok((await readFile(new URL('../maket/src/texts.js', import.meta.url), 'utf8')).includes('APKURL=' + APKURL.source.replace(/^/, '/')), 'икки жойда бир хил');
});
test('тарих: ҳар сақлашда олдинги ҳолат, 20 тагача, қайтариш', async () => {
  reset(); const cookie = ck(await enter()), put = (d, note, etag = mem.etag) => content.PUT(rq('/api/content', 'PUT', { data: d, etag, note }, { cookie }));
  assert.equal((await content.GET(rq('/api/content?history=1'))).status, 401);
  await put({ ...EMPTY, items: [item()] }, 'биринчи'); assert.deepEqual(hist.data.list[0].data, EMPTY, 'биринчи ўзгаришни ҳам қайтариб бўлади');
  await put(EMPTY, 'ўчирилди'); const l = (await (await content.GET(rq('/api/content?history=1', 'GET', undefined, { cookie }))).json()).list; assert.equal(l.length, 2); assert.equal(l[0].note, 'ўчирилди'); assert.equal(l[0].data.items[0].id, 'a1');
  assert.equal((await put(EMPTY, 'x', 'eski')).status, 409); assert.equal(hist.data.list.length, 2, 'зиддиятда тарих ёзилмайди');
  assert.equal((await put(l[0].data, 'қайтарилди')).status, 200); assert.equal(mem.data.items.length, 1);
  for (let i = 0; i < 25; i++) await put(EMPTY, 'n' + i); assert.equal(hist.data.list.length, 20); assert.equal(hist.data.list[0].note, 'n24');
  const s = store.now, d0 = mem.data; store.now = { read: s.read, write: async (f, ...a) => { if (f === HIST) throw new Error('x'); return s.write(f, ...a); } }; assert.equal((await put({ ...EMPTY, items: [item()] }, 'y')).status, 503); assert.equal(mem.data, d0, 'тарих ёзилмаса, асосий ҳам ўзгармайди'); store.now = s;
  mem = { data: { items: [], videos: [], off: [] }, etag: 'o' }; const o = await (await content.GET(rq('/api/content'))).json(); assert.deepEqual(o, { ...EMPTY }, 'эски шаклдаги файл ўқилади');
});
test('ҳамкор ошхоналар', () => {
  const s = o => ({ id: 'a1', t: { cy: 'Ошхона' }, b: {}, area: {}, tel: '+998901234567', tg: '', pub: true, ...o }), v = (...l) => validate({ ...EMPTY, shops: l });
  const d = v(s(), s({ id: 'a2', tel: '', tg: 'sinov_osh', pub: false })).data; assert.equal(d.shops.length, 2); assert.deepEqual(publicView(d).shops.map(x => [x.id, 'pub' in x]), [['a1', false]]);
  for (const o of [{ tel: '', tg: '' }, { tel: '103' }, { tel: 5 }, { tg: 'https://yomon.test' }, { t: {} }, { t: { cy: 'x'.repeat(81) } }]) assert.ok(v(s(o)).err, JSON.stringify(o)); assert.ok(v(s(), s()).err);
  const { shops, ...old } = EMPTY; assert.deepEqual(validate(old).data.shops, []); assert.deepEqual(publicView(old).shops, []); assert.ok(validate({ ...EMPTY, shops: {} }).err);
});
