/* Синов: ҳар экрандаги ҳар бир тугмани бир марта босиб чиқади. Саҳифада: await crawl('ru') */
window.crawl = async lang => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), BAD = /.{0,30}(NaN|undefined|\bnull\b|Infinity).{0,20}/;
  const bad = new Set(), vals = new Set(Object.values(RU));
  S.lang = lang; MISS.clear(); T.mo = new Proxy({}, { get: () => 1, set: () => true });
  let n = 0;
  const chk = (w, t) => { const m = t.match(BAD); if (m) bad.add(w + ': ' + m[0]); };
  const wide = (w, e) => { if (e.scrollWidth > e.clientWidth + 1) bad.add(w + ' тошди'); };
  for (const id of ALL) {
    const base = JSON.stringify(S), scan = JSON.stringify(T.scan);
    const open = () => { S = JSON.parse(base); T.busy = 0; T.scan = JSON.parse(scan || 'null'); go(id, false); };
    open(); chk(id, $('#body').innerText); wide(id, $('#body'));
    const total = $$('#scr [data-act]').length;
    for (let i = 0; i < total; i++) {
      open();
      const b = $$('#scr [data-act]')[i];
      if (!b || b.dataset.act === 'delOk') continue;
      b.click(); n++;
      const o = $('#ov');
      if (!o) continue;
      chk(id + '>' + b.dataset.act, o.innerText); wide(id + '>' + b.dataset.act, o.firstChild);
      for (const q of $$('[data-act]', o)) if (q.isConnected && q.dataset.act !== 'delOk') { q.click(); n++; }
    }
    open(); await wait(0);
  }
  await wait(150);
  return { lang, n, bad: [...bad], err: [...new Set(__err)], miss: [...MISS].filter(x => !vals.has(x) && !vals.has(x + '.') && /[ўқғҳ]|ни |га |лар|инг/i.test(x)) };
};
