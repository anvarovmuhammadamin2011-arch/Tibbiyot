// Админ қисми: кириш, текширув ва сақлаш. Фойдаланувчи маълумоти бу ерга умуман келмайди.
import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

export const TYPES = ['news', 'weather', 'advice', 'warn', 'veg'], SECTIONS = ['gym', 'life', 'food', 'weight', 'care'];
export const EMPTY = { items: [], videos: [], off: [], shops: [], texts: {}, app: null };
/* maket/src/texts.js'даги билан бир хил (синов солиштиради) */
export const APKURL = /^https:\/\/(github\.com\/anvarovmuhammadamin2011-arch\/Tibbiyot\/releases\/(?!.*\.\.)[\w.\/-]{1,150}|tibbiyot-eta\.vercel\.app\/[\w-][\w.-]{0,80}\.apk)$/;
export const TEL = /^\+998\d{9}$/, TG = /^[A-Za-z]\w{4,31}$/;
const MAXBYTES = 800_000; // телефон 1 МБ дан катта жавобни олмайди
const COOKIE = '__Host-admin', LIFE = 8 * 3600, MINPASS = 12;

export const json = (code, body, headers = {}) => new Response(JSON.stringify(body), { status: code, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

/* ---- кириш ---- */
const pass = () => { const p = process.env.ADMIN_PASSWORD || ''; return p.length >= MINPASS ? p : null; };
let keyOf = '', keyBuf = null;
const key = p => { if (keyOf !== p) { keyBuf = scryptSync(p, 'soglom-admin-session', 32); keyOf = p; } return keyBuf; };
const sha = s => createHash('sha256').update(s).digest();
const sign = (exp, p) => createHmac('sha256', key(p)).update(String(exp)).digest('base64url');

export const ready = () => !!pass();
export const checkPass = v => { const p = pass(); return !!p && typeof v === 'string' && v.length <= 200 && timingSafeEqual(sha(v), sha(p)); };
/* парол ўзгарса, эски кириш ўзи бекор бўлади: калит паролдан олинади */
export const cookie = (now = Date.now()) => { const e = Math.floor(now / 1000) + LIFE; return `${COOKIE}=${e}.${sign(e, pass())}; Path=/; Max-Age=${LIFE}; HttpOnly; Secure; SameSite=Strict`; };
export const noCookie = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
export function authed(req, now = Date.now()) {
  const p = pass(), m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-admin=(\d{1,12})\.([\w-]{43})(?:;|$)/);
  if (!p || !m || +m[1] * 1000 < now) return false;
  return timingSafeEqual(Buffer.from(m[2]), Buffer.from(sign(m[1], p)));
}
/* бошқа сайтдан юборилган сўров қабул қилинмайди */
export function sameSite(req) { const o = req.headers.get('origin'); try { return !!o && new URL(o).host === (req.headers.get('x-forwarded-host') || req.headers.get('host') || new URL(req.url).host); } catch { return false; } }
export async function body(req, max) {
  if (!/^application\/json\b/.test(req.headers.get('content-type') || '')) return null;
  if (+req.headers.get('content-length') > max) return null;
  const t = await req.text(); if (t.length > max) return null;
  try { return JSON.parse(t); } catch { return null; }
}

/* ---- текширув: нотаниш майдон сақланмайди, хато ёзув жимгина ташланмайди ---- */
const okDate = s => { if (s === '') return true; if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s)) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
export function validate(j) {
  const err = [], bad = (where, what) => { err.push(`${where}: ${what}`); return ''; };
  if (!j || typeof j !== 'object' || !['items', 'videos', 'off'].every(k => Array.isArray(j[k]))) return { err: ['Маълумот шакли нотўғри'] };
  if (j.items.length > 200 || j.videos.length > 200 || j.off.length > 200) return { err: ['Ёзувлар 200 тадан ошмасин'] };
  const text = (w, o, n, need) => { const r = {}; for (const k of ['cy', 'la', 'ru']) { const v = o?.[k] ?? ''; r[k] = typeof v !== 'string' ? bad(w, 'матн эмас') : v.trim().length > n ? bad(w, `${n} белгидан узун`) : v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim(); } if (need && !r.cy && !r.ru) bad(w, 'бўш'); return r; };
  const ids = new Set(), one = (w, id, re) => { if (typeof id !== 'string' || !re.test(id)) return bad(w, 'белгиси нотўғри'); if (ids.has(id)) return bad(w, 'икки марта киритилган'); ids.add(id); return id; };
  const items = j.items.map((x, i) => { const w = `${i + 1}-ёзув`, r = { id: one(w, x?.id, /^[\w-]{1,40}$/), type: TYPES.includes(x?.type) ? x.type : bad(w, 'тури нотўғри'), t: text(w + ' сарлавҳаси', x?.t, 120, true), b: text(w + ' матни', x?.b, 2000, true), from: x?.from ?? '', to: x?.to ?? '', pub: x?.pub === true };
    if (!okDate(r.from) || !okDate(r.to)) bad(w, 'санаси нотўғри'); else if (r.from && r.to && r.to < r.from) bad(w, 'тугаш санаси бошланишдан олдин'); return r; });
  ids.clear();
  const videos = j.videos.map((x, i) => { const w = `${i + 1}-видео`, min = +x?.min || 0; return { id: one(w, x?.id, /^[\w-]{11}$/), s: SECTIONS.includes(x?.s) ? x.s : bad(w, 'бўлими нотўғри'), l: ['ru', 'en'].includes(x?.l) ? x.l : 'uz', min: min >= 0 && min <= 600 ? Math.round(min) : bad(w, 'давомийлиги нотўғри'), by: typeof x?.by === 'string' ? x.by.trim().slice(0, 60) : '', t: text(w + ' номи', x?.t, 120, true), pub: x?.pub === true }; });
  ids.clear();
  if (j.shops !== undefined && (!Array.isArray(j.shops) || j.shops.length > 50)) return { err: ['Ошхоналар 50 тадан ошмасин'] };
  const shops = (j.shops || []).map((x, i) => { const w = `${i + 1}-ошхона`, tel = x?.tel || '', tg = x?.tg || '';
    if (!tel && !tg) bad(w, 'телефон ёки Telegram керак'); if (tel && !(typeof tel === 'string' && TEL.test(tel))) bad(w, 'телефони +998 билан 9 рақам бўлсин'); if (tg && !(typeof tg === 'string' && TG.test(tg))) bad(w, 'Telegram номи нотўғри');
    return { id: one(w, x?.id, /^[\w-]{1,40}$/), t: text(w + ' номи', x?.t, 80, true), b: text(w + ' матни', x?.b, 400), area: text(w + ' ҳудуди', x?.area, 120), tel, tg, pub: x?.pub === true }; });
  const off = [...new Set(j.off)]; if (off.some(x => typeof x !== 'string' || !/^[\w-]{11}$/.test(x))) bad('Яширилган видео', 'белгиси нотўғри');
  const texts = {}, tk = Object.entries(j.texts && typeof j.texts === 'object' && !Array.isArray(j.texts) ? j.texts : {});
  if (tk.length > 150) return { err: ['Матнлар 150 тадан ошмасин'] };
  for (const [k, x] of tk) {
    if (!/^(plan|(dis|veg|rec):[\w-]{1,40})$/.test(k) || k === 'dis:stroke') { bad('Матн', 'бу ёзувни ўзгартириб бўлмайди'); continue; }
    const v = {}, line = p => { if (!Array.isArray(p) || p.length !== 2 || !p.every(s => typeof s === 'string' && s.length <= 600) || !p[0].trim()) { bad(k, 'матни бўш ёки узун'); return ['', '']; } return p.map(s => s.replace(/[\u0000-\u001f]+/g, ' ').trim()); };
    const fs = Object.keys(x?.v && typeof x.v === 'object' ? x.v : {}).sort(); if (!fs.length || fs.length > 60) bad(k, 'матни йўқ');
    for (const f of fs) { if (!/^[a-z_]{1,30}$/.test(f)) { bad(k, 'майдони нотўғри'); continue; } const y = x.v[f]; v[f] = Array.isArray(y?.[0]) ? y.length <= 12 ? y.map(line) : [[bad(k, 'қатори 12 тадан кўп'), '']] : line(y); }
    /* шифокор белгиси айнан шу матнга боғланади: матн ўзгарса, эски белги ўзи тушади */
    let doc = null; const d = x?.doc;
    if (d) { const h = sha(JSON.stringify(v)).toString('hex').slice(0, 24), name = typeof d.name === 'string' ? d.name.replace(/[\u0000-\u001f]+/g, ' ').trim() : ''; if (!name || name.length > 80) bad(k, 'шифокор исми йўқ ёки узун'); if (!d.date || !okDate(d.date) || d.date > today()) bad(k, 'текширилган сана нотўғри'); if (d.h === undefined || d.h === h) doc = { name, date: d.date, h }; }
    texts[k] = { v, doc, pub: x?.pub === true };
  }
  let app = null;
  if (j.app) { const a = j.app; app = { name: typeof a.name === 'string' && /^\d{1,3}(\.\d{1,3}){1,2}$/.test(a.name) ? a.name : bad('Версия', 'рақами нотўғри'), url: typeof a.url === 'string' && APKURL.test(a.url) ? a.url : bad('Версия', 'ҳаволаси GitHub Releases ёки сайтимиздаги .apk бўлиши керак'), b: text('Версия матни', a.b, 600, true), pub: a.pub === true }; }
  if (err.length) return { err: err.slice(0, 5) };
  const data = { items, videos, off, shops, texts, app };
  return Buffer.byteLength(JSON.stringify(data)) > MAXBYTES ? { err: ['Маълумот жуда кўп, эски ёзувларни ўчиринг'] } : { data };
}
/* ҳаммага фақат чоп этилгани; муддати ўтгани берилмайди. Келажакдагиси берилади: телефон кунини ўзи кутади */
export const today = (now = Date.now()) => new Date(now + 5 * 3600e3).toISOString().slice(0, 10);
export const publicView = (d, day = today()) => ({ items: d.items.filter(x => x.pub && (!x.to || x.to >= day)).map(({ pub, ...x }) => x), videos: d.videos.filter(x => x.pub).map(({ pub, ...x }) => x), off: d.off, shops: (d.shops || []).filter(x => x.pub).map(({ pub, ...x }) => x),
  texts: Object.fromEntries(Object.entries(d.texts).filter(([, x]) => x.pub).map(([k, x]) => [k, { v: x.v, doc: x.doc && { name: x.doc.name, date: x.doc.date } }])), app: d.app?.pub ? { name: d.app.name, url: d.app.url, b: d.app.b } : null });

