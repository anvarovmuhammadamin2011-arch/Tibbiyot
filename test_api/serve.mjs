// Маҳаллий синов: maket + api, сақлаш хотирада, сарлавҳалар vercel.json'дан. Парол фақат синов учун.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { store } from '../api/_lib.js';
process.env.ADMIN_PASSWORD ||= 'sinov-uchun-parol-1';
const mem = {};
store.now = { read: async f => mem[f] || { data: null, etag: '' }, write: async (f, d, e) => { if (e !== (mem[f]?.etag || '')) return null; mem[f] = { data: d, etag: 'e' + Math.random() }; return mem[f].etag; } };
const api = { '/api/login': await import('../api/login.js'), '/api/content': await import('../api/content.js') };
const cfg = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url))), MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8' };
createServer(async (q, s) => {
  const u = new URL(q.url, 'http://' + q.headers.host), h = {};
  for (const r of cfg.headers) if (new RegExp('^' + r.source + '$').test(u.pathname)) r.headers.forEach(x => h[x.key.toLowerCase()] = x.value);
  try {
    const a = api[u.pathname];
    if (a) { const b = []; for await (const c of q) b.push(c); const f = a[q.method]; if (!f) { s.writeHead(405).end(); return; } const r = await f(new Request(u, { method: q.method, headers: q.headers, body: b.length ? Buffer.concat(b) : undefined })); s.writeHead(r.status, { ...h, ...Object.fromEntries(r.headers) }).end(await r.text()); return; }
    const p = cfg.rewrites.find(r => r.source === u.pathname)?.destination || (u.pathname === '/' ? '/index.html' : u.pathname); if (!/^\/[\w-]+\.(html|js)$/.test(p)) throw 0;
    const f = await readFile(new URL('../maket' + p, import.meta.url)); s.writeHead(200, { ...h, 'content-type': MIME[p.split('.').pop()] }).end(f);
  } catch { s.writeHead(404).end(); }
}).listen(8124, '127.0.0.1', () => console.log('http://localhost:8124/admin'));
