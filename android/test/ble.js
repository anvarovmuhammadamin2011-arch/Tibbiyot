/* Соат уланиши синови, сохта Bluetooth билан. Саҳифада: await bleTest() */
window.bleTest = async () => {
  // сохта вақт: фондаги ойнада браузер таймерларни секинлатади, натижа ўзгариб турарди
  const real = [setTimeout, clearTimeout]; let T0 = 0, id = 0, q = [];
  window.setTimeout = (f, ms = 0) => { q.push({ id: ++id, t: T0 + ms, f }); return id; }; window.clearTimeout = i => { q = q.filter(x => x.id !== i); };
  const w = async ms => { const end = T0 + ms; for (;;) { const x = q.filter(x => x.t <= end).sort((a, b) => a.t - b.t || a.id - b.id)[0]; if (!x) break; q = q.filter(y => y !== x); T0 = x.t; x.f(); await null; } T0 = end; };
  const out = [], eq = (n, a, b) => { a = JSON.stringify(a); b = JSON.stringify(b); out.push((a === b ? 'ok   ' : 'XATO ') + n + (a === b ? '' : `: ${a} / kutilgan ${b}`)); };
  const bt = { ...BT }, keep = S, hr = v => onBle(BL.n, 'hr', String(v), '', false), n = k => __log.filter(x => x[0] === k).length, txt = () => $('#body').innerText;
  Object.assign(BT, { scan: 80, open: 60, hunt: 60, wait: 80, stale: 60, save: 90, retry: 60 });
  S = { ...blank(), onboard: true, lang: 'cy' }; __open = 'wait'; __ble = 'ok'; __noWatch = 0; go('home');
  __log.length = 0; blAuto(); await w(5); eq('соат танланмаган: Bluetooth ишлатилмайди', n('bleReady'), 0);
  go('ble'); A.blFind(); await w(10); eq('қидирув', [BL.step, BL.devs.size, __log.find(x => x[0] === 'bleReady')[2]], ['scan', 2, true]); eq('номдаги HTML матн', !$('#body .row b b') && txt().includes('<b>Mi</b>'), true);
  A.blDev('AA:BB:CC:DD:EE:01'); await w(10); eq('сигнал кутилади', BL.step, 'wait'); hr(0); hr(300); hr('x'); eq('бузуқ қиймат ўтмайди', BL.step, 'wait'); hr(74); eq('мос соат', [BL.step, txt().includes('74'), S.metrics.length], ['yes', true, 0]);
  { const s0 = BL.step; onBle(BL.n, 'wait', 'fit', '', false); eq('FitPro: ўлчашни илова бошлайди', [BL.fit, txt().includes('Ўлчашни илова ўзи бошлайди')], [true, true]); onBle(BL.n, 'profile', 'BLE GATT\nFitPro: cd 15/0e 20', '', false); hr(74); eq('FitPro пульси', [BL.step, BL.sv.includes('15/0e')], ['yes', true]); }
  hr(75); eq('жонли рақам', $('[data-live=bpm]').textContent, '75');
  A.blJoin(); await w(10); eq('уланди, рухсат қайта сўралмайди', [S.ble, BL.step, __log.filter(x => x[0] === 'bleReady').at(-1)[2]], [{ id: 'AA:BB:CC:DD:EE:01', n: 'Laxasfit' }, 'wait', false]);
  const M = () => of('hr').filter(m => m.bl); hr(70); hr(80); hr(90); eq('биринчиси дарров', [BL.step, BL.bpm, M().length, M()[0].v], ['live', 90, 1, 70]);
  await w(130); eq('йиғиндиси', [M().length, M()[0].v, M()[0].bl], [1, 90, { a: 70, b: 90, s: 240, n: 3 }]); eq('эски рақам «ҳозир» эмас', [BL.step, BL.bpm], ['wait', null]);
  eq('графикда ўртача', daily('hr', 7), [[TODAY, 80]]); go('hr'); hr(88); eq('юрак уриши экрани', txt().includes('Ҳозир соатдан') && $('[data-live=bpm]').textContent === '88', true); eq('светофор йўқ', !$('#body .lamps') && !$('#body .chip'), true);
  addM('hr', 60, null, null, { d: TODAY, tm: '00:01' });
  onPauseApp(); eq('фонда тўхтайди', [BL.step, M()[0].bl.b, M()[0].bl.n], ['off', 90, 4]); const o = n('bleOpen'); await w(80); eq('фонда уринмайди', n('bleOpen'), o); onResumeApp(); await w(10); eq('қайтганда ўзи уланади', [BL.step, n('bleOpen')], ['wait', o + 1]);
  hr(77); onBle(BL.n, 'end', '', '', false); eq('узилди', [BL.step, M()[0].bl.n], ['away', 5]); await w(90); eq('ўзи қайта уланди', BL.step, 'wait');
  const old = BL.n; blStop(); BL.step = 'off'; blAuto(); await w(10); onBle(old, 'end', '', '', false); eq('кечиккан жавоб ўтмайди', BL.step, 'wait');
  __open = 'end'; onBle(BL.n, 'end', '', '', false); __log.length = 0; await w(75); eq('уланмаса эфирдан қидиради', [n('bleScan') >= 1, n('bleOpen') >= 2], [true, true]);
  __noWatch = 1; blStop(); BL.step = 'off'; blAuto(); await w(100); eq('соат йўқ', BL.step, 'away'); __log.length = 0; await w(1000); eq('уриниш сийрак', n('bleReady') <= 6, true); __noWatch = 0; __open = 'wait';
  __ble = 'off'; blStop(); BL.step = 'off'; blAuto(); await w(10); eq('Bluetooth ўчиқ', BL.step, 'blocked'); __ble = 'ok'; await w(80); eq('ёқилгач уланди', BL.step, 'wait');
  go('ble'); const seen = []; for (const [k, v, s] of [['__ble', 'off', 'off'], ['__ble', 'denied', 'denied'], ['__ble', 'none', 'none'], ['__open', 'no', 'no'], ['__open', 'end', 'fail']]) { window[k] = v; A.blFind(); await w(10); if (k === '__open') { A.blDev('AA:BB:CC:DD:EE:01'); await w(10); } seen.push(BL.step === s); __ble = 'ok'; __open = 'wait'; } eq('текширув ҳолатлари', seen, [true, true, true, true, true]);
  A.blFind(); await w(10); A.blDev('AA:BB:CC:DD:EE:01'); await w(100); eq('сигнал келмади', BL.step, 'silent'); go('hr'); await w(10); eq('экрандан чиққач эски соат қайтади', [BL.mode, BL.step], ['link', 'wait']);
  /* ҳар ҳолат уч тилда, 140% ҳарфда */
  const bad = new Set(), vals = new Set(Object.values(RU)), miss = []; const z = S.a11y; S.a11y = { ...z, z: 1.4 };
  for (const l of ['ru', 'la', 'cy']) { S.lang = l; MISS.clear(); hr(81);
    const see = k => { draw(); if ($('#body').scrollWidth > $('#body').clientWidth + 1) bad.add(l + k + ' тошди'); if (/NaN|undefined|null/.test(txt())) bad.add(l + k); };
    for (const c of ['hr', 'health', 'ble']) { cur = c; for (const s of ['live', 'connect', 'wait', 'away', 'blocked', 'off']) { BL.mode = 'link'; BL.step = s; see(c + s); } } A.blOff(); if ($('#ov').scrollWidth > $('#ov').clientWidth + 1) bad.add('varaq'); closeOv();
    BL.mode = 'check'; BL.devs.set('q', { id: 'q', n: 'Q', c: true }); for (const s of ['idle', 'ask', 'scan', 'connect', 'wait', 'yes', 'silent', 'no', 'off', 'denied', 'none', 'fail', 'lost']) { BL.step = s; BL.sv = 'x'; see(s); } BL.devs.clear(); BL.scanned = true; BL.step = 'idle'; see('бўш');
    miss.push(...[...MISS].filter(x => l === 'ru' && !vals.has(x) && /[ўқғҳ]|ни |га |лар|инг|соат/i.test(x))); }
  eq('ҳамма ҳолат тошмайди', [...bad], []); eq('таржимасиз матн йўқ', miss, []); S.a11y = z; S.lang = 'cy';
  A.blDrop(0); eq('узиш: ёзув қолади', [S.ble, of('hr').length], [null, 2]); A.blDrop(1); eq('ўчириш: қўлдагиси қолади', of('hr').map(m => m.v), [60]);
  eq('хатолар', __err, []); blStop(); BL.mode = ''; BL.step = 'off'; Object.assign(BT, bt); [window.setTimeout, window.clearTimeout] = real; S = keep; go(S.onboard ? 'home' : 'welcome', false); return out;
};
