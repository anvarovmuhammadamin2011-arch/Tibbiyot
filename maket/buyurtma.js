// Telegram мини-илова: буюртма формаси. Киритилган маълумот телефонда сақланмайди, фақат /api/bot?order'га кетади.
(() => {
  const W = window.Telegram?.WebApp, $ = i => document.getElementById(i), P = new URLSearchParams(location.search), som = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ') + ' so‘m';
  const K = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); // битта форма = битта буюртма, қайта босилса ҳам
  let L = [], x = null, q = 1, busy = false;
  const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
  const note = (h, p, b, f) => { $('form').hidden = true; $('msg').hidden = false; $('msg').replaceChildren(...(h ? [el('h1', { textContent: h })] : []), el('p', { textContent: p }), ...(b ? [el('button', { className: 'go', textContent: b, onclick: f })] : [])); };
  const theme = () => document.documentElement.classList.toggle('dark', W?.colorScheme === 'dark');
  const err = (f, t) => { const e = $('e-' + f) || $('e-'); e.textContent = t; const i = f && $(f); if (i) { i.classList.add('bad'); i.setAttribute('aria-invalid', 'true'); i.focus(); } (i || e).scrollIntoView({ block: 'center' }); };
  const clear = () => { document.querySelectorAll('.er').forEach(e => { e.textContent = ''; }); document.querySelectorAll('.bad').forEach(e => { e.classList.remove('bad'); e.removeAttribute('aria-invalid'); }); };
  const sum = () => { $('q').textContent = q; $('less').disabled = q < 2; $('more').disabled = q > 9; $('go').textContent = busy ? 'Yuborilmoqda…' : `Buyurtma berish · ${som(x.p * q)}`; $('go').disabled = busy; };
  const radio = (name, value, on, ...k) => el('label', name === 'm' ? { className: 'it' } : {}, el('input', { type: 'radio', name, value, checked: on }), ...k);
  const pick = i => { x = i; $('colors').hidden = !x.c.length; $('colors').querySelector('.ch').replaceChildren(...x.c.map(c => radio('c', c, x.c.length === 1, c))); sum(); };
  async function load() {
    note('', 'Yuklanmoqda…');
    try { const r = await fetch('/api/bot'); if (!r.ok) throw 0; L = (await r.json()).items; } catch { return note('Ochilmadi', 'Internetni tekshirib, qayta urining.', 'Qayta urinish', load); }
    if (!L.length) return note('Hozir sotuvda mahsulot yo‘q', 'Botda «Sotuv boshlansa, xabar bering» tugmasini bosing.', 'Yopish', () => W.close());
    const s = L.find(i => i.id === P.get('m')) || L[0];
    $('items').replaceChildren(...L.map(i => { const b = radio('m', i.id, i === s, el('img', { src: `/api/bot?photo=${encodeURIComponent(i.id)}&v=${i.v}`, alt: '', loading: 'lazy' }), el('span', {}, el('b', { textContent: i.n }), el('span', { className: 'pr', textContent: som(i.p) }), el('small', { textContent: i.d }))); b.firstChild.onchange = () => pick(i); return b; }));
    pick(s); $('msg').hidden = true; $('form').hidden = false;
  }
  $('less').onclick = () => { q = Math.max(1, q - 1); sum(); }; $('more').onclick = () => { q = Math.min(10, q + 1); sum(); };
  $('mine').onclick = () => W.requestContact((ok, e) => { const n = e?.responseUnsafe?.contact?.phone_number; if (n) $('tel').value = '+' + String(n).replace(/\D/g, ''); else if (ok) err('tel', 'Raqam olinmadi, qo‘lda yozing.'); });
  $('form').onsubmit = async ev => {
    ev.preventDefault(); if (busy) return; clear();
    const c = document.querySelector('input[name=c]:checked')?.value || '', v = i => $(i).value.trim();
    if (x.c.length && !c) return err('c', 'Rangni tanlang.');
    if (v('name').length < 2) return err('name', 'Ismingizni yozing.');
    if (v('tel').replace(/\D/g, '').length < 9) return err('tel', 'Telefon raqami to‘liq emas. Masalan: 90 123 45 67');
    if (v('city').length < 3) return err('city', 'Shahar va manzilni yozing.');
    busy = true; sum(); let r, j = {};
    try { r = await fetch('/api/bot?order', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ init: W.initData, m: x.id, p: x.p, c, q, name: v('name'), tel: v('tel'), city: v('city'), note: v('note'), s: P.get('s') || '', k: K }) }); j = await r.json(); } catch { /* пастда */ }
    busy = false; sum();
    if (j.ok) { W.HapticFeedback?.notificationOccurred?.('success'); W.disableClosingConfirmation?.(); return note('Buyurtma qabul qilindi', `Raqami: №${j.id}. Sotuvchi sizga qo‘ng‘iroq qiladi.`, 'Yopish', () => W.close()); }
    err(j.f || '', j.err || 'Yuborilmadi. Internetni tekshirib, yana bosing.');
  };
  $('form').addEventListener('input', () => W.enableClosingConfirmation?.(), { once: true });
  if (!W?.initData) return note('Telegram orqali oching', 'Buyurtma berish uchun botdagi «Buyurtma berish» tugmasini bosing.');
  theme(); W.onEvent('themeChanged', theme); W.ready(); W.expand();
  $('name').value = [W.initDataUnsafe.user?.first_name, W.initDataUnsafe.user?.last_name].filter(Boolean).join(' ').slice(0, 60); $('mine').hidden = !W.isVersionAtLeast('6.9');
  load();
})();
