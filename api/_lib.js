// Админ қисми: кириш, текширув ва сақлаш. Фойдаланувчи маълумоти бу ерга умуман келмайди.
import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

export const TYPES = ['news', 'weather', 'advice', 'warn', 'veg'], SECTIONS = ['life', 'food', 'weight', 'care'];
export const EMPTY = { items: [], videos: [], off: [] };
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
  const videos = j.videos.map((x, i) => { const w = `${i + 1}-видео`, min = +x?.min || 0; return { id: one(w, x?.id, /^[\w-]{11}$/), s: SECTIONS.includes(x?.s) ? x.s : bad(w, 'бўлими нотўғри'), l: x?.l === 'ru' ? 'ru' : 'uz', min: min >= 0 && min <= 600 ? Math.round(min) : bad(w, 'давомийлиги нотўғри'), by: typeof x?.by === 'string' ? x.by.trim().slice(0, 60) : '', t: text(w + ' номи', x?.t, 120, true), pub: x?.pub === true }; });
  const off = [...new Set(j.off)]; if (off.some(x => typeof x !== 'string' || !/^[\w-]{11}$/.test(x))) bad('Яширилган видео', 'белгиси нотўғри');
  return err.length ? { err: err.slice(0, 5) } : { data: { items, videos, off } };
}
/* ҳаммага фақат чоп этилгани; муддати ўтгани берилмайди. Келажакдагиси берилади: телефон кунини ўзи кутади */
export const today = (now = Date.now()) => new Date(now + 5 * 3600e3).toISOString().slice(0, 10);
export const publicView = (d, day = today()) => ({ items: d.items.filter(x => x.pub && (!x.to || x.to >= day)).map(({ pub, ...x }) => x), videos: d.videos.filter(x => x.pub).map(({ pub, ...x }) => x), off: d.off });

/* ---- сақлаш: битта ёпиқ JSON файл. Синовда алмаштирилади ---- */
const FILE = 'content.json';
const blob = {
  async read() { const { get } = await import('@vercel/blob'); const r = await get(FILE, { access: 'private', useCache: false }); if (!r || !r.stream) return { data: EMPTY, etag: '' }; return { data: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag }; },
  async write(d, etag) {
    const { put, BlobPreconditionFailedError } = await import('@vercel/blob');
    try { const r = await put(FILE, JSON.stringify(d), { access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60, ...(etag ? { ifMatch: etag } : { allowOverwrite: false }) }); return r.etag; }
    catch (e) { if (e instanceof BlobPreconditionFailedError || (!etag && /already exists/i.test(e?.message))) return null; throw e; }
  },
};
export const store = { now: blob };
