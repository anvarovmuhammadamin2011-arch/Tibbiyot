// AI прокси: калит фақат серверда (GEMINI_API_KEY). Фойдаланувчи ўз калитини қўймаса,
// телефон расм/матнни шу ерга юборади, биз Google Gemini'га узатамиз. Расм сақланмайди, логга ёзилмайди.
import { json } from './_lib.js';
import { user } from './google.js';

const MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'];
const MAXREQ = 4_000_000;   // расм билан сўров
const MAXRES = 1_000_000;   // телефон 1 МБ дан катта жавобни олмайди
const GLOBAL_DAY = 1500;    // бир сервер нусхасида кунлик тахминий чек (асосий чек — Gemini калити квотаси)
const key = () => process.env.GEMINI_API_KEY || '';

const USER_DAY = 100;       // Google орқали кирган ҳар бир одамга кунлик чек
let day = '', used = 0; const users = new Map();
const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

export async function POST(req) {
  if (!key()) return json(503, { err: 'AI ҳозирча созланмаган. Кейинроқ уриниб кўринг ёки таомни қўлда киритинг' });
  const model = new URL(req.url).searchParams.get('model') || '';
  if (!MODELS.includes(model)) return json(400, { err: 'Нотўғри сўров' });
  if ((+req.headers.get('content-length') || 0) > MAXREQ) return json(413, { err: 'Сўров жуда катта' });

  const d = today();
  if (d !== day) { day = d; used = 0; users.clear(); }
  if (used >= GLOBAL_DAY) return json(429, { err: 'Бугунги чегара тугади. Кейинроқ уриниб кўринг ёки таомни қўлда киритинг' });
  const me = user(req), n = users.get(me) || 0;
  if (me && n >= USER_DAY) return json(429, { err: 'Бугунги шахсий чегарангиз тугади' });
  if (me) users.set(me, n + 1);
  used++;

  let text;
  try { text = await req.text(); } catch { return json(400, { err: 'Сўров ўқилмади' }); }
  if (text.length > MAXREQ) return json(413, { err: 'Сўров жуда катта' });

  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key() },
      body: text,
    });
    const out = (await r.text()).slice(0, MAXRES); // Gemini жавоби ўзгаришсиз узатилади
    return new Response(out, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('ai', e?.name || 'Error'); // тана (расм/матн) логга ёзилмайди
    return json(502, { err: 'AI хизматига уланиб бўлмади' });
  }
}
