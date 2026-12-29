/* 2.4 синови: калория ҳисоби, ҳафталик меню, парҳез столлари, дори курслари, йўриқнома, кўриниш. await planTest() */
window.planTest = async () => {
  const bad = []; let n = 0; const eq = (t, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) bad.push([t, a, b]); }, ok = (t, v) => eq(t, !!v, true);
  const keep = S, w = (ms = 0) => new Promise(r => setTimeout(r, ms));
  const base = o => { S = { ...seed(), demo: false, onboard: true, guide: 1, lang: 'cy', hist: {}, meals: [], meds: [], metrics: [], steps: 0, walk: 0, ex: [], ...o }; };
  /* калория: Mifflin–St Jeor, эркак 70 кг, 170 см, 40 ёш: 10×70+6.25×170−5×40+5 = 1567.5, ×1.2 = 1881 */
  base({ profile: { ...seed().profile, sex: 'Эркак', w: 70, h: 170, year: YR() - 40, preg: false, waist: 80 } });
  eq('эркак асосий сарф', Math.round(baseK()), 1881); S.profile.sex = 'Аёл'; eq('аёл асосий сарф', Math.round(baseK()), 1682);
  eq('бўш кун', dayMsg()[0], 'Бугун ҳали овқат ёзилмаган');
  S.meals = [{ slot: 0, name: 'a', kcal: 2500, unit: '' }]; let e = energy(); eq('қолдиқ', e.left, 2500 - 1682); eq('хулоса', dayMsg()[0], '818 ккал ортиқча қолди'); ok('машқлар чиқади', burnRows(e).includes('Оддий юриш'));
  const m0 = burnMin(300, 3.8), m1 = burnMin(300, 4.8); ok('тез юриш қисқароқ', m1 < m0); eq('5 дақиқага яхлит', m0 % 5, 0); ok('ҳисоб етарли', m0 * (kpm(3.8) - baseK() / 1440) >= 300);
  S.steps = 6000; const e2 = energy(); ok('қадам сарфни оширади', e2.out > e.out && e2.base < e.base); eq('жами = асосий + ҳаракат', e2.out, e2.base + e2.act);
  S.steps = 0; S.meals[0].kcal = 1000; eq('ейиш мумкин', dayMsg()[0], 'Яна 682 ккал ейишингиз мумкин'); eq('машқ таклиф қилинмайди', burnRows(energy()), '');
  S.meals[0].kcal = null; eq('калория номаълум', dayMsg()[0], 'Таом калорияси номаълум');
  S.meals[0].kcal = 4000; S.profile.preg = true; eq('ҳомиладорлик', [calNo(), calCard()], ['preg', '']); ok('ҳомиладорликда машқ йўқ', burnRows(energy()).includes('Аввал шифокор')); go('mealplan'); eq('ҳомиладорликда меню йўқ', $$('.mday').length, 0); S.profile.preg = false;
  S.profile.w = 0; eq('вазнсиз ҳисоб йўқ', calNo(), 'body'); S.profile.w = 45; addM('bp', 120, 78, null, { d: TODAY, tm: '08:00' }); eq('кам вазнда ёқиш йўқ', burnRows(energy()).includes('Оддий юриш'), false); S.profile.w = 70;
  addM('bp', 190, 115, null, { d: TODAY, tm: '08:01' }); eq('шошилинч ҳолатда машқ йўқ', burnRows(energy()).includes('Оддий юриш'), false); S.metrics = [];
  S.diet = { n: MENU.tables.items.find(t => t.rest).n, d: TODAY }; eq('ётоқ столида машқ йўқ', burnRows(energy()).includes('Оддий юриш'), false); S.diet = null;
  /* меню: ҳар стол, икки йиллик ҳафталар қоидани бузмайди */
  for (const t of [null, ...MENU.tables.items]) { S.diet = t && { n: t.n, d: TODAY }; for (let k = 0; k < 52; k++) { const W = weekMenu(dshift(monday(), k * 7)); if (W.length !== 7) bad.push(['7 кун', t?.n]); for (const x of W) { if (x.day.length !== 3 || x.day.some(y => !y || !dishOk(y)) || new Set(x.day).size < 3) bad.push(['таом қоидаси', t?.n, x.d]); if (t && t.nv !== '*' && t.nv.includes(x.v)) bad.push(['сабзавот', t.n, x.v]); if (t?.nv === '*' && x.v) bad.push(['сабзавот тақиқ', t.n]); if (!x.f || t?.fr && !t.fr.includes(x.f.id) || t?.fx?.includes(x.f.id)) bad.push(['мева', t?.n, x.f?.id]); } } n++; }
  S.diet = null; eq('ҳамма расм бор', MENU.dishes.map(x => x.id).concat(MENU.fruits.map(f => 'f_' + f.id), Object.keys(MENU.veg).map(v => 'v_' + v)).filter(k => !PICS[k]), []);
  eq('ҳафта душанбадан', [wd(monday()), wd(dshift(monday(), 6)), WD[6]], [0, 6, 'Якшанба']);
  S.meals = []; go('mealplan'); eq('7 кун чиқади', $$('.mday').length, 7); A.mday(TODAY); const L = dayItems(TODAY); eq('кун экрани', [cur, $$('.mc').length], ['menuday', L.length]);
  $('[data-act=mEat][data-arg="0"]').click(); eq('едим калорияга боғланди', [eaten(), S.meals[0].slot], [L[0].kc, 0]); ok('хулоса кун экранида', $('#body').innerText.includes('ккал едингиз'));
  $('[data-act=mEat][data-arg="0"]').click(); eq('белги қайтди', S.meals.length, 0); S.veg = false; A.mEat(3); eq('сабзавот одати', S.veg, true); S.meals = [];
  A.mEat(0); A.mSwap('0'); const o = $$('#ov [data-act=mSet]').map(b => b.dataset.arg).find(id => id !== L[0].id); A.mSet(o); eq('алмаштирилди', [dayMenu(TODAY).day[0].id, S.meals.length, S.meals[0].name], [o, 1, dish(o).t[0]]);
  A.mday(dshift(monday(), 7)); eq('бошқа кунда «Едим» йўқ', $$('[data-act=mEat]').length, 0); const sh = S.shop.length; A.mShop(); ok('харид рўйхати', S.shop.length > sh); const s2 = S.shop.length; A.mShop(); eq('такрор қўшилмайди', S.shop.length, s2); T.md = TODAY;
  /* столлар */
  eq('15 стол', MENU.tables.items.map(t => t.n), [...Array(15)].map((_, i) => i + 1)); go('diets'); $('[data-act=dietOpen][data-arg="9"]').click(); eq('стол экрани', [cur, S.diet], ['diet', null]); $('[data-act=dietAsk]').click(); ok('тасдиқ сўрайди', $('#ov [data-act=dietSet]')); $('#ov [data-act=dietSet]').click(); eq('стол сақланди', [S.diet.n, S.mn], [9, {}]); ok('9-столда шакар йўқ', weekMenu(monday()).every(x => x.day.every(y => !y.p.shakar))); A.dietOff(); eq('бекор', S.diet, null);
  /* дори курслари */
  __log.length = 0; A.medNew(); eq('бланк', [cur, $$('#body input[id^=mt]').length], ['medadd', 1]); $('#mn').value = 'Синов дори'; $('[data-act=mfTs][data-arg="3"]').click(); eq('ном йўқолмади, 3 вақт', [$('#mn').value, $$('#body input[id^=mt]').length], ['Синов дори', 3]); $('[data-act=mfDays][data-arg="15"]').click(); eq('содда бланк', !!$('#md'), false); $('[data-act=mfMore]').click(); eq('15 кун', $('#md').value, '15'); $(`[data-act=mfFrom][data-arg="${dshift(TODAY, 1)}"]`).click(); $('[data-act=medSave]').click();
  const M = S.meds[0]; eq('курс сақланди', [S.meds.length, M.ts, M.days, M.from, medEnd(M), cur, S.rem[3][2]], [1, ['08:00', '14:00', '20:00'], 15, dshift(TODAY, 1), dshift(TODAY, 15), 'meds', 1]); eq('бугун дори йўқ', doses().length, 0); eq('эртага 3 та', doses(dshift(TODAY, 1)).length, 3); eq('охирги кун', [doses(dshift(TODAY, 15)).length, doses(dshift(TODAY, 16)).length], [3, 0]);
  await w(600); const r = JSON.parse(__log.filter(x => x[0] === 'reminders').at(-1)?.[1] || '[]').filter(x => x.id >= 100); eq('телефонга юборилди', r.map(x => [x.id, x.t, x.from, x.to]), [[100, '08:00', dshift(TODAY, 1), dshift(TODAY, 15)], [101, '14:00', dshift(TODAY, 1), dshift(TODAY, 15)], [102, '20:00', dshift(TODAY, 1), dshift(TODAY, 15)]]);
  S.meds = [{ n: 'А', ts: ['00:01', '23:59'], from: dshift(TODAY, -6), days: 7, note: '', at: '', log: {} }]; go('meds'); eq('икки маҳал', $$('.tick').length, 2); $('.tick').click(); eq('ичдим', S.meds[0].log[TODAY], [0]); eq('кун / жами', $('#body').innerText.includes('7-кун / 7'), true); $('.tick').click(); eq('қайтарилди', S.meds[0].log[TODAY], []);
  S.meds[0].from = dshift(TODAY, -7); draw(); ok('тугаган', $('#body').innerText.includes('Курс тугади')); eq('тугагани юборилмайди', doses().length, 0);
  S.meds[0].from = TODAY; S.meds[0].at = '12:00'; eq('биринчи куни ўтиб кетгани саналмайди', doses().map(x => x.t), ['23:59']);
  A.medNew(); A.mfMore(); $('#mn').value = 'x'; for (const v of ['0', '400', 'abc']) { $('#md').value = v; const k = S.meds.length; A.medSave(); eq('кун ' + v, S.meds.length, k); } A.mfTs(2); $('#mt0').value = '20:00'; { const k = S.meds.length; A.medSave(); eq('бир хил вақт', S.meds.length, k); }
  /* йўриқнома ва кўриниш */
  S.guide = 0; go('home', false); tourFirst(); await w(120); ok('йўриқнома ўзи чиқди', $('#tour')); eq('бир марта', S.guide, 1); let k = 1; while ($('#tour [data-act=tourGo]') && k < 20) { $('#tour [data-act=tourGo]').click(); k++; } eq('4 қадам', [k - 1, !!$('#tour')], [4, false]); tourFirst(); await w(120); eq('қайта чиқмайди', !!$('#tour'), false); A.tour(); await w(120); ok('қўлда очилади', $('#tour')); go('food'); eq('саҳифа алмашса ёпилади', !!$('#tour'), false);
  S.theme = 'light'; draw(); __log.length = 0; A.theme(); eq('тунги', [document.body.classList.contains('dark'), S.theme, __log.some(x => x[0] === 'theme' && x[1] === true)], [true, 'dark', true]); A.theme(); eq('ёруғ', document.body.classList.contains('dark'), false);
  S = keep; closeOv(); tourEnd(); go('home', false); return { n, bad, err: [...new Set(__err)] };
};
