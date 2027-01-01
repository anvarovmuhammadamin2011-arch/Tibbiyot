/* Экранлар: 07. Видео, кунлик режа, касалликлар, сабзавот, янгиликлар, ҳафталик натижа, шифокор варағи.
   Матнлар shared/content'да [кирилл, русча] жуфт бўлиб туради: tr() керакли тилини олади */
const tx=p=>{const[c,r]=Array.isArray(p)?p:[p.cy,p.ru];return S.lang==='ru'&&r?r:S.lang==='la'?lat(c||r||''):c||r||''};
const tr=p=>`<span class="notr">${esc(tx(p))}</span>`;
/* шифокор белгиси: админ киритган исм ва сана, фақат айнан шу матн учун */
const seal=(x,no='Матн қоралама, шифокор текширувидан ўтмаган.')=>x?.ok?`<p style="font-size:15px;color:var(--p);display:flex;gap:7px;align-items:center">${ic('check',17)}<span>Шифокор текширган: ${tr([x.ok.name])}, ${ddot(x.ok.date)}</span></p>`:`<p style="font-size:14.5px;color:var(--mut)">${no}</p>`;

const baseText=()=>{const o={};DIS.items.filter(x=>!x.sos).forEach(x=>o['dis:'+x.id]={n:x.t[0],v:Object.fromEntries(SPEC.dis.map(([f])=>[f,x[f]]))});
 o.plan={n:'Кунлик режа ишлари',v:Object.fromEntries(Object.entries(PLANS.tasks).flatMap(([k,x])=>[[k+'_t',x.t],[k+'_s',x.s]]))};VEGS.items.forEach(x=>o['veg:'+x.id]={n:x.t[0],v:{t:x.t,how:x.how}});
 RECIPES.forEach(x=>{const r=rec(x.slug);o['rec:'+x.slug]={n:r.t,v:{ing:[r.ing,ru(r.ing)],st:r.st.map(s=>[s,ru(s)])}}});return o};
/* ---- админ матнлари: аслий матн устига қўйилади, бир майдони бузуқ бўлса ёзув бутунлай олинмайди ---- */
const ORIG=structuredClone({d:DIS.items,p:PLANS.tasks,v:VEGS.items});PLANS.ok=null;
function applyTexts(T){const g=k=>T[k]&&okText(k,T[k].v)?T[k]:null;
 DIS.items.forEach((x,i)=>{const e=g('dis:'+x.id);SPEC.dis.forEach(([f])=>x[f]=(e?e.v:ORIG.d[i])[f]);x.ok=e?.doc||null});
 VEGS.items.forEach((x,i)=>{const e=g('veg:'+x.id);SPEC.veg.forEach(([f])=>x[f]=(e?e.v:ORIG.v[i])[f]);x.ok=e?.doc||null});
 const p=g('plan');PLANS.ok=p?.doc||null;Object.entries(PLANS.tasks).forEach(([k,x])=>['t','s'].forEach(f=>x[f]=p?p.v[k+'_'+f]:ORIG.p[k][f]));
 RECIPES.forEach(x=>{const e=g('rec:'+x.slug),w=s=>s.trim().replace(/\s+/g,' ');x.ok=e?.doc||null;x.over=e&&{ing:w(e.v.ing[0]),st:e.v.st.map(s=>w(s[0]))};if(e)[e.v.ing,...e.v.st].forEach(([c,r])=>{if(r)RU[w(c)]=r})})}

/* ---- админ қўшган маълумот: фақат ўқилади, охирги нусхаси телефонда туради ---- */
let NEWS={items:[],videos:[],off:[],shops:[],texts:{},app:null};
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'', two=(o,n)=>({cy:str(o?.cy,n),ru:str(o?.ru,n)}), YT=/^[\w-]{11}$/, ISO=/^\d{4}-\d\d-\d\d$/;
const NT={news:['bell','','Янгилик'],weather:['sun','or','Об-ҳаво'],advice:['heart','','Маслаҳат'],warn:['alert','red','Огоҳлантириш'],veg:['leaf','','Сабзавот']};
function cleanNews(j){const a=v=>Array.isArray(v)?v.slice(0,200):[];return{
  items:a(j?.items).map(x=>({id:str(x?.id,40),type:Object.hasOwn(NT,x?.type)?x.type:'news',t:two(x?.t,120),b:two(x?.b,2000),from:ISO.test(x?.from)?x.from:'',to:ISO.test(x?.to)?x.to:''})).filter(x=>x.id&&(x.t.cy||x.t.ru)),
  videos:a(j?.videos).map(x=>({id:str(x?.id,11),s:VIDEOS.sections.some(s=>s.id===x?.s)?x.s:'life',l:['ru','en'].includes(x?.l)?x.l:'uz',min:Math.min(600,Math.max(0,Math.round(+x?.min)||0)),by:str(x?.by,60),t:two(x?.t,120)})).filter(x=>YT.test(x.id)&&(x.t.cy||x.t.ru)),
  off:a(j?.off).filter(x=>YT.test(x)),
  shops:a(j?.shops).slice(0,50).map(x=>({id:str(x?.id,40),t:two(x?.t,80),b:two(x?.b,400),area:two(x?.area,120),tel:TEL.test(x?.tel)?x.tel:'',tg:TG.test(x?.tg)?x.tg:''})).filter(x=>x.id&&(x.t.cy||x.t.ru)&&(x.tel||x.tg)),
  texts:Object.fromEntries(Object.entries(j?.texts&&typeof j.texts==='object'?j.texts:{}).slice(0,150).filter(([k,x])=>okText(k,x?.v)).map(([k,x])=>[k,{v:x.v,doc:str(x.doc?.name,80)&&ISO.test(x.doc.date)?{name:str(x.doc.name,80),date:x.doc.date}:null}])),
  app:VER.test(j?.app?.name)&&APKURL.test(j.app.url)?{name:j.app.name,url:j.app.url,b:two(j.app.b,600)}:null}}
