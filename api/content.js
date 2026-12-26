import { json, authed, sameSite, body, validate, publicView, store, readMain, remember, MAIN, HIST } from './_lib.js';

const fail = e => { console.error('content', e?.name || 'Error'); return json(503, { err: 'Сақлаш жойи ишламаяпти. Vercel’да Blob уланганини текширинг' }); };
const CONFLICT = () => json(409, { err: 'Бошқа ойнада ўзгартирилган. Саҳифани янгиланг' });

export async function GET(req) {
  const q = new URL(req.url).search;
  if (!['', '?all=1', '?history=1'].includes(q)) return json(400, { err: 'Нотўғри сўров' }); // кэшни четлаб ўтиб бўлмасин
  try {
    if (q && !authed(req)) return json(401, { err: 'Аввал киринг' });
    if (q === '?history=1') return json(200, { list: (await store.now.read(HIST)).data?.list || [] });
    if (q) return json(200, await readMain());
    return json(200, publicView((await readMain()).data), { 'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600' });
  } catch (e) { return fail(e); }
}
export async function PUT(req) {
  if (!sameSite(req)) return json(403, { err: 'Рухсат йўқ' });
  if (!authed(req)) return json(401, { err: 'Аввал киринг' });
  const b = await body(req, 900_000); if (!b) return json(400, { err: 'Маълумот ўқилмади' });
  const v = validate(b.data); if (v.err) return json(400, { err: v.err.join('. ') });
  if (typeof b.etag !== 'string') return json(400, { err: 'Маълумот ўқилмади' });
  try {
    const cur = await readMain(); if (cur.etag !== b.etag) return CONFLICT();
    await remember(cur.data, typeof b.note === 'string' ? b.note.slice(0, 160) : '');
    const etag = await store.now.write(MAIN, v.data, cur.etag); return etag === null ? CONFLICT() : json(200, { ok: true, etag, data: v.data });
  } catch (e) { return fail(e); }
}
