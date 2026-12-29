// Google орқали кириш. Сервер ҳеч нарса сақламайди: исм ва почта фақат телефонга қайтарилади, логга ёзилмайди.
// 1) GET ?ch=…&app=1 → Google  2) GET ?code&state → иловага шифрланган чипта  3) POST {ticket, verifier} → калит
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { json, body } from './_lib.js';

const PROD = 'https://tibbiyot-eta.vercel.app', APP = 'uz.soglom.hayot://google', LIFE = 180 * 86400e3;
const id = () => (process.env.GOOGLE_CLIENT_ID || '').trim(), secret = () => (process.env.GOOGLE_CLIENT_SECRET || '').trim(); // нусхада ортиқча бўшлиқ қолса ҳам ишлайди
export const ready = () => /^[\w-]+\.apps\.googleusercontent\.com$/.test(id()) && secret().length >= 16;
const key = use => Buffer.from(hkdfSync('sha256', secret(), 'soglom-google', use, 32));
const sha = s => createHash('sha256').update(s).digest('base64url');

/* шифрланган ва муддатли: ҳаволада исм ёки почта кўринмайди */
export const seal = (use, o, ms, now = Date.now()) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(use), iv), d = Buffer.concat([c.update(JSON.stringify({ ...o, exp: now + ms }), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
export const unseal = (use, s, now = Date.now()) => { try { const b = Buffer.from(String(s), 'base64url'), d = createDecipheriv('aes-256-gcm', key(use), b.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(b.subarray(12, 28)); const o = JSON.parse(d.update(b.subarray(28), undefined, 'utf8') + d.final('utf8')); return o.exp > now ? o : null; } catch { return null; } };

/* калит: ҳисоб белгиси (қайтариб бўлмайдиган), муддат ва имзо */
const sig = s => createHmac('sha256', key('token')).update(s).digest('base64url');
export const token = (sub, now = Date.now()) => { const s = sig('u' + sub).slice(0, 22) + '.' + Math.floor((now + LIFE) / 1000); return s + '.' + sig(s); };
export function user(req, now = Date.now()) {
  const m = (req.headers.get('authorization') || '').match(/^Bearer (([\w-]{22})\.(\d{1,12}))\.([\w-]{43})$/);
  return ready() && m && +m[3] * 1000 > now && timingSafeEqual(Buffer.from(m[4]), Buffer.from(sig(m[1]))) ? m[2] : null;
}

const redirect = to => new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store' } });
const base = u => ['localhost', '127.0.0.1'].includes(u.hostname) ? u.origin : PROD;
/* браузер иловага ўзи қайтмаса, тугма қолади */
const page = to => { const n = randomBytes(16).toString('base64'); return new Response(`<!DOCTYPE html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Соғлом ҳаёт 30+</title><style nonce="${n}">body{font:18px system-ui;text-align:center;padding:72px 20px;background:#F5F7F2;color:#123A2B}a{display:inline-block;margin-top:20px;background:#176B4B;color:#fff;padding:16px 28px;border-radius:14px;text-decoration:none;font-weight:700}</style><p>Иловага қайтяпмиз</p><a id="a" href="${to}">Иловага қайтиш</a><script nonce="${n}">location.href=document.getElementById('a').href</script></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': `default-src 'none'; style-src 'nonce-${n}'; script-src 'nonce-${n}'; frame-ancestors 'none'; base-uri 'none'` } }); };
const back = (app, t) => app ? page(`${APP}?t=${t}`) : redirect(`/#g=${t}`);

export async function GET(req) {
  const u = new URL(req.url), q = u.searchParams;
  if (q.has('cfg')) return json(200, { on: ready() });
  if (!ready()) return json(503, { err: 'Google орқали кириш ҳозирча созланмаган' });
  const cb = base(u) + '/api/google';
  if (q.has('ch')) {
    if (!/^[\w-]{43}$/.test(q.get('ch'))) return json(400, { err: 'Нотўғри сўров' });
    const p = new URLSearchParams({ client_id: id(), redirect_uri: cb, response_type: 'code', scope: 'openid email profile', prompt: 'select_account', state: seal('state', { ch: q.get('ch'), app: q.get('app') === '1' }, 10 * 60e3) });
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?' + p);
  }
  const st = unseal('state', q.get('state')); if (!st) return json(400, { err: 'Кириш муддати ўтди. Иловадан қайта бошланг' });
  if (!q.get('code')) return back(st.app, 'no');
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code: q.get('code'), client_id: id(), client_secret: secret(), redirect_uri: cb, grant_type: 'authorization_code' }), signal: AbortSignal.timeout(15000) });
    if (!r.ok) { console.error('google', r.status); return back(st.app, 'no'); }
    // id_token тўғридан-тўғри Google'дан TLS орқали келди, шунинг учун имзо эмас, майдонлар текширилади
    const c = JSON.parse(Buffer.from((await r.json()).id_token.split('.')[1], 'base64url').toString('utf8'));
    if (c.aud !== id() || !['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) || !(c.exp * 1000 > Date.now()) || !/^\d{5,40}$/.test(c.sub)) throw new Error('claims');
    return back(st.app, seal('ticket', { ch: st.ch, sub: c.sub, name: String(c.name || '').slice(0, 80), email: String(c.email || '').slice(0, 120) }, 5 * 60e3));
  } catch (e) { console.error('google', e?.name || 'Error'); return back(st.app, 'no'); }
}

export async function POST(req) {
  if (!ready()) return json(503, { err: 'Google орқали кириш ҳозирча созланмаган' });
  const b = await body(req, 4000), t = unseal('ticket', b?.ticket);
  if (!t || typeof b.verifier !== 'string' || !/^[\w-]{43}$/.test(b.verifier) || sha(b.verifier) !== t.ch) return json(401, { err: 'Кириш тасдиқланмади' });
  return json(200, { token: token(t.sub), name: t.name, email: t.email });
}
