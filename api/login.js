import { json, ready, checkPass, cookie, noCookie, authed, sameSite, body } from './_lib.js';

/* Уринишлар ҳисоби ҳар сервер нусхасида алоҳида, шунинг учун асосий ҳимоя узун парол (камида 12 белги) */
const tries = new Map(), MAX = 5, WAIT = 15 * 60e3;
export const _reset = () => tries.clear();
export const _delay = { ms: 700 };

export const GET = req => json(200, { ok: authed(req), ready: ready() });
export const DELETE = req => sameSite(req) ? json(200, { ok: true }, { 'set-cookie': noCookie() }) : json(403, { err: 'Рухсат йўқ' });
export async function POST(req) {
  if (!sameSite(req)) return json(403, { err: 'Рухсат йўқ' });
  if (!ready()) return json(503, { err: 'Vercel созламасида ADMIN_PASSWORD йўқ ёки 12 белгидан қисқа' });
  const ip = req.headers.get('x-real-ip') || '-', now = Date.now(); let t = tries.get(ip);
  if (t && now - t.at > WAIT) t = undefined;
  if (t?.n >= MAX) return json(429, { err: 'Кўп уринилди. 15 дақиқадан кейин қайта киринг' }, { 'retry-after': '900' });
  if (tries.size > 1000) tries.clear();
  tries.set(ip, { n: (t?.n || 0) + 1, at: now }); // жавобни кутмай саналади: параллел уринишлар ҳам ҳисобга киради
  const b = await body(req, 1000);
  if (!checkPass(b?.password)) { await new Promise(r => setTimeout(r, _delay.ms)); return json(401, { err: 'Парол нотўғри' }); }
  tries.delete(ip);
  return json(200, { ok: true }, { 'set-cookie': cookie() });
}
