// Сайтда (Native кўпригисиз) дори хабари ва видео: web.html саҳифасида await webTest()
window.webTest = async () => {
  const bad = []; let n = 0; const eq = (t, a, b = true) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) bad.push([t, a, b]); }, keep = JSON.stringify(S), mem = localStorage.getItem('soglom_med'), RN = window.Notification, made = [];
  const hm = m => new Date(Date.now() + m * 6e4).toTimeString().slice(0, 5), sw = navigator.serviceWorker, reg = sw && sw.getRegistration; let perm = 'granted';
  window.Notification = function (t, o) { made.push([t, o]); this.close = () => {}; }; Object.defineProperty(Notification, 'permission', { configurable: true, get: () => perm }); Notification.requestPermission = async () => (perm = 'granted'); if (sw) sw.getRegistration = async () => null;
  const med = (nm, ts, x = {}) => ({ n: nm, ts, from: TODAY, days: 7, note: '', at: '', log: {}, ...x }), tick = async () => { closeOv(); medTick(); await new Promise(r => setTimeout(r, 30)); };
  S.onboard = true; S.demo = false; S.rem[3][2] = 1; localStorage.removeItem('soglom_med'); const up = hm(-1) < hm(0), dn = hm(5) > hm(0);
  S.meds = [med('Дори A', [hm(0)])]; await tick(); eq('вақти келганда хабар', [made.length, made[0]?.[1].body, !!$('#ov [data-act=medTook]')], [1, hm(0) + ' • Дори A', true]);
  await tick(); eq('такрорланмайди', [made.length, !!$('#ov')], [1, false]);
  { const k = TODAY + '|' + medKey(S.meds[0], S.meds[0].ts[0]); mtSet(k, Date.now() - 1); await tick(); eq('15 дақиқадан кейин яна бир марта', made.length, 2); await tick(); eq('кейин тўхтайди', made.length, 2);
    mtSet(k, 0); medLater('0|0'); await tick(); eq('кейинга сурилди', [made.length, mtRead()[k] > Date.now() + 5e5], [2, true]); mtSet(k, Date.now() - 1); await tick(); eq('сурилгани келди', made.length, 3); }
  medTook('0|0'); localStorage.removeItem('soglom_med'); await tick(); eq('ичилгани айтилмайди', made.length, 3);
  if (dn) { S.meds = [med('Дори B', [hm(5)])]; await tick(); eq('вақти келмагани айтилмайди', made.length, 3); }
  S.meds = [med('Дори D', [hm(0)])]; S.rem[3][2] = 0; await tick(); eq('ўчирилган бўлса жим', made.length, 3); S.rem[3][2] = 1;
  perm = 'denied'; localStorage.removeItem('soglom_med'); await tick(); eq('рухсатсиз ҳам ойна чиқади', [made.length, !!$('#ov [data-act=medTook]')], [3, true]); closeOv(); go('meds'); eq('рухсат сўраш тугмаси', !!$('[data-act=noteOn]')); A.noteOn(); eq('йўриқнома', !!$('#ov')); closeOv(); perm = 'granted'; draw(); eq('рухсат бор', [!!$('[data-act=noteOn]'), !!$('[data-act=medTest]')], [false, true]);
  { const rf = Element.prototype.requestFullscreen; let fs = 0; Element.prototype.requestFullscreen = async function () { fs++; }; go('gym'); $('.vrow').click(); const r = $('#vfs').getBoundingClientRect(); eq('видео бутун экранда', [!!$('#vfs iframe[src*="youtube-nocookie.com/embed/"]'), fs, Math.round(r.width), Math.round(r.height), $$('#vfs a').length], [true, 1, innerWidth, innerHeight, 0]); $('#vfs button').click(); eq('ёпилади', !!$('#vfs'), false); Element.prototype.requestFullscreen = rf; }
  { go('camera'); const on = () => $$('.sld .on').map(e => e.src.split('/').pop()), a = on(); slideGo(); eq('расм алмашади', [a.length, on().length, a[0] !== on()[0], $$('.sld img').length], [1, 1, true, 5]); }
  window.Notification = RN; if (sw && reg) sw.getRegistration = reg; S = JSON.parse(keep); mem === null ? localStorage.removeItem('soglom_med') : localStorage.setItem('soglom_med', mem); go('home', false); return { n, bad };
};
