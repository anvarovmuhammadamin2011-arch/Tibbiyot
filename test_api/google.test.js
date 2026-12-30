import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import * as g from '../api/google.js';
import * as ai from '../api/ai.js';

const H = 'https://tibbiyot-eta.vercel.app', ID = '123-sinov.apps.googleusercontent.com', EV = { GOOGLE_CLIENT_ID: ID, GOOGLE_CLIENT_SECRET: 'sinov-maxfiy-kalit-1\n' };
const logs = []; console.error = (...a) => logs.push(a.join(' ')); Object.assign(process.env, EV);
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), ver = () => { const v = randomBytes(32).toString('base64url'); return [v, createHash('sha256').update(v).digest('base64url')]; };
const claims = o => ({ aud: ID, iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 600, sub: '1234567890', name: 'Дилором <b>', email: 'd@x.test', ...o });
let sent = null; const fake = (c, status = 200) => { globalThis.fetch = async (u, o) => { sent = [u, o]; return new Response(JSON.stringify({ id_token: `a.${b64(c)}.c` }), { status }); }; };
const get = q => g.GET(new Request(H + '/api/google?' + q)), post = b => g.POST(new Request(H + '/api/google', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }));
const start = async (ch, app = '&app=1') => new URL((await get(`ch=${ch}${app}`)).headers.get('location'));
const ticket = async (ch, c = claims(), app) => { fake(c); const s = (await start(ch, app)).searchParams.get('state'), r = await get(new URLSearchParams({ code: 'abc', state: s })); const t = r.headers.get('location') || await r.text(); return [r, t.match(/[?=]t?=?([\w-]{60,})/)?.[1], t]; };

test('тўлиқ кириш: илова ва веб', async () => {
  const [v, ch] = ver(), a = await start(ch); assert.equal(a.origin + a.pathname, 'https://accounts.google.com/o/oauth2/v2/auth'); assert.equal(a.searchParams.get('redirect_uri'), H + '/api/google'); assert.equal(a.searchParams.get('scope'), 'openid email profile');
  const [r, t, html] = await ticket(ch); assert.equal(r.status, 200); assert.ok(html.includes('uz.soglom.hayot://google?t=')); assert.ok(!html.includes('d@x.test') && !html.includes('Дилором')); assert.equal(sent[0], 'https://oauth2.googleapis.com/token');
  const j = await (await post({ ticket: t, verifier: v })).json(); assert.equal(j.name, 'Дилором <b>'); assert.equal(j.email, 'd@x.test');
  const u = x => g.user(new Request(H, { headers: { authorization: 'Bearer ' + x } })); assert.match(u(j.token), /^[\w-]{22}$/); assert.ok(!j.token.includes('1234567890')); assert.equal(u(j.token.slice(0, -3) + 'AAA'), null); assert.equal(u(g.token('1', Date.now() - 200 * 86400e3)), null); assert.equal(u('x'), null);
  const [w, , loc] = await ticket(ch, claims(), ''); assert.equal(w.status, 302); assert.ok(loc.startsWith('/#g='));
});
test('бошқа илова чиптани ишлата олмайди', async () => {
  const [, ch] = ver(), [, t] = await ticket(ch); assert.equal((await post({ ticket: t, verifier: ver()[0] })).status, 401); assert.equal((await post({ ticket: t })).status, 401); assert.equal((await post({ ticket: 'x', verifier: ver()[0] })).status, 401); assert.equal((await post(null)).status, 401);
  const [v2, ch2] = ver(), st = (await start(ch2)).searchParams.get('state'); assert.equal((await post({ ticket: st, verifier: v2 })).status, 401);
});
test('муддат, сохта state ва нотўғри Google жавоби', async () => {
  assert.equal(g.unseal('ticket', g.seal('ticket', {}, 1000, Date.now() - 5000)), null); assert.equal((await get('code=a&state=sohta')).status, 400); assert.equal((await get('ch=qisqa')).status, 400);
  const [, ch] = ver(); for (const o of [{ aud: 'boshqa' }, { iss: 'https://yomon.test' }, { exp: 1 }, { sub: '' }]) assert.ok((await ticket(ch, claims(o)))[2].includes('?t=no'));
  const s = (await start(ch)).searchParams.get('state'); assert.ok((await (await get('error=access_denied&state=' + s)).text()).includes('?t=no')); fake({}, 400); assert.ok((await (await get('code=a&state=' + s)).text()).includes('?t=no'));
});
test('созланмаган бўлса ўчиқ, логда шахсий маълумот йўқ', async () => {
  process.env.GOOGLE_CLIENT_SECRET = ''; assert.deepEqual(await (await get('cfg')).json(), { on: false }); assert.equal((await get('ch=' + ver()[1])).status, 503); assert.equal((await post({})).status, 503); Object.assign(process.env, EV); assert.deepEqual(await (await get('cfg')).json(), { on: true });
  assert.ok(!/d@x|Дилором|12345678/.test(logs.join()));
});
test('AI овози: иккинчи модель, товуш ва чекланган матн', async () => {
  process.env.GEMINI_API_KEY = 'k'; const seen = [], A = 'A'.repeat(1000), old = console.error, log = []; console.error = (...a) => log.push(a.join(' '));
  const ask = b => ai.POST(new Request(H + '/api/ai?model=voice', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }));
  globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); seen.push([u.split('/').pop(), b.model]); return b.model.includes('lite') ? new Response('{}', { status: 503 }) : Response.json({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: A }] }] }); };
  const r = await ask({ text: 'Салом' }); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { type: 'audio', data: A }); assert.deepEqual(seen, [['interactions', 'gemini-3.8-flash-lite-tts'], ['interactions', 'gemini-3.8-flash-tts']]);
  for (const b of [{}, { text: ' ' }, { text: 'а'.repeat(701) }, 'x']) assert.equal((await ask(b)).status, 400);
  globalThis.fetch = async () => new Response('{}', { status: 429 }); assert.equal((await ask({ text: 'Маҳфий гап' })).status, 429); assert.ok(!log.join().includes('Маҳфий')); console.error = old;
});
test('AI: ҳар ҳисобга алоҳида чек, кирмаганга ҳам ишлайди', async () => {
  process.env.GEMINI_API_KEY = 'k'; globalThis.fetch = async () => new Response('{}'); const ask = t => ai.POST(new Request(H + '/api/ai?model=gemini-3.5-flash-lite', { method: 'POST', headers: t ? { authorization: 'Bearer ' + t } : {}, body: '{}' })).then(r => r.status);
  const a = g.token('11111'), b = g.token('22222'); for (let i = 0; i < 100; i++) assert.equal(await ask(a), 200); assert.equal(await ask(a), 429); assert.equal(await ask(b), 200); assert.equal(await ask(), 200); assert.equal(await ask('sohta'), 200);
});
