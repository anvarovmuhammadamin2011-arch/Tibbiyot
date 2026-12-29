/* Ядро: ҳолат, қоидалар, иконкалар, компонентлар. Сервер йўқ, ҳаммаси қурилмада. */
const P = {
  home:'M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', heart:'M12 20S3 14.5 3 8.7A4.7 4.7 0 0 1 12 6.6 4.7 4.7 0 0 1 21 8.7C21 14.5 12 20 12 20z',
  food:'M5 3v6a2.5 2.5 0 0 0 5 0V3M7.500 3v18M19 21V3c-3 1-4.500 4-4.500 8v3H19', pulse:'M2 12h5l3-8 4 16 3-8h5', user:'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  back:'M15 5l-7 7 7 7', up:'M12 20V5M5.500 11.500L12 5l6.500 6.500',compose:'M12 4H5.500A1.500 1.500 0 0 0 4 5.500v13A1.500 1.500 0 0 0 5.500 20h13a1.500 1.500 0 0 0 1.500-1.500V12M9 15l.700-3.200L18 3.500a1.750 1.750 0 0 1 2.500 2.500l-8.300 8.300z',copy:'M9 9h11.500v11.500H9zM5.500 15H3.500V3.500H15v2',stop:'M7 7h10v10H7z',next:'M9 5l7 7-7 7', check:'M4 12.500 9.500 18 20 6.500', plus:'M12 5v14M5 12h14', drop:'M12 3s-6.500 6.700-6.500 11.200a6.500 6.500 0 0 0 13 0C18.500 9.700 12 3 12 3z',
  glu:'M12 3s-6.500 6.700-6.500 11.200a6.500 6.500 0 0 0 13 0C18.500 9.700 12 3 12 3zM12 11.500v5.500M9.200 14.200h5.600', leaf:'M5 19C4 10 9 4 20 4c.500 11-5 16-13 14M5 21c1-5 4-8.500 9-11', shoe:'M3 18V9.500l3 1.500 3-5 3 6c2 3 9 2.500 9 6zM3 18v1.500h18V18',
  moon:'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z', mic:'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500', bell:'M6 16V10.500a6 6 0 0 1 12 0V16l1.500 2h-15zM10 21h4',
  snd:'M4 9.500v5h3.500l5 4.500V5l-5 4.500zM16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11',shield:'M12 3l8 3v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6zM8.500 12l2.500 2.500 4.500-5', alert:'M12 3.500 22 20.500H2zM12 10v5M12 17.800v.2', doc:'M6 2.500h8l4.500 4.500v14.500H6zM14 2.500V7h4.500M9 12.500h6M9 16.500h6',
  clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', cal:'M4 5.500h16v15H4zM4 10h16M8 3v4M16 3v4', book:'M12 6C9 4 6 4 3 4.500v14c3-.500 6-.500 9 1.500 3-2 6-2 9-1.500v-14C18 4 15 4 12 6zM12 6v14',
  cam:'M3 7.500h4L8.500 5h7L17 7.500h4v12H3zM12 17a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400z', search:'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500 21 21',
  hand:'M8 13V5.500a1.500 1.500 0 0 1 3 0V11M11 10.500v-6a1.500 1.500 0 0 1 3 0V11M14 6.500a1.500 1.500 0 0 1 3 0V14c0 4-2 7-6 7-3.500 0-4.500-2-7-6.500 0-1.500 2-2 3-.500l1 1.500', watch:'M7 7.500h10v9H7zM9 7.500 9.500 3h5l.500 4.500M9 16.500l.500 4.500h5l.500-4.500M12 10v2.500h1.500',
  users:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20v-1A5 5 0 0 1 7.500 14h3a5 5 0 0 1 5 5v1M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.500a5 5 0 0 1 3.500 4.500v1', lock:'M5 10.500h14v10H5zM8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500',
  phone:'M5 3.500h4l1.500 5L8 10.500c1 2.500 3 4.500 5.500 5.500l2-2.500 5 1.500v4c0 1-1 1.700-2 1.500C10.500 19.500 4.500 13.500 3.500 5.500c0-1 .500-2 1.500-2z', pill:'M4.500 13.500l9-9a4.200 4.200 0 0 1 6 6l-9 9a4.200 4.200 0 0 1-6-6zM9 9l6 6',
  chart:'M4 3v17.500h17M8.500 17v-5M13 17V8M17.500 17V5.500', scale:'M4 4h16v16H4zM8 8.500h8l-2.500 4h-3z', bp:'M3.500 4h17v15h-17zM6 12h2.500l2-4 3 7 2-3H18', globe:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3.500 6 3.500 9S15 18 12 21c-3-3-3.500-6-3.500-9S9 6 12 3z',
  sun:'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M5.300 18.700 7 17M17 7l1.700-1.700', sync:'M4 9a8.500 8.500 0 0 1 15-2.500L20.500 8M20.500 3.500V8H16M20 15a8.500 8.500 0 0 1-15 2.500L3.500 16M3.500 20.500V16H8',
  share:'M12 15V3M8 6.500 12 3l4 3.500M5 11.500v9h14v-9', star:'M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z', play:'M7 4.500 19 12 7 19.500z', x:'M6 6l12 12M18 6 6 18', trash:'M4 6.500h16M9 6.500V4h6v2.500M6 6.500 7 21h10l1-14.500', menu:'M4 6.500h16M4 12h16M4 17.500h16', wifi:'M2.500 9a14 14 0 0 1 19 0M5.500 12.500a9.500 9.500 0 0 1 13 0M8.700 16a5 5 0 0 1 6.600 0M12 19.500v.1', edit:'M4 20l1-4.500L16.500 4 20 7.500 8.500 19z',
};
const ic=(n,s=22,c='')=>`<svg class="${c}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]||P.star}"/></svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)];

/* ---- бошланғич ҳолат: Figma'даги намунавий шахс ---- */
const localDay=()=>{const n=new Date();return new Date(n-n.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
let TODAY=localDay(); const DAY=864e5, dt=s=>new Date(s+'T00:00:00Z').getTime();
const dshift=(d,n)=>new Date(dt(d)+n*DAY).toISOString().slice(0,10);
/* ҳафта куни: 0 = душанба */
const wd=(d=TODAY)=>(new Date(d+'T00:00:00Z').getUTCDay()+6)%7;
const ddot=d=>d.slice(8)+'.'+d.slice(5,7)+'.'+d.slice(0,4);
function seed(){
  let n=1; const M=[]; const add=(type,d,tm,v,v2,ctx)=>M.push({id:n++,type,d,tm,v,v2:v2??null,ctx:ctx||null});
  const g=[5.7,5.4,5.9,5.5,5.6,5.3,5.4], hi=[125,119,127,124,120,121,122], lo=[82,77,83,80,79,79,78], w=[70,70.2,70.1,70.4,70.1,70,70];
  /* 90 кунлик график учун 30 кундан олдинги намуналар */
  [5.8,5.6,6,5.7,5.9,5.5,5.8,5.6].forEach((v,i)=>add('glucose',dshift(TODAY,-86+i*7),'08:15',v,null,'fasting'));
  [71.2,71,70.9,71.1,70.8,70.6].forEach((v,i)=>add('weight',dshift(TODAY,-85+i*9),'07:40',v));
  [126,128,124,127,125].forEach((v,i)=>add('bp',dshift(TODAY,-84+i*11),'08:30',v,[82,84,80,83,81][i]));
  for(let i=0;i<7;i++){const d=dshift(TODAY,i-6); add('weight',d,'07:40',w[i]); add('glucose',d,i==5?'08:10':'08:20',g[i],null,'fasting'); add('bp',d,i==5?'08:35':'08:30',hi[i],lo[i]);}
  return {v:5,day:TODAY,demo:true,man:0,lang:'cy',onboard:false,profile:{name:'Дилором Каримова',year:1981,sex:'Аёл',region:'Андижон / Балиқчи',mahalla:'Чинобод',h:165,w:70,waist:82,diab:'Билмайман',fbp:'Йўқ',preg:false,limit:null},
    walk:{s:0,sec:0,kc:0},hist:Object.fromEntries([2600,4300,3200,4600,3900,5200].map((s,i)=>[dshift(TODAY,i-6),{s,w:{s:0,sec:0,kc:0}}])),
    water:['08:00','10:30','12:40','15:10'],veg:true,steps:3240,hyg:[1,0,1,0],sleep:{bed:'22:45',wake:'06:05',done:true},sl:Object.fromEntries([['23:10','06:20'],['22:50','06:10'],['23:40','06:00'],['22:45','06:15'],['23:00','06:30'],['22:30','05:50'],['22:45','06:05']].map(([b,w],i)=>{const[h,m]=sleepDur(b,w);return[dshift(TODAY,i-6),{b,w,m:h*60+m}]})),rp:null,hd:{},dz:null,q:[],news:true,
    habit:0,week:Array.from({length:7},(_,i)=>+(i<=wd())),metrics:M,nid:n,sym:{dry:'Йўқ',thirst:'Йўқ',tired:'Йўқ',head:'Йўқ',sleepy:'Баъзида'},surveys:1,docs:[],visits:[],
    garden:['sabzi','karam','pomidor','ismaloq','kashnich'],meals:[{slot:0,name:'Тухум ва сабзавот',unit:'',kcal:null},{slot:1,name:'Палов',unit:'1 ликопча',kcal:650}],
    saved:[],diet:null,mn:{},theme:'light',guide:0,
    shop:[['Карам',1],['Сабзи',1],['Мош',0],['Ловия',0],['Тухум',0],['Кўкатлар',0]],
    fam:[{n:'Муаззам опа',r:'Она',s:'Улашиш фаол • 2 тур маълумот',c:[1,1,0,0]},{n:'Азизбек',full:'Азизбек Каримов',r:'Фарзанд',s:'Огоҳлантиришга розилик',c:[1,1,0,0]}],
    meds:[{n:'Шифокор белгилаган дори',ts:['08:00','20:00'],from:dshift(TODAY,-4),days:15,note:'Намуна эслатма',at:'',log:Object.fromEntries([-4,-3,-2,-1].map(k=>[dshift(TODAY,k),k===-2?[0]:[0,1]]))}],rem:[['Сув ичиш','10:30',1,'drop'],['Гимнастика','17:00',1,'pulse'],['Уйқу','22:30',1,'moon'],['Дори','Шахсий режа',0,'pill'],['Тиббий кўрик','Сана танлаш',0,'cal'],['Кун якуни','21:00',1,'sun']],
    goal:{k:'active',steps:6000,min:10},
    ex:[[-6,300],[-4,420],[-3,300],[-1,600],[0,300]].map(([k,sec])=>({d:dshift(TODAY,k),sec,tm:'17:05',demo:1})),salt:false,seen:[],clinic:{n:'Оилавий поликлиника',t:''},a11y:{z:1,hc:false,voice:false,calm:false},
    chats:[],chat:[['me','Бугун 1 стакан сув ичдим.'],['ai','250 мл сувни кундаликка қўшайми?','water',1]]};
}
/* APK бўш ҳолатдан бошланади: намуна шахс ва ўлчовлар фақат веб макетда */
function blank(){const z={s:0,sec:0,kc:0},d='Билмайман';return{...seed(),demo:false,metrics:[],nid:1,steps:0,walk:z,hist:{},ex:[],water:[],veg:false,hyg:[0,0,0,0],week:[0,0,0,0,0,0,0],sleep:{bed:'22:30',wake:'06:30',done:false},sl:{},
  profile:{name:'',year:'',sex:'Аёл',region:'',mahalla:'',h:null,w:null,waist:null,diab:d,fbp:d,preg:false,limit:null},sym:{dry:d,thirst:d,tired:d,head:d,sleepy:d},surveys:0,docs:[],garden:[],meals:[],shop:[],fam:[],meds:[],chat:[],chats:[],
  rem:seed().rem.map((r,i)=>[r[0],r[1],i===3?1:0,r[3]])}}
const fresh=()=>APP?blank():seed();
const KEY='soglom-maket-5'; let S;
try{S=JSON.parse(localStorage.getItem(KEY));}catch{} S=S&&S.v===5?{...fresh(),day:'2026-12-23',...S}:fresh();
if(!APP)S.fam=S.fam.map(f=>f.wait?{...f,wait:0}:f);
/* эски кўринишдаги дори ёзуви (битта вақт, кунлик белги) доимий курсга айланади */
S.meds=S.meds.map(m=>m.ts?m:{n:m.n,ts:[m.t],from:S.day,days:0,at:'',note:m.note||'',log:m.done?{[S.day]:[0]}:{}});while(S.rem.length<6)S.rem.push(seed().rem[S.rem.length]);
/* янги кун: кечаги қадамлар тарихга ўтади, кунлик белгилар тозаланади */
function roll(){const d=localDay();TODAY=d;if(S.day===d)return false;
  S.hist[S.day]={s:S.steps,w:S.walk,x:S.extra||0,e:eaten()};S.extra=0;const ks=Object.keys(S.hist).sort();while(ks.length>90)delete S.hist[ks.shift()];
  if(dshift(d,-wd(d))!==dshift(S.day,-wd(S.day)))S.week=[0,0,0,0,0,0,0];
  const h=S.hist[d];delete S.hist[d];S.day=d;S.steps=h?h.s:0;S.walk=h?h.w:{s:0,sec:0,kc:0};S.man=0;S.water=[];S.veg=false;S.hyg=[0,0,0,0];S.sleep.done=false;S.meals=[];S.salt=false;const old=dshift(d,-120);S.meds.forEach(m=>Object.keys(m.log).forEach(k=>k<old&&delete m.log[k]));Object.keys(S.mn).forEach(k=>k<dshift(d,-14)&&delete S.mn[k]);return true}
/* биринчи ҳақиқий ўлчовда намуна қадам ва машқлар олиб ташланади */
function real(){if(!S.demo)return;S.demo=false;S.hist={};S.ex=S.ex.filter(e=>!e.demo);if(!S.man)S.steps=0;S.week[wd()]=0}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
/* қадам ўлчагич ҳолати */
const PD={on:false,ok:false,cad:0};
/* экранлар орасидаги вақтинчалик танловлар */
const T={mo:{},gper:7,hist:'all',mode:'fasting',portion:1,food:'',foodCat:'',scan:null,busy:0,scanErr:'',lesson:0,member:0,rec:null,q:'',wk:0,month:+TODAY.slice(5,7),find:'',device:0,edit:0,more:false,last:null};

/* ---- ҳисоб-китоб (PROMPT.md 5-бўлим, shared/medical_rules) ---- */
const OPS={lt:(a,b)=>a<b,gt:(a,b)=>a>b,gte:(a,b)=>a>=b,lte:(a,b)=>a<=b};
function evalMetric(metric,ctx,primary,secondary){
  const m=RULES.metrics[metric], v={primary:+primary,secondary:+secondary};
  const b=m.contexts[ctx||'default'].find(b=>!b.any||b.any.some(c=>OPS[c.op](v[c.field],+c.value)));
  return {status:b.status,urgent:!!b.urgent,msg:RULES.messages[b.message]};
}
const sexKey=()=>S.profile.sex==='Эркак'?'male':'female';
const bmiVal=(h,w)=>w/((h/100)**2);
function waterGoal(w,limit){ if(limit)return Math.max(1,Math.floor(limit/250)); return w?Math.round(w*30/250):8; }
const goal=()=>waterGoal(S.profile.w,S.profile.limit);
const PORT=[['Кичик / ёғи кам',.8,'Кичик'],['Ўртача порция',1,'Ўртача'],['Катта / ёғли',1.25,'Катта']];
function mealEq(kcal,k){const c=kcal*k;return{kcal:Math.round(c),steps:Math.round(c*20),min:Math.round(c/5/5)*5};}
function sleepDur(a,b){const m=t=>{const[h,i]=t.split(':');return h*60+ +i};let d=m(b)-m(a);if(d<=0)d+=1440;return[Math.floor(d/60),d%60];}
function surveyStatus(){const y=S.sym,R=RULES.survey,a=[y.dry,y.sleepy,y.tired,y.thirst,y.head,S.profile.diab,S.profile.fbp];
  if(a.filter(x=>x==='Билмайман').length>=R.unknown_limit)return'gray';
  let s=[y.dry,y.sleepy,y.tired,y.thirst,y.head].filter(x=>x==='Ҳа').length; if(YR()-S.profile.year>=R.age.from)s+=R.age.points;
  const b=bmiVal(S.profile.h,S.profile.w); if(!S.profile.preg)s+=(R.bmi.find(x=>b>=+x.from)||{points:0}).points;
  if(S.profile.diab==='Ҳа')s+=R.family_diabetes_points; if(S.profile.fbp==='Ҳа')s+=R.family_hypertension_points;
  return s>=R.red_from?'red':s>=R.yellow_from?'yellow':'green';}
const of=t=>S.metrics.filter(m=>m.type===t).sort((a,b)=>(a.d+a.tm).localeCompare(b.d+b.tm)||a.id-b.id);
const last=t=>of(t).at(-1);
const within=(t,n)=>of(t).filter(m=>dt(TODAY)-dt(m.d)<n*DAY);
const MON=['янв.','фев.','мар.','апр.','май','июн.','июл.','авг.','сен.','окт.','ноя.','дек.'];
const dshort=d=>+d.slice(8)+' '+MON[+d.slice(5,7)-1];
const UNIT={glucose:'ммоль/л',bp:'мм сим. уст.',weight:'кг',waist:'см',hr:'зарба/дақ'}, MI={glucose:'glu',bp:'bp',weight:'scale',waist:'scale',hr:'pulse'};
const mval=m=>m.type==='bp'?`${m.v}/${m.v2}`:m.type==='waist'||m.type==='hr'?String(m.v):m.v.toFixed(1);
roll();
const mstat=m=>!m?{status:'gray',msg:RULES.messages.insufficient_data}:m.type==='weight'?evalBmi(S.profile.h,m.v):m.type==='waist'?evalWaist(m.v):m.type==='hr'?{status:'gray',msg:RULES.messages.insufficient_data}:evalMetric(m.type,m.ctx,m.v,m.v2);
const evalBmi=(h,w)=>!(h>0&&w>0)?{status:'gray',msg:RULES.messages.insufficient_data}:S.profile.preg?{status:'gray',msg:RULES.messages.pregnancy}:evalMetric('bmi',null,bmiVal(h,w));
const evalWaist=v=>!(v>0)?{status:'gray',msg:RULES.messages.insufficient_data}:S.profile.preg?{status:'gray',msg:RULES.messages.pregnancy}:evalMetric('waist',sexKey(),v);
const doneSteps=()=>[S.water.length>=goal(),S.veg,S.steps>=S.goal.steps||!!S.week[wd()],S.hyg.every(Boolean)];

/* ---- компонентлар ---- */
const act=(o)=>(o.go?` data-go="${o.go}"`:'')+(o.act?` data-act="${o.act}"`:'')+(o.arg!=null?` data-arg="${esc(o.arg)}"`:'');
const STN={green:'Меъёр',yellow:'Эътибор',red:'Хавф сигнали',gray:'Маълумот етарли эмас'}, STI={green:'check',yellow:'alert',red:'alert',gray:'shield'};
const chip=s=>`<span class="chip ${s}">${ic(STI[s],14)}${STN[s]}</span>`;
/* светофор: фақат мос чироқ ёнади */
const LAMP=[['green','Меъёр'],['yellow','Эътибор'],['red','Хавф']];
const lamps=s=>`<div class="lamps" role="img" aria-label="Ҳолат: ${(LAMP.find(l=>l[0]===s)||[0,'Маълумот етарли эмас'])[1]}">${LAMP.map(([c,t])=>`<span class="lamp ${c} ${c===s?'on':''}"><i></i>${t}</span>`).join('')}</div>`;
/* умумий ҳолат: охирги ўлчовлар ичидаги энг оғири */
function overall(){const g=last('glucose'),b=last('bp'),w=last('waist'),l=[];
  if(g)l.push({n:'Глюкоза',e:mstat(g),m:g});if(b)l.push({n:'Қон босими',e:mstat(b),m:b});
  if(S.profile.h&&S.profile.w)l.push({n:'Вазн меъёри',e:evalBmi(S.profile.h,S.profile.w)});if(w||S.profile.waist)l.push({n:'Бел айланаси',e:evalWaist(w?w.v:S.profile.waist)});
  const s=['red','yellow','green'].find(c=>l.some(x=>x.e.status===c))||'gray';return{s,l:l.filter(x=>x.e.status===s).sort((a,b)=>!!b.e.urgent-!!a.e.urgent)}}
/* фаоллик. ккал/дақ = MET × 3.5 × вазн / 200. Машқ 2.5 MET (2024 Adult Compendium, 02140).
   Сенсор қадамлари ўлчанган суръат ва вақтдан, қўлда ёзилгани 100 қадам/дақ (3 MET) деб ҳисобланади */
const kpm=met=>met*3.5*(S.profile.w||70)/200, KMIN=()=>kpm(2.5);
const stepK=n=>n/100*kpm(walkMET(100));
const walkK=(n,w)=>!w||!w.s?stepK(n):n<w.s?w.kc*n/w.s:w.kc+stepK(n-w.s);
const burn=(steps,sec,w)=>Math.round(walkK(steps,w)+sec/60*KMIN());
const kmOf=steps=>(steps*(S.profile.h||165)*.415/100000).toFixed(2).replace('.',',');
const dur=s=>s<60?`${s} сония`:s%60?`${Math.floor(s/60)} дақ ${s%60} сония`:`${s/60} дақиқа`;
const exSec=d=>S.ex.filter(e=>e.d===d).reduce((a,e)=>a+e.sec,0);
const dayScore=(steps,sec,kc)=>{const G=S.goal,p=[steps/G.steps,sec/60/G.min,kc/burn(G.steps,G.min*60)];return Math.round(p.reduce((a,x)=>a+Math.min(1,x),0)/3*100)};
const days=()=>Array.from({length:7},(_,i)=>{const d=dshift(TODAY,i-6),now=i===6,h=now?{s:S.steps,w:S.walk}:S.hist[d]||{s:0},sec=exSec(d),kcal=burn(h.s,sec,h.w);return{d,steps:h.s,sec,kcal,p:dayScore(h.s,sec,kcal),now}});
const MONF=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const todayL=()=>`Бугун, ${+TODAY.slice(8)} ${MONF[+TODAY.slice(5,7)-1]}`;
/* реал вақтда янгиланадиган қийматлар: draw() кутмасдан paint() ёзади */
const LIVE={steps:()=>num(S.steps),kcal:()=>'~'+num(burn(S.steps,exSec(TODAY),S.walk)),km:()=>'~'+kmOf(S.steps),eat:()=>'~'+num(eaten()),min:()=>String(Math.floor(S.walk.sec/60)),cad:()=>PD.on&&PD.cad?String(Math.round(PD.cad)):'—',bpm:()=>BL.bpm?String(BL.bpm):'—'};
const lv=(k,c='')=>`<b class="notr ${c}" data-live="${k}">${LIVE[k]()}</b>`;
const src=()=>S.walk.s?'Қадам • телефон сенсори':S.man?'Қадам • қўлда киритилган':S.demo?'Қадамлар • намуна':'Ҳали қадам саналмаган';
const stars=p=>{const n=p?Math.max(1,Math.round(p/20)):0;return`<span class="stars" role="img" aria-label="${n} / 5">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`};
const row=o=>`<button class="row"${act(o)}${o.pressed!=null?` aria-pressed="${!!o.pressed}"`:''}>${o.i?`<span class="ib ${o.tone||''}">${ic(o.i,24)}</span>`:''}<span class="tx"><b>${o.t}</b>${o.s!=null?`<small>${o.s}</small>`:''}${o.x||''}</span>${o.ok?ic('check',21,'ok'):ic('next',21)}</button>`;
const tgl=o=>`<button class="row" role="switch" aria-checked="${!!o.on}"${act(o)}>${o.i?`<span class="ib">${ic(o.i,24)}</span>`:''}<span class="tx"><b>${o.t}</b><small>${o.s||''}</small></span><span class="tgl"></span></button>`;
const btn=(t,o={})=>`<button class="btn ${o.k||'p'} ${o.c||''}"${act(o)}${o.dis?' disabled':''}>${o.i?ic(o.i,21):''}${t}</button>`;
const btns=(...b)=>`<div class="btns">${b.join('')}</div>`;
const info=(t,x,k='',i='shield')=>`<div class="info ${k}"><b>${ic(i,21)}<span>${t}</span></b>${x}</div>`;
const fld=(l,id,v,o={})=>`<label class="fld"><span>${l}</span>${o.opts?`<select id="${id}">${o.opts.map(x=>{const[a,b]=Array.isArray(x)?x:[x,x];return`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`}).join('')}</select>`:`<input id="${id}" value="${esc(v)}" type="${o.type==='time'?'text':o.type||'text'}"${o.type==='time'?' class="tin" inputmode="numeric" maxlength="5"':''} autocomplete="off"${o.im?` inputmode="${o.im}"`:''}${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.max?` maxlength="${o.max}"`:''}>`}</label>`;
const sec=(t,r='')=>`<h2 class="sec"><span>${t}</span>${r}</h2>`;
/* асосий нарсалар кўриниб туради, қолгани битта тугма ортида */
const more=(k,h)=>(T.mo[k]?h:'')+btn(T.mo[k]?'Камроқ кўрсатиш':'Яна кўрсатиш',{k:'s',act:'more',arg:k});
const bar=p=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
const num=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0');
const DISC='Ушбу илова тиббий ташхис қўймайди ва шифокор рецепти ўрнини босмайди. У соғлом турмуш тарзига риоя қилиш ва кўрсаткичларни кузатиб бориш учун ёрдамчи воситадир.';
const LOGO=`<span class="lg">${ic('heart',24)}</span>`;
const ORB=s=>`<svg class="orb" width="${s}" height="${s}" viewBox="0 0 120 120" aria-hidden="true"><circle cx="64" cy="60" r="52" fill="#2A7655" opacity=".75"/><circle cx="64" cy="60" r="28" fill="#A3D08F"/><circle cx="15" cy="92" r="8" fill="#DDF0B0"/><path d="M55 69c-2-14 5-20 19-20 1 14-5 21-16 18M54 72c2-8 7-12 12-15" fill="none" stroke="#0E4B35" stroke-width="2.200" stroke-linecap="round"/></svg>`;
/* чизиқли график: ser=[{c,p:[[кун,қиймат]]}] */
function chart(ser,lo,hi,days,W=322,H=150,dec=1){
  const L=34,R=8,Tt=10,B=24,x0=dt(TODAY)-(days-1)*DAY,X=d=>L+(dt(d)-x0)/((days-1)*DAY)*(W-L-R),Y=v=>Tt+(hi-v)/(hi-lo)*(H-Tt-B);
  let g='';for(let i=0;i<4;i++){const v=hi-(hi-lo)*i/3,y=Y(v);g+=`<path d="M${L} ${y}H${W-R}" stroke="var(--line)"/><text x="${L-6}" y="${y+4}" text-anchor="end">${+v.toFixed(dec)}</text>`}
  const step=days<=7?1:days<=30?7:22;for(let i=days-1;i>=0;i-=step){const d=dshift(TODAY,-i);g+=`<text x="${X(d)}" y="${H-5}" text-anchor="middle">${days<=7?+d.slice(8):+d.slice(8)+'.'+d.slice(5,7)}</text>`}
  for(const s of ser){g+=`<polyline points="${s.p.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2.200"/>`+s.p.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.600" fill="${s.c}" stroke="var(--card)"><title>${dshort(p[0])}: ${p[1]}</title></circle>`).join('')}
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="График" style="font:11px Inter,'Segoe UI',sans-serif;fill:var(--mut);overflow:visible">${g}</svg>`;
}
const daily=(t,n,k='v')=>{const o={};within(t,n).forEach(m=>o[m.d]=m.bl?Math.round(m.bl.s/m.bl.n):m[k]);return Object.entries(o)};
function gChart(n,W,H){const p=daily('glucose',n);if(!p.length)return'<p class="sub" style="margin:0">Ҳали ўлчов йўқ</p>';const v=p.map(x=>x[1]);let a=Math.floor(Math.min(...v)),b=Math.ceil(Math.max(...v));if(a===b)b++;return chart([{c:'var(--p)',p}],a,b,n,W,H)}
const MAN=(c,k,s=180)=>`<svg class="man ${c}" width="${s}" height="${s*1.06}" viewBox="0 0 170 180" aria-hidden="true"><path d="M30 172H140" stroke="${k.g}" stroke-width="2"/><g stroke="${k.b}" stroke-width="11" stroke-linecap="round" fill="none"><path class="a1" d="M70 72 30 90"/><path class="a2" d="M100 72l40 18"/><path class="g1" d="M78 118 58 168"/><path class="g2" d="M92 118l20 50"/></g><rect x="68" y="58" width="34" height="66" rx="15" fill="${k.t}"/><circle class="hd" cx="85" cy="32" r="21" fill="${k.h}"/></svg>`;
const M1={g:'#8fc3a7',b:'var(--p)',t:'var(--p)',h:'#5F9F68'},M2={g:'#2A7655',b:'#DDF0B0',t:'#A3D08F',h:'#DDF0B0'};
const PLATE=s=>{let r=7,g='';const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<110;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*66;g+=`<rect x="${90+Math.cos(a)*d-5}" y="${90+Math.sin(a)*d-2}" width="10" height="4.500" rx="2" fill="${i%11==0?'#9a5b34':i%3?'#C9A35B':'#E0963F'}" transform="rotate(${rnd()*180} ${90+Math.cos(a)*d} ${90+Math.sin(a)*d})"/>`}return`<svg width="${s}" height="${s}" viewBox="0 0 180 180" aria-hidden="true"><circle cx="90" cy="90" r="88" fill="#fff"/><circle cx="90" cy="90" r="76" fill="#EBD9AE"/>${g}</svg>`};
const VEG=s=>{let r=11,g='';const rnd=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<30;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*58;g+=`<rect x="${82+Math.cos(a)*d}" y="${84+Math.sin(a)*d}" width="17" height="12" rx="3" fill="${['#4E8B4F','#E08A4A','#C2574A'][i%3]}"/>`}return`<svg width="${s}" height="${s}" viewBox="0 0 180 180" aria-hidden="true"><circle cx="90" cy="90" r="88" fill="#fff"/><circle cx="90" cy="90" r="76" fill="#CFE0A0"/>${g}</svg>`};

/* ---- кирилл → лотин: экрандаги матн узлари алмаштирилади ---- */
const LM={'а':'a','б':'b','в':'v','г':'g','д':'d','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ч':'ch','ш':'sh','щ':'sh','ъ':'’','ь':'','э':'e','ю':'yu','я':'ya','ё':'yo','ў':'o‘','қ':'q','ғ':'g‘','ҳ':'h','ы':'i','ц':'ts'};
function lat(s){let o='';for(let i=0;i<s.length;i++){const c=s[i],l=c.toLowerCase();let r;
  if(l==='е'){const p=(s[i-1]||' ').toLowerCase();r=/[аеёиоуўэюяъь]/.test(p)||!/[а-яёўқғҳ]/.test(p)?'ye':'e'}else r=LM[l];
  if(r===undefined){o+=c;continue}
  if(c!==l){const nx=s[i+1]||'',up=nx&&nx!==nx.toLowerCase();r=up?r.toUpperCase():r.charAt(0).toUpperCase()+r.slice(1)}o+=r}return o}
/* ---- рус тили: RU луғати (ru.js). Рақамлар # билан алмаштирилган қолиплар ҳам шу луғатда ---- */
const MISS=new Set(), NUM=/\d+(?:[.,:\/ \u00a0]\d+)*/g, CYR=/[а-яёўқғҳ]/i, SEPS=[' • ',' · ',', ',' — ',': ',' / ','. '];
const plural=s=>s.replace(/(\d[\d \u00a0]*(?:[.,]\d+)?)([^\d{]*)\{([^|}]*)\|([^|}]*)\|([^}]*)\}/g,(_,n,m,a,b,c)=>{const v=n.trim(),x=+v.replace(/\D/g,'');const f=/[.,]/.test(v)?b:x%10===1&&x%100!==11?a:x%10>1&&x%10<5&&(x%100<12||x%100>14)?b:c;return n+m+f});
function ruFind(k){if(k in RU)return RU[k];const l=k[0].toLowerCase()+k.slice(1),u=k[0].toUpperCase()+k.slice(1);if(l!==k&&l in RU){const r=RU[l];return r[0].toUpperCase()+r.slice(1)}if(u!==k&&u in RU){const r=RU[u];return r[0].toLowerCase()+r.slice(1)}return null}
function ruPart(s){if(!CYR.test(s))return s;let r=ruFind(s);if(r!=null)return r;const ns=s.match(NUM)||[];if(ns.length){r=ruFind(s.replace(NUM,'#'));if(r!=null){let i=0;return plural(r.replace(/#/g,()=>ns[i++]??''))}}
  const e=s.match(/[.:!?…]+$/);if(e&&s.length>e[0].length){const c=s.slice(0,-e[0].length),ks=[c,c.replace(NUM,'#')];if(ks.some(k=>ruFind(k)!=null))return ruPart(c)+e[0]}
  for(const p of SEPS)if(s.includes(p))return s.split(p).map(x=>x&&ruPart(x)).join(p);MISS.add(s);return s}
const ru=s=>String(s).replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,m,b)=>a+(m?ruPart(m.replace(/\s+/g,' ')):'')+b);
const lng=s=>S.lang==='la'?lat(s):S.lang==='ru'?ru(s):s;
/* аслий матн сақланади: тил алмашганда қайта ўгирилади */
function applyLang(root){const one=(o,k,get,set)=>{const st=o._l||(o._l={}),v=get();const src=st[k]&&st[k][1]===v?st[k][0]:v,t=lng(src);st[k]=[src,t];if(t!==v)set(t)};
  const w=document.createTreeWalker(root,4);let n;while(n=w.nextNode()){const x=n;if(CYR.test(x.nodeValue)||x._l)if(!x.parentElement.closest('.notr'))one(x,'t',()=>x.nodeValue,v=>x.nodeValue=v)}
  [root,...$$('[placeholder],[aria-label]',root)].forEach(e=>['placeholder','aria-label'].forEach(a=>{if(e.hasAttribute&&e.hasAttribute(a)&&!e.closest('.notr'))one(e,a,()=>e.getAttribute(a),v=>e.setAttribute(a,v))}))}
