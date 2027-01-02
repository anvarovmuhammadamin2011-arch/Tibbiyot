/* ---- соатдан пульс (Bluetooth Heart Rate). Фақат APK'да: уланиш Heart.java'да, ҳолат ва сақлаш шу ерда.
   Фақат илова очиқ турганда ўқилади. Соат манзили билан танилади, номи билан эмас: ёндаги бир хил бегона соат ёзилмасин. */
const hasBle=()=>APP&&!!N.bleOk&&N.bleOk();
const BL={n:0,mode:'',step:'off',bpm:null,devs:new Map(),dev:null,sv:'',fit:false,buf:{},fails:0,scanned:false,hunt:false,ts:[]};
const BT={scan:15e3,open:25e3,hunt:15e3,wait:1e5,stale:15e3,save:3e4,retry:3e4};
const blLater=(ms,f)=>{const n=BL.n;BL.ts.push(setTimeout(()=>{if(n===BL.n)f()},ms))};
function blSet(s){BL.step=s;if(cur==='ble'||cur==='hr'||cur==='health')draw(1)}
/* кун хулосаси: a энг кам, b энг кўп, s йиғинди, n сони, l охиргиси */
function blAdd(v){const d=localDay(),x=BL.buf[d]??={a:v,b:v,s:0,n:0};x.a=Math.min(x.a,v);x.b=Math.max(x.b,v);x.s+=v;x.n++;x.l=v;x.tm=now()}
function blFlush(){const o=BL.buf;BL.buf={};for(const[d,x]of Object.entries(o)){let m=S.metrics.find(m=>m.bl&&m.d===d);
    if(!m){m={id:S.nid++,type:'hr',d,tm:x.tm,v:x.l,v2:null,ctx:null,bl:{a:x.a,b:x.b,s:x.s,n:x.n}};S.metrics.push(m)}
    else{const b=m.bl;b.a=Math.min(b.a,x.a);b.b=Math.max(b.b,x.b);b.s+=x.s;b.n+=x.n;m.v=x.l;m.tm=x.tm}}
  if(Object.keys(o).length){const old=dshift(TODAY,-90);S.metrics=S.metrics.filter(m=>!m.bl||m.d>=old);save()}}
/* ҳар янги амал рақамни оширади: эски уланишнинг кечиккан жавоби ўтмайди */
function blStop(){BL.n++;BL.ts.forEach(clearTimeout);BL.ts=[];clearTimeout(BL.old);blFlush();BL.bpm=null;if(hasBle())N.bleClose()}

/* эслаб қолинган соат */
function blAuto(){if(!S.ble||!hasBle()||BL.mode==='check'||['connect','wait','live'].includes(BL.step))return;BL.fails=0;blOpen()}
function blOpen(){blStop();if(!S.ble)return;BL.mode='link';BL.hunt=false;blSet('connect');N.bleReady(BL.n,false)}
function blGo(){blLater(BT.open,blMiss);N.bleOpen(BL.n,S.ble.id)}
/* тўғридан-тўғри уланмаса, аввал эфирда қидирилади: телефон манзилни унутган бўлиши мумкин */
function blMiss(){if(BL.hunt)return blAway('away');BL.hunt=true;blStop();blLater(BT.hunt,()=>blAway('away'));N.bleScan(BL.n)}
function blAway(s){blStop();blSet(s);blLater(BT.retry*2**Math.min(BL.fails++,3),blOpen)}
function blLive(v){blAdd(v);BL.fails=0;const f=BL.step!=='live';BL.bpm=v;clearTimeout(BL.old);
  const n=BL.n;BL.old=setTimeout(()=>{if(n!==BL.n)return;BL.bpm=null;blFlush();blSet('wait')},BT.stale);
  if(f){blFlush();blSet('live');const tick=()=>{blFlush();blLater(BT.save,tick)};if(!BL.tick||BL.tick!==n){BL.tick=n;blLater(BT.save,tick)}}else paint()}

/* текширув */
function blCheck(){blStop();BL.mode='check';BL.devs.clear();BL.dev=null;BL.sv='';BL.scanned=false;blSet('ask');N.bleReady(BL.n,true)}
function blPick(id){const d=BL.devs.get(id);if(!d)return;blStop();BL.sv='';BL.dev=d;blSet('connect');blLater(BT.open,()=>blEnd('fail'));N.bleOpen(BL.n,id)}
const blEnd=s=>{blStop();blSet(s)};
function blLeave(){if(BL.mode!=='check')return;blStop();BL.mode='';BL.step='off';blAuto()}
function blPause(){if(BL.mode==='link'){blStop();BL.step='off'}else if(BL.mode==='check'&&!['ask','off'].includes(BL.step)){blStop();BL.step='idle'}else blFlush()}
function blResume(){if(BL.mode==='check'){if(BL.step==='off')blCheck()}else blAuto()}

window.onBle=(n,e,a,b,c)=>{if(n!==BL.n)return;const chk=BL.mode==='check';
  if(e==='ready'){if(!chk)return a==='ok'?blGo():blAway('blocked');if(a!=='ok')return blEnd(a);blSet('scan');blLater(BT.scan,()=>{blStop();BL.scanned=true;blSet('idle')});return N.bleScan(BL.n)}
  if(e==='dev'){if(chk){if(!BL.devs.has(a)){BL.devs.set(a,{id:a,n:b,c});blSet(BL.step)}}else if(BL.hunt&&a===S.ble?.id){blStop();blGo()}return}
  if(e==='profile'){if(chk)BL.sv=a;return}
  if(e==='no'){if(!chk)return blAway('away');BL.sv=a;return blEnd('no')}
  if(e==='wait'){BL.fit=a==='fit';BL.ts.forEach(clearTimeout);BL.ts=[];blSet('wait');if(chk)blLater(BT.wait,()=>blEnd('silent'));return}
  if(e==='hr'){const v=+a;if(!Number.isInteger(v)||v<30||v>250)return;if(!chk)return blLive(v);BL.ts.forEach(clearTimeout);BL.ts=[];BL.bpm=v;return BL.step==='yes'?paint():blSet('yes')}
  if(e==='end'){if(chk)return blEnd(['yes','wait'].includes(BL.step)?'lost':'fail');['wait','live'].includes(BL.step)?blAway('away'):blMiss()}};
