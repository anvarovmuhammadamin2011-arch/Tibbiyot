// ulash.mjs ва local.mjs учун умумий: токенни яширин сўраш, Telegram'га сўров, сотувчини аниқлаш
import { randomBytes } from 'node:crypto';
export const okToken = t => /^\d{6,14}:[\w-]{30,80}$/.test(t);
const ask = q => new Promise(ok => { const i = process.stdin; let s = ''; process.stdout.write(q); i.setEncoding('utf8'); i.setRawMode?.(true); i.resume(); const f = d => { for (const c of d) { if (c === '\u0003') process.exit(1); if (c === '\r' || c === '\n') { i.off('data', f); i.setRawMode?.(false); i.pause(); process.stdout.write('\n'); return ok(s.trim()); } if (c === '\b' || c === '\u007f') s = s.slice(0, -1); else if (c >= ' ') s += c; } }; i.on('data', f); });
export const stop = t => { console.log(t); process.exit(1); };
export async function askToken() { const t = (await ask('BotFather bergan tokenni qo‘ying (ko‘rinmaydi) va Enter bosing: ')).replace(/\u001b?\[20[01]~/g, ''); if (!okToken(t)) stop('Bu token emas. BotFather xabaridagi 123456:ABC… ko‘rinishidagi qatorni to‘liq nusxalang.'); return t; }
/* алоқа узилса null, Telegram рад этса {error_code} */
export const raw = async (T, m, p = {}, ms = 20000) => fetch(`https://api.telegram.org/bot${T}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p), signal: AbortSignal.timeout(ms) }).then(x => x.json()).catch(() => null);
export const must = async (T, m, p) => { let r; for (let i = 0; i < 3 && !r; i++) { if (i) await sleep(2000); r = await raw(T, m, p); } if (!r) stop('Telegram’ga ulanib bo‘lmadi. Internetni tekshiring.'); if (!r.ok) stop([401, 404].includes(r.error_code) ? 'Token noto‘g‘ri yoki almashtirilgan.' : `Telegram xatosi: ${r.error_code}`); return r.result; };
export const sleep = ms => new Promise(ok => setTimeout(ok, ms));
/* фақат шу тасодифий ҳавола билан кирган одам сотувчи бўлади. Узилса, кутиш давом этади */
export async function findSeller(T, name) {
  const code = randomBytes(9).toString('hex'); console.log(`\nToken to‘g‘ri, bot: @${name}\n\nShu havolani oching va START bosing (5 daqiqa kutaman):\nhttps://t.me/${name}?start=${code}\n`);
  let off = 0;
  for (const end = Date.now() + 300e3; Date.now() < end;) {
    const r = await raw(T, 'getUpdates', { offset: off, timeout: 8, allowed_updates: ['message', 'callback_query'] }); if (!r?.ok) { if (r?.error_code === 401) stop('Token almashtirilgan.'); await sleep(2000); continue; }
    for (const u of r.result) { off = u.update_id + 1; if (u.message?.chat?.type === 'private' && u.message.text === '/start ' + code) { await raw(T, 'getUpdates', { offset: off, timeout: 0 }); return u.message.from.id; } }
  }
  stop('START bosilmadi. Qayta ishga tushiring.');
}
