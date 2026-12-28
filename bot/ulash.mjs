// Ботни улашга тайёрлаш: node bot/ulash.mjs
// Токен экранда кўринмайди, файлга ёзилмайди ва фақат api.telegram.org'га кетади. Натижа: Vercel'га қўйиладиган ID.
import { randomBytes } from 'node:crypto';
const ask = q => new Promise(ok => { const i = process.stdin; let s = ''; process.stdout.write(q); i.setEncoding('utf8'); i.setRawMode?.(true); i.resume(); const f = d => { for (const c of d) { if (c === '\u0003') process.exit(1); if (c === '\r' || c === '\n') { i.off('data', f); i.setRawMode?.(false); i.pause(); process.stdout.write('\n'); return ok(s.trim()); } if (c === '\b' || c === '\u007f') s = s.slice(0, -1); else if (c >= ' ') s += c; } }; i.on('data', f); });
const T = (await ask('BotFather bergan tokenni qo‘ying (ko‘rinmaydi) va Enter bosing: ')).replace(/\u001b?\[20[01]~/g, '');
if (!/^\d{6,14}:[\w-]{30,80}$/.test(T)) { console.log('Bu token emas. BotFather xabaridagi 123456:ABC… ko‘rinishidagi qatorni to‘liq nusxalang.'); process.exit(1); }
const tg = async (m, p = {}) => { const r = await fetch(`https://api.telegram.org/bot${T}/${m}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p), signal: AbortSignal.timeout(40000) }).then(x => x.json(), () => null); if (!r) { console.log('Telegram’ga ulanib bo‘lmadi. Internetni tekshiring.'); process.exit(1); } if (!r.ok) { console.log(r.error_code === 401 || r.error_code === 404 ? 'Token noto‘g‘ri.' : `Telegram xatosi: ${r.error_code}`); process.exit(1); } return r.result; };
const me = await tg('getMe'); if ((await tg('getWebhookInfo')).url) { console.log(`@${me.username} allaqachon ulangan. ID kerak bo‘lsa, botga /id deb yozing.`); process.exit(0); }
const code = randomBytes(9).toString('hex'); console.log(`\nToken to‘g‘ri, bot: @${me.username}\n\nShu havolani oching va START bosing (5 daqiqa kutaman):\nhttps://t.me/${me.username}?start=${code}\n`);
/* фақат шу ҳавола билан кирган одам сотувчи бўлади */
let off = 0, who = 0; for (const end = Date.now() + 300e3; !who && Date.now() < end;) for (const u of await tg('getUpdates', { offset: off, timeout: 25, allowed_updates: ['message'] })) { off = u.update_id + 1; if (u.message?.chat?.type === 'private' && u.message.text === '/start ' + code) who = u.message.from.id; }
if (!who) { console.log('START bosilmadi. Qayta ishga tushiring.'); process.exit(1); }
await tg('getUpdates', { offset: off, timeout: 0 }); await tg('sendMessage', { chat_id: who, text: 'Siz sotuvchi sifatida tanildingiz. Endi sozlamalarni Vercel’ga qo‘ying.' });
console.log(`Tayyor. Vercel’da ikkita sozlama qo‘shing:\n\n  TELEGRAM_BOT_TOKEN  =  BotFather bergan token\n  TELEGRAM_ADMIN_ID   =  ${who}\n`);
