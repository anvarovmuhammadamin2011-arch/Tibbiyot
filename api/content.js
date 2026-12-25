import { json, authed, sameSite, body, validate, publicView, store } from './_lib.js';

const fail = e => { console.error('content', e?.name || 'Error'); return json(503, { err: 'Сақлаш жойи ишламаяпти. Vercel’да Blob уланганини текширинг' }); };

export async function GET(req) {
  const q = new URL(req.url).search;
  if (q && q !== '?all=1') return json(400, { err: 'Нотўғри сўров' }); // кэшни четлаб ўтиб бўлмасин
  try {
    if (q) { if (!authed(req)) return json(401, { err: 'Аввал киринг' }); return json(200, await store.now.read()); }
    return json(200, publicView((await store.now.read()).data), { 'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600' });
  } catch (e) { return fail(e); }
}
export async function PUT(req) {
  if (!sameSite(req)) return json(403, { err: 'Рухсат йўқ' });
  if (!authed(req)) return json(401, { err: 'Аввал киринг' });
  const b = await body(req, 900_000); if (!b) return json(400, { err: 'Маълумот ўқилмади' });
  const v = validate(b.data); if (v.err) return json(400, { err: v.err.join('. ') });
  if (typeof b.etag !== 'string') return json(400, { err: 'Маълумот ўқилмади' });
  try { const etag = await store.now.write(v.data, b.etag); return etag === null ? json(409, { err: 'Бошқа ойнада ўзгартирилган. Саҳифани янгиланг' }) : json(200, { ok: true, etag }); } catch (e) { return fail(e); }
}
