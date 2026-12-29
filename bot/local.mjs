// Сотув ботини шу компьютерда ишлатиш: node bot/local.mjs (ёки bot/yurgiz.cmd). Ойна очиқ турганда ишлайди.
// Токен ва сотувчи ID bot/.env'да, каталог ва ҳисоб bot/malumot/'да: иккаласи ҳам git'га тушмайди.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { store } from '../api/_lib.js';
import * as bot from '../api/bot.js';
import { chat } from './chat.mjs';
import { askToken, findSeller, must, okToken, raw, sleep, stop } from './umumiy.mjs';

const D = process.env.BOT_DIR || import.meta.dirname, ENV = D + '/.env', DATA = D + '/malumot/'; mkdirSync(DATA, { recursive: true });
let env = {}; try { env = Object.fromEntries(readFileSync(ENV, 'utf8').split(/\r?\n/).map(l => l.match(/^(\w+)=(.*)$/)?.slice(1)).filter(Boolean)); } catch { /* биринчи марта */ }
const hash = s => createHash('sha256').update(s).digest('hex'), file = f => { try { return readFileSync(DATA + f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
store.now = { read: async f => { const s = file(f); return s === null ? { data: null, etag: '' } : { data: JSON.parse(s), etag: hash(s) }; },
  write: async (f, d, e) => { const o = file(f); if ((o === null ? '' : hash(o)) !== e) return null; const s = JSON.stringify(d, null, 1); writeFileSync(DATA + f + '.tmp', s); renameSync(DATA + f + '.tmp', DATA + f); return hash(s); } };

let T = env.TELEGRAM_BOT_TOKEN || ''; const known = okToken(T); if (!known) T = await askToken();
let me = await raw(T, 'getMe'); if (known && me && !me.ok) { console.log('Saqlangan token endi ishlamaydi.'); T = await askToken(); } me = await must(T, 'getMe');
await must(T, 'deleteWebhook'); // сайтга уланган бўлса узилади: иккаласи бирга ишламайди
const A = /^\d+$/.test(env.TELEGRAM_ADMIN_ID || '') ? env.TELEGRAM_ADMIN_ID : String(await findSeller(T, me.username));
writeFileSync(ENV, `# Git'ga tushmaydi, hech kimga bermang\nTELEGRAM_BOT_TOKEN=${T}\nTELEGRAM_ADMIN_ID=${A}\n`, { mode: 0o600 });
Object.assign(process.env, { TELEGRAM_BOT_TOKEN: T, TELEGRAM_ADMIN_ID: A }); bot.conf.chat = true;

const tg = async (m, p) => { const r = await raw(T, m, p, 9000); if (!r?.ok) throw Object.assign(new Error(m), { code: r?.error_code || 'tarmoq' }); return r.result; };
const own = chat(tg), C = l => l.map(([command, description]) => ({ command, description }));
await raw(T, 'setMyCommands', { commands: C(bot.CMD.pub) }); await raw(T, 'setMyCommands', { commands: C(bot.CMD.own), scope: { type: 'chat', chat_id: +A } });
await raw(T, 'sendMessage', { chat_id: +A, text: 'Bot kompyuterda ishga tushdi ✅\nSotuvchi bo‘limi: /start' });
console.log(`\n@${me.username} ishlayapti: https://t.me/${me.username}\nBu oynani yopmang. To‘xtatish: Ctrl+C\n`);

const run = async u => { try { if (await own(u)) return; await bot.POST(new Request('http://localhost/api/bot', { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': bot.hookSecret() }, body: JSON.stringify(u) })); } catch (e) { console.error('bot', e?.code || e?.name); } };
let off = 0, down = false, bad = 0;
for (;;) {
  const r = await raw(T, 'getUpdates', { offset: off, timeout: 20, allowed_updates: ['message', 'callback_query'] }, 30000);
  if (!r?.ok) {
    if (r?.error_code === 401) stop('Token almashtirilgan. Qayta ishga tushirib, yangisini qo‘ying.');
    if (r?.error_code === 409 && ++bad > 4) stop('Bot boshqa oynada yoki saytda ham ishlayapti. Bittasini to‘xtating.');
    if (!down) { down = true; console.log('Aloqa uzildi, qayta ulanyapman…'); } await sleep(3000); continue;
  }
  if (down) { down = false; console.log('Aloqa tiklandi.'); } bad = 0;
  const by = new Map(); for (const u of r.result) { off = u.update_id + 1; const k = (u.callback_query || u.message)?.from?.id; by.set(k, [...(by.get(k) || []), u]); }
  await Promise.all([...by.values()].map(async l => { for (const u of l) await run(u); })); // бир одамнинг хабарлари навбат билан
}