try{NEWS=cleanNews(JSON.parse(localStorage.getItem('soglom-news')));applyTexts(NEWS.texts)}catch{}
window.onNews=(code,text)=>{if(code!==200)return;let n;try{n=cleanNews(JSON.parse(text))}catch{return}const s=JSON.stringify(n);if(s===JSON.stringify(NEWS))return;NEWS=n;applyTexts(n.texts);try{localStorage.setItem('soglom-news',s)}catch{}if(['home','food','pp','news','videos','veglist','vegitem','diseases','disease','plan','recipe'].includes(cur)&&!$('#ov'))draw(1)};
let newsAt=0;function loadNews(){if(Date.now()-newsAt<3e5)return;newsAt=Date.now();if(APP)return N.news();if(/^https?:$/.test(location.protocol))fetch('/api/content').then(r=>r.ok&&/json/.test(r.headers.get('content-type')||'')?r.text().then(t=>onNews(200,t)):0).catch(()=>{})}
const live1=x=>(!x.from||x.from<=TODAY)&&(!x.to||x.to>=TODAY);
/* янги APK: фақат телефон иловасида, ўзидан янгироқ бўлса */
const newVer=()=>APP&&NEWS.app&&VER.test(N.version())&&newer(NEWS.app.name,N.version())?NEWS.app:null;
const verRow=()=>{const v=newVer();return v?row({i:'share',t:`Янги версия: ${v.name}`,s:'Юклаб олиш учун босинг',act:'ver'}):''};
const newsList=()=>NEWS.items.filter(x=>x.type!=='veg'&&live1(x)).sort((a,b)=>(b.type==='warn')-(a.type==='warn')||b.from.localeCompare(a.from));
const nrow=x=>row({i:NT[x.type][0],tone:NT[x.type][1],t:tr(x.t),s:`${NT[x.type][2]}${x.from?` • ${ddot(x.from)}`:''}`,act:'news',arg:x.id});
def('news','Янгиликлар','home','home',()=>newsList().map(nrow).join('')||info('Ҳозирча янгилик йўқ','Янги хабар чиқса, шу ерда кўринади. Кўриш учун интернет керак.','','bell'),{s:'Илова жамоасидан'});

