// bot/local.mjs тўлиқ юргизилади: сохта Telegram алоҳида жараёнга уланади
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const TK = '123456789:sinov-uchun-soxta-token-aaaaaaaaaaaa', A = 1000, U = 555, sleep = ms => new Promise(r => setTimeout(r, ms));
test('компьютерда: улаш, чатда буюртма, қайта ишга тушириш', { timeout: 40000 }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bot-')), out = [], q = []; let n = 1, code = '', text = '', failN = 2;
  const srv = createServer(async (r, s) => { const b = []; for await (const c of r) b.push(c); const m = r.url.split('/').pop(), p = JSON.parse(Buffer.concat(b) || '{}'); let R = { message_id: out.length + 1 };
    if (m === 'getUpdates') { if (failN-- > 0) return s.destroy(); for (let i = 0; i < 10 && !q.length; i++) await sleep(20); while (q.length && q[0].update_id < p.offset) q.shift(); R = [...q]; } else { if (m === 'getMe') R = { username: 'sinov_bot' }; else out.push([m, p]); } s.end(JSON.stringify({ ok: true, result: R })); }).listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
  const mock = path.join(dir, 'mock.mjs'); writeFileSync(mock, `const f=globalThis.fetch;globalThis.fetch=(u,o)=>f(String(u).replace('https://api.telegram.org','http://127.0.0.1:${srv.address().port}'),o);`);
  const run = () => { const c = spawn(process.execPath, ['--import', 'file:///' + mock.replaceAll('\\', '/'), 'bot/local.mjs'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, BOT_DIR: dir, TELEGRAM_BOT_TOKEN: '', TELEGRAM_ADMIN_ID: '' } }); for (const s of [c.stdout, c.stderr]) s.on('data', d => { text += d; code = /start=(\w+)/.exec(text)?.[1] || code; }); return c; };
  const till = async (f, what) => { for (let i = 0; i < 400; i++) { const r = f(); if (r) return r; await sleep(25); } assert.fail(`${what}\n${text}\n${JSON.stringify(out.slice(-4))}`); };
  const send = async (id, o, want) => { const i = out.length; q.push({ update_id: n++, ...(o.data ? { callback_query: { id: 'q', from: { id, first_name: 'Vali' }, data: o.data, message: { message_id: 1, chat: { id, type: 'private' }, ...o.message } } } : { message: { message_id: n, from: { id, first_name: 'Vali' }, chat: { id, type: 'private' }, ...(typeof o === 'string' ? { text: o } : o) } }) }); return want && till(() => out.slice(i).find(x => JSON.stringify(x[1]).includes(want)), want); };
  let c = run();
  try {
    c.stdin.write(TK + '\n'); await till(() => code, 'ҳавола'); q.push({ update_id: n++, message: { text: '/start', chat: { id: 666, type: 'private' }, from: { id: 666 } } }); await send(A, '/start ' + code); await till(() => text.includes('ishlayapti'), 'ишга тушиш');
    assert.match(readFileSync(path.join(dir, '.env'), 'utf8'), /TELEGRAM_ADMIN_ID=1000\n/); assert.ok(!text.includes(TK)); assert.ok(out.some(x => x[0] === 'deleteWebhook'));
    await send(A, { photo: [{ file_id: 'f' }], caption: 'Aqlli braslet\n250000\nranglar: qora, ko‘k' }, '#m'); const id = JSON.parse(readFileSync(path.join(dir, 'malumot/bot-shop.json'))).items[0].id; await send(A, { data: 'p:on:' + id }, 'Sotuvga chiqdi');
    const menu = await send(U, '/start ig', 'Buyurtma berish'); assert.ok(!JSON.stringify(menu).includes('web_app')); assert.equal(menu[1].reply_markup.inline_keyboard[0][0].callback_data, 'b::ig');
    await send(U, { data: 'b::ig' }, 'Rangini tanlang'); await send(U, { data: 'bq:2' }, 'eskirgan'); await send(U, { data: 'bc:1' }, 'Nechta'); await send(U, { data: 'bq:2' }, 'Ismingizni'); await send(U, 'V', 'matn qilib'); await send(U, { data: 'bn' }, 'request_contact'); await send(U, '123', 'to‘liq emas');
    await send(U, { contact: { phone_number: '998901234567' } }, 'manzilni yozing'); const s = await send(U, 'Andijon, Baliqchi', 'Tekshiring'); assert.ok(s[1].text.includes('ko‘k × 2') && s[1].text.includes('500 000 so‘m') && s[1].text.includes('+998901234567'));
    send(U, { data: 'by' }); const o = await send(U, { data: 'by' }, 'Buyurtma №'); assert.ok(o); await till(() => out.some(x => x[1].chat_id === U && x[1].text?.includes('qabul qilindi')), 'тасдиқ'); await sleep(300);
    const adm = out.filter(x => x[1].chat_id === A && x[1].text?.includes('Buyurtma №')); assert.equal(adm.length, 1); assert.ok(adm[0][1].text.includes('Qayerdan: ig'));
    assert.ok(!/Vali|90123|Andijon/.test(readFileSync(path.join(dir, 'malumot/bot-orders.json'), 'utf8'))); await send(U, 'Qachon keladi?', `❓ #u${U}`); // буюртмадан кейин оддий хабар савол бўлиб кетади
    await send(U, { data: 'b::' }, 'Rangini'); await send(U, '/start', 'Assalomu'); await send(U, 'savol', '❓'); // буйруқ буюртмани тўхтатади
    c.kill(); await new Promise(r => c.once('exit', r)); text = ''; code = ''; c = run(); await till(() => text.includes('ishlayapti'), 'қайта ишга тушиш'); assert.equal(code, ''); await send(A, '/hisobot', '1 ta buyurtma'); assert.ok(!/Vali|90123|Andijon/.test(text));
  } finally { c.kill(); srv.closeAllConnections(); srv.close(); await sleep(200); if (existsSync(dir)) rmSync(dir, { recursive: true, force: true }); }
});
