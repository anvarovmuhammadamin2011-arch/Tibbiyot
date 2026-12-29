// Маҳаллий синов: maket + api, сақлаш хотирада, сарлавҳалар vercel.json'дан. Парол фақат синов учун.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { store } from '../api/_lib.js';
process.env.ADMIN_PASSWORD ||= 'sinov-uchun-parol-1';
const mem = {};
store.now = { read: async f => mem[f] || { data: null, etag: '' }, write: async (f, d, e) => { if (e !== (mem[f]?.etag || '')) return null; mem[f] = { data: d, etag: 'e' + Math.random() }; return mem[f].etag; } };
// Сохта Telegram: ҳақиқий ботга ҳеч нарса кетмайди. Мини-илова ҳаволаси ишга тушганда чиқади
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
const TK = process.env.TELEGRAM_BOT_TOKEN = '123456789:sinov-uchun-soxta-token-aaaaaaaaaaaa'; process.env.TELEGRAM_ADMIN_ID = '1'; const real = globalThis.fetch;
globalThis.fetch = async (u, o) => { u = String(u); if (!u.startsWith('https://api.telegram.org/')) return real(u, o); if (u.includes('/file/')) return new Response(readFileSync(new URL('../reklama/osh.jpg', import.meta.url))); const m = u.split('/').pop(); console.log('TG', m, String(o?.body || '').slice(0, 700)); return Response.json({ ok: true, result: { message_id: 1, file_path: 'a.jpg', username: 'sinov_bot' } }); };
mem['bot-shop.json'] = { etag: 'b', data: { items: [{ id: 'a1', n: 'Aqlli braslet', p: 250000, c: ['qora', 'ko‘k'], d: 'Ekransiz, yengil', ph: 'f1', on: true }, { id: 'a2', n: 'Zaryadlagich', p: 40000, c: [], d: '', ph: 'f2', on: true }], wait: [], info: '', apk: null } };
const iq = new URLSearchParams({ auth_date: String(Math.floor(Date.now() / 1000)), user: JSON.stringify({ id: 77, first_name: 'Dilorom' }) }); iq.set('hash', createHmac('sha256', createHmac('sha256', 'WebAppData').update(TK).digest()).update([...iq].map(([k, v]) => `${k}=${v}`).sort().join('\n')).digest('hex'));
console.log(`http://localhost:8124/buyurtma?s=ig#tgWebAppData=${encodeURIComponent(iq)}&tgWebAppVersion=8.0&tgWebAppPlatform=android`);
const api = { '/api/login': await import('../api/login.js'), '/api/content': await import('../api/content.js'), '/api/google': await import('../api/google.js'), '/api/bot': await import('../api/bot.js') };
// Сохта Google: саҳифада localStorage.soglom_google_v = 'v' × 43 қўйиб, шу ҳаволани очинг
const { createHash } = await import('node:crypto'), GV = 'v'.repeat(43); process.env.GOOGLE_CLIENT_ID = '1-sinov.apps.googleusercontent.com'; process.env.GOOGLE_CLIENT_SECRET = 'sinov-uchun-soxta-kalit';
console.log('GOOGLE http://localhost:8124/#g=' + (await import('../api/google.js')).seal('ticket', { ch: createHash('sha256').update(GV).digest('base64url'), sub: '1234567', name: 'Dilorom Sinova', email: 'sinov@example.test' }, 86400e3));
const cfg = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url))), MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp' };
createServer(async (q, s) => {
  const u = new URL(q.url, 'http://' + q.headers.host), h = {};
  for (const r of cfg.headers) if (new RegExp('^' + r.source + '$').test(u.pathname)) r.headers.forEach(x => h[x.key.toLowerCase()] = x.value);
  try {
    const a = api[u.pathname];
    if (a) { const b = []; for await (const c of q) b.push(c); const f = a[q.method]; if (!f) { s.writeHead(405).end(); return; } const r = await f(new Request(u, { method: q.method, headers: q.headers, body: b.length ? Buffer.concat(b) : undefined })); s.writeHead(r.status, { ...h, ...Object.fromEntries(r.headers) }).end(Buffer.from(await r.arrayBuffer())); return; }
    const p = cfg.rewrites.find(r => r.source === u.pathname)?.destination || (u.pathname === '/' ? '/index.html' : u.pathname); if (!/^\/(img\/)?[\w-]+\.(html|js|webp)$/.test(p)) throw 0;
    const f = await readFile(new URL('../maket' + p, import.meta.url)); s.writeHead(200, { ...h, 'content-type': MIME[p.split('.').pop()] }).end(f);
  } catch { s.writeHead(404).end(); }
}).listen(8124, '127.0.0.1', () => console.log('http://localhost:8124/admin'));