/* ---- видео ---- */
const videos=()=>[...NEWS.videos.map(x=>({...VIDEOS.items.find(v=>v.id===x.id),...x})),...VIDEOS.items.filter(v=>!NEWS.videos.some(x=>x.id===v.id))].filter(v=>!NEWS.off.includes(v.id)).sort((a,b)=>(b.l===(S.lang==='ru'?'ru':'uz'))-(a.l===(S.lang==='ru'?'ru':'uz')));
/* видео қатори: YouTube'даги ҳақиқий расми билан. Интернет бўлмаса, ўрнида тугма белгиси қолади */
const VL={uz:'ўзбек тилида',ru:'рус тилида',en:'инглиз тилида, кўриб бажарилади'};
const seen=n=>n>=1?`${num(Math.round(n))} млн марта кўрилган`:n?`${num(Math.round(n*1000))} минг марта кўрилган`:'';
const vrow=v=>`<button class="row vrow" data-act="video" data-arg="${v.id}"><span class="yt">${ic('play',24)}<img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" width="320" height="180" loading="lazy" referrerpolicy="no-referrer"><em>${ic('play',18)}</em></span><span class="tx"><b>${tr(v.t)}</b><small>${[v.by&&`<span class="notr">${esc(v.by)}</span>`,v.min&&`${v.min} дақиқа`].filter(Boolean).join(' • ')}</small><small>${[VL[v.l],seen(v.n)].filter(Boolean).join(' • ')}</small></span></button>`;
document.addEventListener('error',e=>{if(e.target.matches?.('.yt img'))e.target.remove()},true);
/* машқ видеолари: ўзбекчаси олдинда, қолгани кўп кўрилгани бўйича */
const gymVids=k=>videos().filter(v=>v.s==='gym'&&(v.g||'morn')===k).sort((a,b)=>(b.l==='uz')-(a.l==='uz')||(b.n||0)-(a.n||0));
/* видео бутун экранни эгаллайди. iPhone'да плеернинг ўзи тўлиқ экранга ўтади. Қора ойна ёпилса, видео ҳам тўхтайди */
const vidClose=()=>{const d=$('#vfs');if(!d)return false;d.remove();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});return true};
function vidFull(id,t){vidClose();const d=document.createElement('div');d.id='vfs';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',t);
 d.innerHTML=`<button data-act="vidClose" aria-label="${lng('Ёпиш')}">${ic('x',28)}</button><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=${/iPhone/.test(navigator.userAgent)?0:1}&autoplay=1&fs=0" title="${esc(t)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
 document.body.append(d);d.querySelector('button').focus({preventScroll:true});let f=0;d.onfullscreenchange=()=>{if(document.fullscreenElement)f=1;else if(f)vidClose()};
 Promise.resolve(d.requestFullscreen?.({navigationUI:'hide'})).then(()=>document.fullscreenElement&&screen.orientation?.lock?.('landscape')).catch(()=>{})}
const YTI=()=>info('Видео YouTube’дан','Интернет керак. YouTube кўришларни ўз қоидаси бўйича ҳисобга олади ва реклама кўрсатиши мумкин.','','globe');
/* юрак оғриғи ёки ҳомиладорликда машқ видеоси ўз-ўзидан таклиф қилинмайди */
const angina=()=>!!S.dz?.sy?.includes('angina')&&dt(TODAY)-dt(S.dz.d)<30*DAY;
const noEx=()=>S.profile.preg||angina()||planState().k==='sos';
/* профилдаги маълумотга қараб саралаш: ёш, ТВИ, охирги ўлчовлар, шифокор буюрган стол. Чегаралар medical_rules'дан */
function vidMe(){const p=S.profile,age=YR()-p.year,E=evals(),bad=k=>E.some(x=>x.k===k&&(x.e.status==='red'||x.e.status==='yellow')),no=noEx(),L=S.lang==='ru'?'ru':'uz',used=new Set(),sec=[],why=[];
 const add=(t,f,n)=>{const v=videos().filter(x=>f(x)&&!used.has(x.id)&&!(no&&['gym','care','weight'].includes(x.s))).sort((a,b)=>(b.l===L)-(a.l===L)||(b.n||0)-(a.n||0)).slice(0,n);v.forEach(x=>used.add(x.id));if(v.length)sec.push({t,v})},g=k=>x=>x.s==='gym'&&x.g===k,is=k=>x=>x.for?.includes(k);
 if(p.year)why.push(`${age} ёш`);if(p.h&&p.w&&!p.preg)why.push(`ТВИ ${String(Math.round(bmiVal(p.h,p.w)*10)/10).replace('.',',')}`);
 if(bad('glucose')||S.diet?.n===9){why.push('қанд назорати');add('Қандли диабет',is('glucose'),3)}
 if(bad('bp')){why.push('босим назорати');add('Қон босими',is('bp'),3)}
 if(!p.preg&&(bad('weight')||S.diet?.n===8)){why.push('вазн назорати');add('Вазнни камайтириш',is('weight'),3)}
 if(age>=50)add('Ёшингизга мос машқлар',g('chair'),3);
 add('Эрталабки бадантарбия',g('morn'),2);add('Уйда юриш',g('walk'),age>=50?2:3);add('Бўйин ва елка',g('neck'),1);add('Чўзилиш',g('stretch'),1);
 if(age<50&&!bad('bp'))add('Сакрашсиз кардио',g('cardio'),1);
 if(no){add('Тўғри овқатланиш',x=>x.s==='food',3);add('Соғлом турмуш',x=>x.s==='life',3)}
 return{sec,why,no,full:!!(p.year&&p.h&&p.w)}}
const VSAFE=()=>info('Ўз суръатингизда бажаринг','Оғриқ, нафас қисиши ёки бош айланиши бўлса, дарҳол тўхтанг.','','shield');
const vidMine=()=>{const m=vidMe();return`${m.full?info('Сизга мослаб сараланди',m.why.join(' • '),'','user'):info('Профилни тўлдиринг','Ёш, бўй ва вазн киритилса, видеолар ўзи сараланади.','w','user')+btn('Маълумотни киритиш',{go:S.profile.year?'bodysetup':'setup'})}${m.no?info('Аввал шифокор','Ҳолатингизда машқни фақат шифокор рухсатидан кейин бошланг.','r','alert'):VSAFE()}${m.sec.map(s=>sec(s.t)+s.v.map(vrow).join('')).join('')}${btn('Ҳамма видеолар',{k:'f',i:'play',act:'vsec',arg:'gym'})}${YTI()}<p style="font-size:14.5px;color:var(--mut)">Видеолар очиқ манбадан танланган, мазмуни шифокор текширувидан ўтмаган.</p>`};
def('videos','Видеолар','activity','activity',()=>{if(!T.vs)return vidMine();const s=T.vs,l=videos().filter(v=>v.s===s),K=DIS.kinds,hide=noEx()&&(s==='care'||s==='weight'||s==='gym');
 return`<div class="chips wh" style="flex-wrap:wrap"><button data-act="vsec" data-arg="">Сиз учун</button>${VIDEOS.sections.map(x=>`<button class="${s===x.id?'on':''}" aria-pressed="${s===x.id}" data-act="vsec" data-arg="${x.id}">${tr(x.t)}</button>`).join('')}</div>
 ${hide?info('Аввал шифокор','Ҳолатингизда машқни фақат шифокор рухсатидан кейин бошланг.','r','alert'):s==='gym'?VSAFE()+Object.keys(VIDEOS.kinds).map(k=>{const m=gymVids(k);return m.length?sec(tr(VIDEOS.kinds[k]))+m.map(vrow).join(''):''}).join(''):s==='care'?info('Машқ даволашни алмаштирмайди','Аввал шифокордан сўранг. Оғриқ, нафас қисиши ёки бош айланиши бўлса, дарҳол тўхтанг.','w','alert')+Object.keys(K).map(k=>{const m=l.filter(v=>(v.k||'light')===k);return m.length?sec(tr(K[k]))+m.map(vrow).join(''):''}).join(''):l.map(vrow).join('')}
 ${YTI()}<p style="font-size:14.5px;color:var(--mut)">Видеолар очиқ манбадан танланган, мазмуни шифокор текширувидан ўтмаган.</p>`},{s:'Соғлом ҳаёт бўйича дарслар'});

/* ---- қизил ва сариқ учун 7 кунлик режа. Чегаралар medical_rules'дан, бу ерда янгиси йўқ ---- */
const evals=()=>{const g=last('glucose'),b=last('bp'),w=last('waist'),p=S.profile,l=[];if(g)l.push({k:'glucose',n:'Глюкоза',e:mstat(g),m:g});if(b)l.push({k:'bp',n:'Қон босими',e:mstat(b),m:b});if(p.h&&p.w)l.push({k:'weight',n:'ТВИ',e:evalBmi(p.h,p.w)});if(w||p.waist)l.push({k:'weight',n:'Бел айланаси',e:evalWaist(w?w.v:p.waist)});return l};
function planState(){const M=RULES.messages,all=evals(),l=all.filter(x=>x.e.status==='red'||x.e.status==='yellow'),sos=l.filter(x=>x.e.urgent||x.e.msg===M.glucose_low);
 if(sos.length)return{k:'sos',l:sos};if(S.profile.preg)return{k:'preg',l};
 const low=l.filter(x=>x.e.msg===M.bp_low||x.e.msg===M.bmi_low),kinds=[...new Set(l.filter(x=>!low.includes(x)).map(x=>x.k))];
 if(!l.length&&!S.rp)return{k:all.some(x=>x.e.status==='green')?'ok':'none',l};
 if(low.length&&!kinds.length)return{k:'low',l:low};
 return{k:'plan',lv:low.length||l.some(x=>x.e.status==='red')?'red':'yellow',kinds,l}}
const walkMin=(h)=>h?.w?.s?h.w.sec/60:(h?.s||0)/100;
const planBase=()=>{const W=PLANS.walk,a=Array.from({length:7},(_,i)=>walkMin(S.hist[dshift(TODAY,-i-1)])).filter(x=>x>0),m=a.length?a.reduce((x,y)=>x+y,0)/a.length:0;return Math.max(W.min,Math.floor(m/5)*5)};
const planDay=()=>S.rp?Math.round((dt(TODAY)-dt(S.rp.start))/DAY)+1:0;
const planWalk=(lv,day,base)=>{const W=PLANS.walk;return lv==='red'?base:Math.max(base,Math.min(W.cap,base+W.step*Math.floor((day-1)/W.every)))};
const planIds=(st,day)=>[...new Set([...(st.lv==='red'||angina()?['doc']:[]),...st.kinds.flatMap(k=>PLANS.kinds[k]),...PLANS.common,...(st.lv==='yellow'&&PLANS.strengthDays.includes(day)?['strength']:[])])].filter(id=>!angina()||(id!=='walk'&&id!=='strength'));
const slept=d=>S.sl[d]?.m||0;
function planToday(st=planState()){if(st.k!=='plan'||!S.rp)return[];const day=planDay();if(day>PLANS.days)return[];const n=planWalk(st.lv,day,S.rp.base),D=S.rp.done[TODAY]||{};
 const auto={bp:()=>last('bp')?.d===TODAY,glucose:()=>last('glucose')?.d===TODAY,walk:()=>walkMin({s:S.steps,w:S.walk})>=n,ex:()=>exSec(TODAY)>0,veg:()=>S.veg,sleep:()=>slept(TODAY)>=420,meal:()=>S.meals.length>0};
 const l=planIds(st,day).map(id=>{const t=PLANS.tasks[id];return{id,...t,t:t.t.map(x=>x.replace('{n}',n)),ok:id==='doc'?!!S.rp.doc:!!D[id]||!!(t.auto&&auto[t.auto]()),self:!!(t.auto&&auto[t.auto]())}});
 S.rp.log[TODAY]=[l.filter(x=>x.ok).length,l.length];return l}
const planPct=()=>{const v=Object.values(S.rp?.log||{}),t=v.reduce((a,x)=>a+x[1],0);return t?Math.round(v.reduce((a,x)=>a+x[0],0)/t*100):0};
TK.plan=()=>{const l=planToday(),n=l.filter(x=>x.ok).length;return{i:'cal',ok:n===l.length,t:'Бугунги режани бажаринг',s:`${n} / ${l.length} иш бажарилди`,p:n/l.length*100,go:'plan'}};
const sosCard=l=>`<div class="info r" style="padding:20px 18px">${ic('alert',36)}<div style="font-size:23px;font-weight:700;margin:12px 0 6px">Аввал ёрдам, кейин режа</div>${l.map(x=>`<p style="font-size:17px;margin-top:6px"><strong>${x.n}${x.m?`: ${mval(x.m)} ${UNIT[x.m.type]}`:''}</strong><br>${x.e.msg}</p>`).join('')}</div>`;
def('plan','Кунлик режа','home','home',()=>{const st=planState(),d=planDay();
 if(st.k==='sos')return`${sosCard(st.l)}${info('Ҳозир машқ қилманг','Кўрсаткич меъёрга қайтгунча ва шифокор рухсатисиз машқ бошламанг.','w','alert')}${btns(btn('103 — шошилинч алоқа',{k:'d',i:'phone',go:'emergency'}),btn('Поликлиника билан алоқа',{i:'phone',go:'clinic'}),btn('Қайта ўлчаш',{k:'s',go:'measure'}))}`;
 if(st.k==='preg')return info('Режани шифокор тузади',RULES.messages.pregnancy+'. Ҳомиладорликда илова машқ ва овқат режасини бермайди.','w')+btn('Поликлиника билан алоқа',{i:'phone',go:'clinic'})+row({i:'doc',t:'Шифокорга саволлар',s:'Қабулга тайёрланинг',go:'docsheet'});
 if(st.k==='low')return st.l.map(x=>info(x.n,x.e.msg,'w','alert')).join('')+btns(btn('Поликлиника билан алоқа',{i:'phone',go:'clinic'}),btn('Қайта ўлчаш',{k:'s',go:'measure'}));
 if(st.k==='none')return info('Аввал ўлчанг','Режа қанд, босим ёки вазн натижасига қараб тузилади.','','chart')+btn('Кўрсаткич қўшиш',{i:'plus',go:'measure'});
 if(st.k==='ok')return info('Ҳамма кўрсаткич меъёрда','Ҳозир махсус режа керак эмас. Кунлик одатларни давом эттиринг.','','check')+btn('Менинг мақсадим',{i:'star',go:'goal'});
 const why=st.l.length?`<div class="card">${lamps(st.lv)}<p class="why">${st.l.map(x=>x.n).filter((x,i,a)=>a.indexOf(x)===i).join(', ')}</p></div>`:'';
 if(!S.rp)return`${why}${info(st.lv==='red'?'Режа шифокорни алмаштирмайди':'Бугундан бошлаймиз',st.lv==='red'?'Биринчи иш қабулга ёзилиш. Унгача фақат енгил ишлар берилади.':'7 кун давомида ҳар куни бир нечта оддий иш.',st.lv==='red'?'w':'',st.lv==='red'?'alert':'cal')}${sec('1-кун ишлари')}${planIds(st,1).map(id=>{const t=PLANS.tasks[id];return`<div class="row"><span class="ib">${ic(t.i,23)}</span><span class="tx"><b>${tr(t.t.map(x=>x.replace('{n}',planWalk(st.lv,1,planBase()))))}</b><small>${tr(t.s)}</small></span></div>`}).join('')}${btn('Бугундан бошлаш',{i:'play',act:'planAsk'})}${seal(PLANS)}`;
 if(d>PLANS.days)return`<div class="hero"><span class="l">7 кун якунланди</span><div class="big">${planPct()}%</div>${stars(planPct())}<p style="margin-top:7px">режа бажарилди</p>${ORB(110)}</div>${why}${btns(btn('Янги ҳафтани бошлаш',{i:'play',act:'planAsk'}),btn('Ҳафталик натижа',{k:'f',i:'chart',go:'weekres'}),btn('Режани ёпиш',{k:'s',act:'planStop'}))}`;
 const l=planToday(st),n=l.filter(x=>x.ok).length,vk=st.kinds.map(k=>k),vs=videos().filter(v=>YT.test(v.id)&&(v.for||[]).some(f=>vk.includes(f))&&(st.lv!=='red'||v.s!=='care')).slice(0,3);
 return`<div class="hero"><span class="l">${d}-кун / ${PLANS.days}</span><div class="big">${n} / ${l.length}</div><p>${n===l.length?'Бугунги режа бажарилди':'Бугунги ишлар'}</p>${ORB(110)}</div>
 <div class="days">${Array.from({length:PLANS.days},(_,i)=>{const k=dshift(S.rp.start,i),g=S.rp.log[k];return`<div class="${g&&g[0]===g[1]?'on':''} ${i===d-1?'now':''}">${i+1}<i>${g&&g[0]===g[1]?ic('check',14):''}</i></div>`}).join('')}</div>
 ${l.map(x=>`<div class="row" style="padding:0;gap:0"><button class="ib" style="margin-left:12px" data-act="planTick" data-arg="${x.id}" aria-pressed="${x.ok}" aria-label="${x.ok?'Бажарилди':'Белгилаш'}">${ic(x.i,23)}${x.ok?`<i>${ic('check',11)}</i>`:''}</button><button data-go="${x.go}" style="flex:1;display:flex;align-items:center;gap:10px;padding:11px 12px;text-align:left"><span class="tx"><b>${tr(x.t)}</b><small>${tr(x.s)}</small></span>${ic('next',21)}</button></div>`).join('')}
 ${vs.length?sec('Фойдали видеолар')+vs.map(vrow).join(''):''}${why}${info('Қачон тўхтатиш керак?','Кўкрак оғриғи, нафас қисиши ёки бош айланиши бўлса, машқни тўхтатинг ва 103 га қўнғироқ қилинг.','w','alert')}${btns(btn('Шифокорга саволлар',{k:'f',i:'doc',go:'docsheet'}),btn('Режани ёпиш',{k:'s',act:'planStop'}))}${seal(PLANS)}`},{s:'Натижангизга қараб тузилади'});

/* ---- касалликлар ---- */
const dis=id=>DIS.items.find(x=>x.id===id), DSYM=Object.keys(DIS.sym);
def('diseases','Касалликлар','health','health',()=>`${btn('Белгиларим бўйича текшириш',{i:'search',act:'dNew'})}${DIS.items.map(x=>row({i:x.i,tone:x.sos?'red':'',t:tr(x.t),s:tr(x.doc),act:'dis',arg:x.id})).join('')}${info('Ташхисни шифокор қўяди','Бу ерда белгилар, керакли таҳлил ва кунлик одатлар ёзилган. Дори кўрсатилмайди.')}${DIS.items.every(x=>x.ok||x.sos)?'':'<p style="font-size:14.5px;color:var(--mut)">Шифокор текширган матнларда унинг исми ёзилган, қолганлари қоралама.</p>'}`,{s:'Белгилари ва кунлик одатлар'});
def('disease','Касаллик','health','diseases',()=>{const x=dis(T.dis)||DIS.items[0],H=S.hd.d===TODAY?S.hd:{},v=x.noex||noEx()?[]:videos().filter(v=>v.k===x.k&&x.k);
 return`<div class="info ${x.sos?'r':''}" style="padding:17px 16px;font-size:17px">${tr(x.a)}</div>${x.sos?btn('103 — шошилинч алоқа',{k:'d',i:'phone',go:'emergency'}):''}
 ${sec('Биринчи белгилари')}<div class="card"><ul style="margin:0;padding-left:20px;display:grid;gap:7px;font-size:17px">${(x.sos?DIS.red.filter(r=>['face','arm','speech','vision'].includes(r.id)).map(r=>r.t):x.sym.map(s=>DIS.sym[s])).map(s=>`<li>${tr(s)}</li>`).join('')||''}</ul></div>
 ${sec('Нимани текшириш керак?')}<div class="card"><p style="font-size:17px">${tr(x.test)}</p><p style="margin-top:10px;font-size:16px;color:var(--txt2)"><strong>${tr(x.doc)}</strong></p></div>
 ${sec('Кунлик одатлар')}${x.hab.map((h,i)=>`<button class="row" aria-pressed="${!!H[x.id+i]}" data-act="dHab" data-arg="${x.id}|${i}"><span class="ib">${ic(H[x.id+i]?'check':'plus',22)}</span><span class="tx"><b>${tr(h)}</b><small>${H[x.id+i]?'Бугун бажарилди':'Бажарсангиз, белгиланг'}</small></span></button>`).join('')}
 ${x.noex?info('Машқ фақат рухсат билан','Бу ҳолатда машқни шифокор белгилайди.','w','alert'):v.length?sec('Машқлар')+v.map(vrow).join(''):''}
 ${btns(btn('Белгиларим бўйича текшириш',{k:'f',i:'search',act:'dNew'}),btn('Шифокорга саволлар',{k:'s',i:'doc',go:'docsheet'}))}<p style="font-size:14.5px;color:var(--mut)">Манба: <span class="notr">${esc(new URL(x.src).hostname.replace('www.',''))}</span></p>${seal(x)}`},{get t(){return tr((dis(T.dis)||DIS.items[0]).t)}});
/* 1-қадам: хавфли белгилар шу телефонда текширилади, AI кутилмайди */
def('dred','Аввал хавфли белгилар','health','diseases',()=>`${DIS.red.map(x=>row({i:'alert',tone:'red',t:tr(x.t),act:'dRed',arg:x.id})).join('')}${btn('Ҳеч бири йўқ',{act:'dNoRed'})}`,{s:'Ҳозир шулардан бири борми? Бўлса, босинг.'});
def('dsym','Белгиларни белгиланг','health','dred',()=>`<div class="pick" style="grid-template-columns:1fr">${DSYM.map(k=>`<button class="${T.dsy?.includes(k)?'on':''}" aria-pressed="${!!T.dsy?.includes(k)}" data-act="dSym" data-arg="${k}">${ic(T.dsy?.includes(k)?'check':'plus',19)}${tr(DIS.sym[k])}</button>`).join('')}</div>${T.dBusy?`<div class="card" style="display:flex;gap:12px;align-items:center"><span class="spin">${ic('sync',24)}</span>AI таҳлил қиляпти...</div>`:btn('Натижани кўриш',{act:'dGo',dis:!T.dsy?.length})}`,{s:'Охирги ҳафталарда безовта қилганлари'});
const LK={high:'Кўпроқ ўхшайди',medium:'Ўхшаши мумкин',low:'Камроқ ўхшайди'};
def('dresult','Нимага ўхшайди?','health','dsym',()=>{const r=S.dz;if(!r)return info('Ҳали текширилмаган','Белгиларни белгилаб чиқинг.')+btn('Белгиларим бўйича текшириш',{act:'dNew'});
 return`${info('Бу ташхис эмас','Белгилар бир нечта касалликда ўхшаш бўлади. Аниқ жавобни таҳлил ва шифокор беради.','w','alert')}${r.l.length?r.l.map(x=>{const d=dis(x.id);return`<button class="card tap" style="text-align:left;display:grid;gap:9px" data-act="dis" data-arg="${x.id}"><span style="display:flex;gap:12px;align-items:center"><span class="ib">${ic(d.i,23)}</span><b style="font-size:18px;flex:1">${tr(d.t)}</b>${ic('next',21)}</span><span><span class="chip ${x.p==='low'?'gray':'yellow'}">${LK[x.p]}</span></span>${x.why.length?`<small style="font-size:15.5px;color:var(--mut)">${x.why.map(w=>tr(DIS.sym[w])).join(', ')}</small>`:''}<span style="font-size:16px">Текширув: ${tr(d.test)}</span><span style="font-size:16px">Шифокор: ${tr(d.doc)}</span></button>`}).join(''):info('Рўйхатдан мос касаллик топилмади','Белгилар давом этса ёки кучайса, оилавий шифокорга кўрининг.')}
 <p style="font-size:15px;color:var(--mut)">${r.ai?'AI (Google Gemini) шу иловадаги 10 касаллик ичидан танлади.':'Телефондаги рўйхат бўйича солиштирилди, AI ишлатилмади.'} ${ddot(r.d)}</p>
 ${btns(btn('Шифокорга саволлар',{i:'doc',go:'docsheet'}),btn('Поликлиника билан алоқа',{k:'f',i:'phone',go:'clinic'}),btn('Қайта текшириш',{k:'s',act:'dNew'}))}`});
/* юрганда кўкрак сиқилиши белгиланса, юрак ҳар доим биринчи туради: AI унутса ҳам */
const heart1=x=>x.id==='heart'&&x.why.includes('angina'), heartFirst=(l,sy)=>sy.includes('angina')?[{id:'heart',p:'high',why:['angina']},...l.filter(x=>x.id!=='heart')].slice(0,3):l;
/* AI'сиз солиштириш: асосий белги 2 балл, бошқаси 1, ўлчов тасдиғи 2 */
function dLocal(sy){const ev=evals(),has=k=>ev.some(x=>x.k===k&&['red','yellow'].includes(x.e.status)&&![RULES.messages.glucose_low,RULES.messages.bp_low].includes(x.e.msg)),p=S.profile,b=p.h&&p.w&&!p.preg?bmiVal(p.h,p.w):0;
 return DIS.items.filter(x=>!x.sos&&!(x.m==='bmi'&&b&&b<30)).map(x=>{const why=x.sym.filter(s=>sy.includes(s)),e=x.m==='bmi'?b>=30:x.m?has(x.m):false;return{id:x.id,why,n:why.reduce((a,s)=>a+(x.key?.includes(s)?2:1),0)+(e?2:0),r:why.length/(x.sym.length||1),key:!!x.key&&why.some(s=>x.key.includes(s))}}).filter(x=>x.n>=2).sort((a,b)=>heart1(b)-heart1(a)||b.key-a.key||b.n-a.n||b.r-a.r).slice(0,3).map(x=>({id:x.id,why:x.why,p:heart1(x)||x.n>=4?'high':x.n===3||x.key?'medium':'low'}))}
const DEN={thirst:'frequent thirst',urine:'frequent urination',tired:'fatigue',blur:'blurred vision',loss:'unexplained weight loss',headache:'headache',dizzy:'dizziness',nose:'nosebleeds',gain:'weight gain',snore:'breathlessness on light exertion',angina:'chest tightness when walking that stops at rest',palp:'palpitations',pale:'pale skin',cold:'cold intolerance',dry:'dry skin and hair',constip:'constipation',mood:'low mood',back:'low back pain',stiffb:'difficulty bending or standing up',joint:'joint pain worse with movement',stiff:'joint stiffness',belly:'upper abdominal pain',nausea:'nausea',full:'early fullness or bloating'};
/* исм, телефон, манзил ва туғилган йил юборилмайди: фақат ёш оралиғи, жинс, белгилар ва охирги ўлчовлар */
function dPrompt(sy){const p=S.profile,a=p.year?YR()-p.year:0,g=last('glucose'),b=last('bp'),f={age_range:a?`${Math.floor(a/10)*10}-${Math.floor(a/10)*10+9}`:'unknown',sex:sexKey(),symptoms:sy.map(k=>({id:k,text:DEN[k]})),bmi:p.h&&p.w?+bmiVal(p.h,p.w).toFixed(1):null,glucose_mmol_l:g?{value:g.v,when:g.ctx}:null,blood_pressure:b?`${b.v}/${b.v2}`:null};
 return`You help an adult in Uzbekistan prepare for a doctor visit. You do not diagnose. From this list only: ${DIS.items.map(x=>x.id).join(', ')}, choose 0 to 3 conditions worth testing for, given the data. Data: ${JSON.stringify(f)}. If nothing fits well, return an empty list. Use only symptom ids from the data in "why". Reply with JSON only: {"items":[{"id":"<condition id>","likelihood":"low|medium|high","why":["<symptom id>"]}]}.`}
/* AI матни экранга чиқмайди: фақат рўйхатдаги идентификаторлар қабул қилинади */
function parseDz(text,sy){const r=aiJson(text);if(!r||!Array.isArray(r.items))return null;const seen=new Set();return r.items.filter(x=>dis(x?.id)&&!seen.has(x.id)&&seen.add(x.id)).slice(0,3).map(x=>({id:x.id,p:Object.hasOwn(LK,x.likelihood)?x.likelihood:'low',why:Array.isArray(x.why)?[...new Set(x.why)].filter(w=>sy.includes(w)):[]}))}

/* ---- сабзавотлар: «кўп» ва «бор» 100 граммдаги миқдордан ҳисобланади ---- */
const VN={A:['A витамини','кўриш, тери ва иммунитет учун'],C:['C витамини','иммунитет ва яра битиши учун, темир сўрилишига ёрдам беради'],vK:['K витамини','қон ивиши ва суяк учун'],fol:['Фолат','қон ҳужайралари учун'],K:['Калий','юрак ва мушак ишлаши учун'],fib:['Клетчатка','ичак фаолияти ва тўқлик учун'],Fe:['Темир','қонда кислород ташиш учун']};
const vrich=v=>Object.keys(VN).map(k=>[k,Math.round(v.n[k]/VEGS.dv[k]*100)]).filter(x=>x[1]>=10).sort((a,b)=>b[1]-a[1]);
const vcare=v=>[v.n.K>=200&&'Буйрак касаллигида: калий кўп, миқдорини шифокордан сўранг.',v.n.vK==null?'Варфарин ичсангиз: K витамини миқдори маълум эмас, шифокордан сўранг.':v.n.vK>=24&&'Варфарин ичсангиз: K витамини бор, ейиш миқдорини кескин ўзгартирманг.',v.raw===0&&'Хомлигича еманг, тўлиқ қайнатинг.'].filter(Boolean);
def('veglist','Сабзавотлар фойдаси','food','food',()=>{const add=NEWS.items.filter(x=>x.type==='veg'&&live1(x));return`${VEGS.items.map(v=>{const r=vrich(v);return row({p:'v_'+v.id,i:'leaf',t:tr(v.t),s:r.length?r.slice(0,2).map(x=>VN[x[0]][0]).join(', '):`Енгил: ${v.n.kcal} ккал`,act:'vegi',arg:v.id})}).join('')}${add.length?sec('Янги қўшилган')+add.map(nrow).join(''):''}${info('Кунига камида 400 грамм','Жаҳон соғлиқни сақлаш ташкилоти сабзавот ва мевани шунча ейишни тавсия қилади. Картошка бунга кирмайди.')}`},{s:'Нимага фойдали ва қандай ейилади'});
def('vegitem','Сабзавот','food','veglist',()=>{const v=VEGS.items.find(x=>x.id===T.veg)||VEGS.items[0],r=vrich(v),c=vcare(v),R=RECIPES.map(x=>rec(x.slug)).filter(x=>x.tags.includes(v.id)).slice(0,3),mo=Object.keys(SEASON.months).filter(m=>SEASON.months[m].includes(v.id));
 return`<div class="info rcp">${pic('v_'+v.id)}<div><strong style="font-size:21px">${v.n.kcal} ккал</strong><br>100 граммда${v.boiled?' (қайнатилган)':''} • клетчатка ${String(v.n.fib).replace('.',',')} г</div></div>
 ${sec('Нимага фойдали?')}${r.length?r.map(([k,p])=>`<div class="card" style="display:grid;gap:7px"><b style="display:flex;justify-content:space-between;gap:10px"><span>${VN[k][0]}</span><span>${p}%</span></b>${bar(p)}<small style="font-size:15.5px;color:var(--mut)">${VN[k][1]}</small></div>`).join('')+'<p style="font-size:14.5px;color:var(--mut)">Фоиз: катта одам кунлик меъёрининг 100 граммдаги улуши.</p>':`<div class="card">Калорияси кам, сувга бой. Ликопчани тўлдириш учун қулай.</div>`}
 ${sec('Қандай ейилади?')}<div class="card" style="font-size:17px">${tr(v.how)}</div>
 ${c.length?info('Кимга эҳтиёт керак?',c.join('<br>'),'w','alert'):''}
 ${mo.length?`<p style="font-size:15.5px;color:var(--txt2)">Мавсуми: ${mo.map(m=>MF[m-1].toLowerCase()).join(', ')}</p>`:''}
 ${R.length?sec('Мос рецептлар')+R.map(x=>row({i:'book',t:x.t,s:x.m[0],act:'openRec',arg:x.slug})).join(''):''}
 ${btn(S.veg?'Бугун сабзавот едим':'Бугун едим, белгилаш',{k:S.veg?'f':'p',i:S.veg?'check':'',act:'veg'})}<p style="font-size:14.5px;color:var(--mut)">Манба: USDA FoodData Central. Сабзавот дори ўрнини босмайди.</p>${seal(v)}`},{get t(){return tr((VEGS.items.find(x=>x.id===T.veg)||VEGS.items[0]).t)}});

/* ---- ҳафталик натижа ---- */
function weekData(off=0){const D=Array.from({length:7},(_,i)=>dshift(TODAY,i-6-off)),h=D.map(d=>d===TODAY?{s:S.steps,w:S.walk}:S.hist[d]),st=h.filter(Boolean).map(x=>x.s),sl=D.map(slept).filter(Boolean),ex=D.reduce((a,d)=>a+exSec(d),0)/60;
 return{steps:st.length?Math.round(st.reduce((a,b)=>a+b,0)/st.length):0,walk:Math.round(h.reduce((a,x)=>a+walkMin(x),0)),ex:Math.round(ex),sleep:sl.length?Math.round(sl.reduce((a,b)=>a+b,0)/sl.length):0,nights:sl.length,m:S.metrics.filter(m=>D.includes(m.d)).length}}
const hm=m=>`${Math.floor(m/60)} с ${m%60} д`;
const diff=(a,b,u)=>!b?'Ўтган ҳафта маълумоти йўқ':a===b?'Ўтган ҳафтадек':`Ўтган ҳафтадан ${u(Math.abs(a-b))} ${a>b?'кўп':'кам'}`;
def('weekres','Ҳафталик натижа','activity','activity',()=>{const a=weekData(),b=weekData(7),mv=a.walk+a.ex;
 return`<div class="hero"><span class="l">Ҳаракат, 7 кун</span><div class="big">${mv} <span style="font-size:20px">/ 150 дақиқа</span></div><div class="bar" style="background:#3C7F62;margin:9px 0;max-width:215px"><i style="background:#DDF0B0;width:${Math.min(100,mv/1.5)}%"></i></div><p style="max-width:215px">${mv>=150?'150 дақиқадан ошди':`Тавсияга яна ${150-mv} дақиқа қолди`}</p>${ORB(100)}</div>
 ${[['shoe','Ўртача қадам',num(a.steps),diff(a.steps,b.steps,x=>num(x)+' қадам'),'steps'],['pulse','Машқ',`${a.ex} дақиқа`,diff(a.ex,b.ex,x=>x+' дақиқа'),'gym'],['moon','Ўртача уйқу',a.sleep?hm(a.sleep):'—',a.sleep?`${a.nights} кеча қайд этилган`:'Ҳали қайд этилмаган','sleep'],['chart','Ўлчовлар',`${a.m} та`,overall().s==='gray'?RULES.messages.insufficient_data:`Ҳолат: ${STN[overall().s].toLowerCase()}`,'health'],...(S.rp?[['cal','Кунлик режа',planPct()+'%','режа бажарилди','plan']]:[])].map(x=>row({i:x[0],t:`${x[1]}: ${x[2]}`,s:x[3],go:x[4]})).join('')}
 ${btns(btn('Натижани улашиш',{i:'share',act:'weekShare'}),btn('Шифокорга саволлар',{k:'s',i:'doc',go:'docsheet'}))}${info('150 дақиқа қаердан?','Жаҳон соғлиқни сақлаш ташкилоти катталарга ҳафтада камида 150 дақиқа ўртача ҳаракатни (тез юриш) тавсия қилади. Бу ерда секин қадамлар ҳам қўшилган, шунинг учун рақам юқорироқ чиқади.')}`},{get s(){return`${dshort(dshift(TODAY,-6))} – ${dshort(TODAY)}`}});
const weekText=()=>{const a=weekData();return[lng('Ҳафталик натижа')+' • '+ddot(dshift(TODAY,-6))+' – '+ddot(TODAY),lng('Ўртача қадам')+': '+num(a.steps),lng('Юриш ва машқ')+': '+lng(`${a.walk+a.ex} дақиқа`),lng('Ўртача уйқу')+': '+(a.sleep?lng(hm(a.sleep)):'—')].join('\n')};

/* ---- шифокорга саволлар ---- */
const DQ={bp:['Менга қайси босим меъёр ҳисобланади?','Босимни кунига неча марта ўлчашим керак?'],glucose:['Қандни қачон ва неча марта ўлчашим керак?','HbA1c таҳлили керакми?'],weight:['Менга қанча вазн тўғри келади?','Вазн ортишига касаллик сабаб бўлиши мумкинми?']};
const docQs=()=>{const l=[...new Set(evals().filter(x=>['red','yellow'].includes(x.e.status)).map(x=>x.k))].flatMap(k=>DQ[k]);if(S.dz?.l.length&&dt(TODAY)-dt(S.dz.d)<30*DAY)l.push('Шу белгилар бўйича қайси таҳлилларни топширай?');const a=weekData();if(a.sleep&&a.sleep<420)l.push('Уйқум 7 соатдан кам, сабабини текшириш керакми?');return[...l,'Менга қандай машқлар мумкин, қайсилари мумкин эмас?','Кейинги кўрикка қачон келай?']};
const docText=()=>{const l=[reportText().split('\n\n'+lng(DISC))[0]];if(S.dz?.l.length&&dt(TODAY)-dt(S.dz.d)<30*DAY&&S.dz.sy)l.push('',lng('Белгилар')+' ('+ddot(S.dz.d)+'):',...S.dz.sy.map(k=>'- '+tx(DIS.sym[k])));l.push('',lng('Саволлар')+':',...docQs().map((q,i)=>`${i+1}. ${lng(q)}`),...S.q.map((q,i)=>`${docQs().length+i+1}. ${q}`));return l.join('\n')};
def('docsheet','Шифокорга саволлар','health','health',()=>`${sec('Сўраш учун саволлар')}<div class="card"><ol class="steps">${docQs().map((q,i)=>`<li><i>${i+1}</i><span style="padding-top:4px">${q}</span></li>`).join('')}</ol></div>
 ${S.q.length?sec('Ўз саволларингиз')+S.q.map((q,i)=>`<div class="row"><span class="ib">${ic('edit',21)}</span><span class="tx"><b class="notr">${esc(q)}</b></span><button class="icb" data-act="qDel" data-arg="${i}" aria-label="Ўчириш">${ic('trash',20)}</button></div>`).join(''):''}
 ${fld('Саволингизни қўшинг','qn','',{max:200})}<div id="err"></div>${btns(btn('Саволни қўшиш',{k:'f',i:'plus',act:'qAdd'}),btn('Чоп этиш / PDF сақлаш',{i:'doc',act:'docPdf'}),btn('Матнни юбориш',{k:'s',i:'share',act:'docShare'}))}${info('Варақда нима бор?','Охирги ўлчовлар, белгилаган белгиларингиз ва саволлар. Уни фақат ўзингиз юборасиз.','','lock')}`,{s:'Қабулга тайёрланинг'});

/* ---- уйқу ---- */
const okS=v=>okT(v), slSave=(b,w)=>{const[h,m]=sleepDur(b,w);S.sleep={bed:b,wake:w,done:true};S.sl[TODAY]={b,w,m:h*60+m};const k=Object.keys(S.sl).sort();while(k.length>90)delete S.sl[k.shift()];S.hyg[3]=1};
/* телефон тахмини: фақат бугунги, тасдиқланмагунча ҳисобга кирмайди */
function slGuess(){if(!APP||S.sleep.done||!N.sleep)return null;const p=String(N.sleep()||'').split(',');return p.length===2&&p.every(okS)?p:null}
const bedVar=()=>{const v=Array.from({length:7},(_,i)=>S.sl[dshift(TODAY,-i)]).filter(Boolean).map(x=>{const[h,m]=x.b.split(':');return(h*60+ +m+720)%1440});return v.length>2?Math.max(...v)-Math.min(...v):null};
const guessRow=()=>{const g=slGuess();if(!g)return'';const[h,m]=sleepDur(...g);return`<div class="card" style="display:grid;gap:11px"><b style="font-size:18px">${g[0]} – ${g[1]}, ${h} с ${m} д ухладингизми?</b><small style="color:var(--mut);font-size:15px">Телефон экрани ва қадамларга қараб тахмин қилди</small><div class="two">${btn('Ҳа',{act:'slYes',c:'nar'})}${btn('Тузатаман',{k:'s',act:'slFix',c:'nar'})}</div></div>`};

const A3={
 ver(){const v=newVer();if(v)sheet(`Янги версия: ${v.name}`,`<p class="notr" style="white-space:pre-line;font-size:17.5px;line-height:1.45">${esc(tx(v.b))}</p><p style="font-size:15.5px;color:var(--mut)">Файл браузерда юкланади. Ҳозирги иловани ўчирманг, устига ўрнатинг: маълумотингиз сақланади.</p>${btn('Юклаб олиш',{act:'verGo'})}`)},verGo(){const v=newVer();if(v)N.site(v.url);closeOv()},
 news(id){const x=NEWS.items.find(x=>x.id===id);if(x)sheet(esc(tx(x.t)),`<div><span class="chip ${x.type==='warn'?'red':x.type==='weather'?'yellow':''}">${NT[x.type][2]}</span></div><p class="notr" style="white-space:pre-line;font-size:17.5px;line-height:1.45">${esc(tx(x.b))}</p>${btn('Тушундим',{act:'close'})}`)},
 vsec(k){T.vs=k;draw()},gymAll(){T.vs='gym';go('videos')},
 video(id){const v=videos().find(x=>x.id===id);if(!v||!YT.test(id))return;const t=tx(v.t);if(APP)return N.video(id,t,lng('YouTube’да очиш'),lng('Ёпиш'));
  vidFull(id,t)},vidClose(){vidClose()},
 planAsk(){if(planState().k!=='plan')return upd();sheet('Ҳозир шулардан бири борми?',`<ul style="margin:0;padding-left:20px;display:grid;gap:7px;font-size:17px">${DIS.red.map(x=>`<li>${tr(x.t)}</li>`).join('')}</ul>${btns(btn('Йўқ, режани бошлаш',{act:'planGo'}),btn('Ҳа, бор',{k:'d',i:'phone',go:'emergency'}))}`)},
 planGo(){if(planState().k!=='plan')return go('plan');S.rp={start:TODAY,base:planBase(),done:{},log:{},doc:0};closeOv();cur==='plan'?draw():go('plan');toast('Режа бошланди')},
 planStop(){const o=S.rp;S.rp=null;upd();toast('Режа ёпилди',()=>{S.rp=o})},
 planTick(id){const x=planToday().find(x=>x.id===id);if(!x)return;if(id==='doc')S.rp.doc=+!S.rp.doc;else if(id==='veg')return A.veg();else if(x.self)return toast('Ўлчовдан ўзи белгиланди');else{const D=S.rp.done[TODAY]||(S.rp.done[TODAY]={});D[id]=+!D[id]}upd()},
 dis(id){T.dis=id;cur==='disease'?draw():go('disease')},
 dHab(a){const[id,i]=a.split('|');if(S.hd.d!==TODAY)S.hd={d:TODAY};S.hd[id+i]=+!S.hd[id+i];upd()},
 dNew(){T.dsy=[];T.dBusy=0;go('dred')},dRed(){T.dsy=[];go('emergency')},dNoRed(){T.dsy=T.dsy||[];const st=planState();if(st.k==='sos'){toast('Охирги ўлчовингиз хавфли');return go('plan')}go('dsym')},
 dSym(k){T.dsy=T.dsy||[];const i=T.dsy.indexOf(k);i<0?T.dsy.push(k):T.dsy.splice(i,1);upd()},
 dGo(){const sy=[...(T.dsy||[])];if(!sy.length||T.dBusy)return;if(!aiReady())return A.dShow(dLocal(sy),0,sy);if(!S.aiMed)return sheet('Google хизматига юборилсинми?',`<p>Белгиларингиз, ёш оралиғи, жинс, ТВИ, охирги қанд ва босим Google Gemini’га юборилади. Ўз калитингиз бўлмаса, серверимиз орқали ўтади. Исм, телефон ва манзил юборилмайди. Бепул тарифда Google маълумотни ўз хизматларини яхшилашда ишлатиши мумкин.</p>${btns(btn('Розиман, юбориш',{act:'dYes'}),btn('AI’сиз текшириш',{k:'s',act:'dLoc'}))}`);
  const id=T.dBusy=Date.now();upd();aiAsk({contents:[{role:'user',parts:[{text:dPrompt(sy)}]}],generationConfig:{responseMimeType:'application/json',temperature:.1}},t=>parseDz(t,sy)).then(l=>{if(T.dBusy!==id)return;T.dBusy=0;if(l.some(x=>dis(x.id).sos)){S.dz={d:TODAY,l,ai:1,sy};T.dis='stroke';return go('disease')}A.dShow(heartFirst(l,sy),1,sy)},e=>{if(T.dBusy!==id)return;T.dBusy=0;A.dShow(dLocal(sy),0,sy);toast(typeof e==='string'?e:'Хизмат жавоб бермади. Кейинроқ уриниб кўринг.')})},
 dYes(){S.aiMed=true;closeOv();A.dGo()},dLoc(){closeOv();const sy=[...(T.dsy||[])];A.dShow(dLocal(sy),0,sy)},
 dShow(l,ai,sy){S.dz={d:TODAY,l,ai,sy};go('dresult');stack=stack.filter(x=>x!=='dsym'&&x!=='dred')},
 vegi(id){T.veg=id;cur==='vegitem'?draw():go('vegitem')},
 weekShare(){shareText(weekText())},
 qAdd(){const v=$('#qn').value.trim();if(v.length<3)return fail('Саволни ёзинг','qn');S.q.push(v.slice(0,200));upd()},qDel(i){const q=S.q.splice(i,1)[0];upd();toast('Савол ўчирилди',()=>S.q.splice(i,0,q))},
 docShare(){shareText(docText())},docPdf(){$('#print').innerHTML=`<pre class="notr" style="white-space:pre-wrap;font:15px/1.5 Inter,'Segoe UI',sans-serif">${esc(docText())}\n\n${esc(lng(DISC))}</pre>`;A.print()},
 slYes(){const g=slGuess();if(!g)return upd();slSave(...g);upd();toast(`Уйқу қайд этилди: ${sl()}`)},slFix(){const g=slGuess();if(g)Object.assign(S.sleep,{bed:g[0],wake:g[1]});T.slEd=1;cur==='sleep'?draw():go('sleep')},
 newsT(){S.news=!S.news;if(S.news)askNotify();upd();pushNews()},
};