/* ---- сақлаш: иккита ёпиқ JSON файл (маълумот ва тарих). Синовда алмаштирилади ---- */
export const MAIN = 'content.json', HIST = 'history.json';
const tag = e => (e || '').replace(/^W\//, '');
const blob = {
  async read(FILE) { const { get } = await import('@vercel/blob'); const r = await get(FILE, { access: 'private', useCache: false }); if (!r || !r.stream) return { data: null, etag: '' }; return { data: JSON.parse(await new Response(r.stream).text()), etag: tag(r.blob.etag) }; },
  async write(FILE, d, etag) {
    const { put, BlobPreconditionFailedError } = await import('@vercel/blob');
    try { const r = await put(FILE, JSON.stringify(d), { access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : { allowOverwrite: false }) }); return tag(r.etag); }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!etag && /already exists/i.test(e?.message))) return null; throw e; }
  },
};
export const store = { now: blob };
export const readMain = async () => { const r = await store.now.read(MAIN); return { data: { ...EMPTY, ...r.data }, etag: r.etag }; };

/* Олдинги 20 ҳолат. Аввал тарих ёзилади, кейин асосий файл: хато чиқса, эски ҳолат йўқолмайди */
const KEEP = 20, HBYTES = 3_000_000;
export async function remember(data, note) {
  for (let i = 0; i < 3; i++) {
    const h = await store.now.read(HIST), l = [{ at: new Date().toISOString(), note, data }, ...(h.data?.list || [])].slice(0, KEEP);
    while (l.length > 1 && Buffer.byteLength(JSON.stringify(l)) > HBYTES) l.pop();
    if (await store.now.write(HIST, { list: l }, h.etag) !== null) return;
  }
  throw new Error('history');
}
