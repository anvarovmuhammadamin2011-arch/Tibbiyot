/* Экранлар: 08. Калория ҳисоби, ҳафталик парҳез меню, столлар, дори курслари, йўриқнома, кўриниш.
   Меню матнлари shared/menu/menu.json'да [кирилл, русча] жуфт, русчаси луғатга шу ерда қўшилади */
[...MENU.dishes,...MENU.fruits,...Object.values(MENU.ingr)].forEach(x=>RU[x.t[0]]=x.t[1]);
MENU.tables.items.forEach(t=>['f','y','x','h'].forEach(k=>RU[t[k][0]]=t[k][1]));

/* ---- калория ҳисоби ----
   Тинч ҳолатдаги сарф: Mifflin–St Jeor (Am J Clin Nutr 1990;51:241–7), кундалик майда ишлар учун ×1.2.
   Ҳаракат алоҳида қўшилади, шу дақиқалар асосий сарфдан чиқариб ташланади (икки марта саналмасин) */
const calNo=()=>{const p=S.profile;return p.preg?'preg':p.h>0&&p.w>0&&+p.year>1905?'':'body'};
const baseK=()=>{const p=S.profile;return(10*p.w+6.25*p.h-5*(YR()-p.year)+(sexKey()==='male'?5:-161))*1.2};
function energy(d=TODAY){const h=d===TODAY?{s:S.steps,w:S.walk,e:eaten()}:S.hist[d]||{s:0},sec=exSec(d),act=burn(h.s||0,sec,h.w),m=Math.min(1440,walkMin(h)+sec/60),base=Math.round(baseK()*(1-m/1440)),eat=h.e||0;return{d,eat,base,act,out:base+act,left:eat-base-act}}
/* машқ таклиф қилиш мумкинми: no — йўқ, soft — фақат енгили, thin — вазн кам */
const table=()=>S.diet&&MENU.tables.items.find(t=>t.n===S.diet.n)||null;
function burnGate(){const st=planState();if(noEx()||table()?.rest)return'no';if((st.l||[]).some(x=>x.e.msg===RULES.messages.bmi_low))return'thin';return st.lv==='red'?'soft':''}
/* MET: 2024 Adult Compendium, 17190, 17200, 01010, 02140 */
const BURN=[['shoe','Оддий юриш',3.8,'steps',1],['shoe','Тез юриш',4.8,'steps',0],['sun','Велосипед',4,'',0],['pulse','Енгил гимнастика',2.5,'gym',1]];
const burnMin=(kc,met)=>Math.ceil(kc/(kpm(met)-baseK()/1440)/5)*5;
const burnTxt=m=>m<=60?`${m} дақиқа`:m<=420?`Жами ${m} дақиқа, ${Math.ceil(m/60)} кунга бўлинг`:'Бир ҳафтада ҳам кўп, порцияни камайтирган маъқул';
function dayMsg(e=energy()){if(!e.eat)return[S.meals.length?'Таом калорияси номаълум':'Бугун ҳали овқат ёзилмаган','Еган таомингизни ёзинг ёки суратга олинг, қолганини илова ҳисоблайди.'];
 const t=`Бугун ${num(e.eat)} ккал едингиз, кун охиригача ${num(e.out)} ккал сарфланади.`,few=new Date().getHours()>=20&&e.eat<baseK()/2?' Жуда кам едингиз, овқатни ўтказиб юборманг.':'';
 return e.left>50?[`${num(e.left)} ккал ортиқча қолди`,t]:e.left<-50?[`Яна ${num(-e.left)} ккал ейишингиз мумкин`,t+few]:['Еганингиз ва сарфингиз тенг',t]}
function burnRows(e){if(e.left<=50)return'';const g=burnGate();
 if(g==='no')return info('Аввал шифокор','Ҳолатингизда машқни фақат шифокор рухсатидан кейин бошланг.','r','alert');
 if(g==='thin')return info('Вазнингиз меъёрдан кам','Калория ёқиш керак эмас. Овқатланиш режасини шифокор билан келишинг.','w','alert');
 return`${sec('Шуни қилсангиз, ёқилади')}<p class="sub" style="margin:0">Биттасини танланг. Кечқурун бир оз юриб келишнинг ўзи ҳам фойдали.</p>${BURN.filter(x=>g==='soft'?x[4]:T.mo.burn||x[0]==='shoe').map(x=>{const m=burnMin(e.left,x[2]);return row({i:x[0],t:x[1],s:burnTxt(m),go:x[3]||'steps'})}).join('')}${g==='soft'?'':more('burn','')}${info(g==='soft'?'Аввал шифокор билан келишинг':'Ўзингизни толиқтирманг',g==='soft'?'Кўрсаткичингиз қизил чегарада, шунинг учун фақат енгил машқлар кўрсатилди.':'Ҳаммасини бир кунда ёқиш шарт эмас. Оғриқ, нафас қисиши ёки бош айланиши бўлса, дарҳол тўхтанг.','w','alert')}`}
const calNums=(e,c='')=>`<div class="cal3 ${c}"><span><b class="notr">${num(e.eat)}</b><small>едингиз</small></span><span><b class="notr">${num(e.out)}</b><small>сарф</small></span><span class="${e.left>50?'hot':''}"><b class="notr">${num(Math.abs(e.left))}</b><small>${e.left>50?'ортиқча':'ейиш мумкин'}</small></span></div>${bar(e.out?e.eat/e.out*100:0)}`;
function calCard(){const g=calNo();if(g==='preg')return'';if(g)return row({i:'scale',t:'Калория ҳисобини ёқиш',s:'Бўй, вазн ва туғилган йилингиз керак',go:+S.profile.year>1905?'bodysetup':'setup'});const e=energy();
 return`<div class="card calc"><button class="calh" data-go="balance"><span><b class="${e.left>50?'hot':''}">${dayMsg(e)[0]}</b>${e.eat?`<small>${`Едингиз: ${num(e.eat)} • Сарф: ${num(e.out)} ккал`}</small>`:'<small>Нима еганингизни ёзинг</small>'}</span>${ic('next',21)}</button>${bar(e.out?e.eat/e.out*100:0)}<div class="two">${btn('Суратга олиш',{i:'cam',go:'camera',c:'nar'})}${btn('Ёзиш',{k:'f',i:'plus',act:'mealAdd',c:'nar'})}</div></div>`}
def('balance','Калория ҳисоби','food','food',()=>{const g=calNo();
 if(g==='preg')return info('Ҳомиладорлик','Ҳомиладорликда калория ва вазн баҳоси кўрсатилмайди. Овқатланишни шифокорингиз билан келишинг.','w');
 if(g)return info('Аввал бўй ва вазн','Кунлик сарфни ҳисоблаш учун бўй, вазн, туғилган йил ва жинс керак.','','scale')+calCard();
 const e=energy(),[t,s]=dayMsg(e),nul=S.meals.some(m=>m.kcal==null),D=days().map(x=>({...energy(x.d),now:x.now})).filter(x=>x.eat);
 return`<div class="card" style="padding:18px 16px"><div style="font-size:24px;font-weight:700;line-height:1.2;margin-bottom:6px" class="${e.left>50?'hot':''}">${t}</div><p style="color:var(--mut);margin-bottom:14px">${s}</p>${calNums(e)}</div>
 ${nul?'<p class="sub" style="margin:0">Баъзи таомларнинг калорияси номаълум, улар қўшилмаган.</p>':''}
 ${btns(btn('Таомни суратга олиш',{i:'cam',go:'camera'}),btn('Таомни ёзиш',{k:'f',i:'plus',act:'mealAdd'}))}
 ${burnRows(e)}
 ${more('bal',`${sec('Сарф қаердан чиқди?')}<div class="card" style="padding:8px 14px">${[['Тана ўзи сарфлайди',e.base],['Юриш ва машқ',e.act],['Жами',e.out]].map(([a,b])=>`<div class="kv"><span>${a}</span><span>${num(b)} ккал</span></div>`).join('')}</div>
 ${D.length>1?sec('Охирги 7 кун')+`<div class="card rank">${D.reverse().map(x=>`<div class="${x.now?'now':''}" style="grid-template-columns:1fr auto"><span><b>${x.now?'Бугун':WD[wd(x.d)]}</b><small>${num(x.eat)} / ${num(x.out)} ккал</small></span><b class="${x.left>50?'hot':''}">${x.left>50?'+':x.left<-50?'−':''}${num(Math.abs(x.left))} ккал</b></div>`).join('')}</div>`:''}
 ${row({i:'food',t:'Овқат кундалиги',s:'Бугунги таомлар рўйхати',go:'foodhistory'})} ${info('Рақамлар тахминий','Тана сарфи бўй, вазн, ёш ва жинсдан Mifflin–St Jeor формуласи билан ҳисобланади, ҳаракат қадам ва машқдан қўшилади. Ҳар кимда 10–15% фарқ қилиши мумкин.')}`)}`},{get s(){return todayL()}});

/* ---- ҳафталик меню: таом стол қоидасига мос бўлса чиқади, ҳафта ичида камроқ чиққани олдинда ---- */
/* расмлар ҳар 3,5 сонияда алмашади */
const slideGo=()=>{T.sl=(T.sl||0)+1;$$('.sld,.sls').forEach(d=>{const l=[...d.children];l.forEach((e,i)=>e.classList.toggle('on',i===T.sl%l.length))})};
const slideRun=()=>{if($$('.sld,.sls').some(d=>d.children.length>1))every(3500,()=>document.hidden||slideGo())};
const dish=id=>MENU.dishes.find(x=>x.id===id), slides=(l,c='')=>{l=l.filter(k=>PICS[k]);return l.length?`<span class="sld ${c}">${l.map((k,i)=>`<img class="${i===(T.sl||0)%l.length?'on':''}" src="img/${k}.webp" alt="" width="960" height="640">`).join('')}</span>`:''}, pic=(k,c='')=>PICS[k]?`<img class="pic ${c}" src="img/${k}.webp" alt="" width="480" height="320" loading="lazy">`:'';
const dishOk=(x,t=table())=>!t||!x.g.some(g=>t.ex.includes(g))&&(t.nv==='*'||!Object.keys(x.p).some(i=>t.nv.includes(i)));
/* порция кунлик сарфга мослашади. 8-стол (семизлик) учун катталаштирилмайди */
const portionK=()=>calNo()||table()?.n===8?1:Math.min(1.5,Math.max(1,Math.round(baseK()/1200*4)/4));
const parts=x=>{const k=portionK();return Object.entries(x.p).map(([i,g])=>[i,Math.round(g*k/5)*5])};
const dishK=x=>Math.round(parts(x).reduce((a,[i,g])=>a+MENU.ingr[i].k*g/100,0));
const monday=(d=TODAY)=>dshift(d,-wd(d));
const vegOf=(d,t=table())=>{if(t?.nv==='*')return null;const m=+d.slice(5,7),a=Object.keys(MENU.veg).filter(v=>!t||!t.nv.includes(v)),l=a.filter(v=>MENU.veg[v].includes(m));return(l.length?l:a)[Math.floor(dt(d)/DAY)%(l.length||a.length)]};
const fruitOf=(d,t=table())=>{const m=+d.slice(5,7),a=MENU.fruits.filter(f=>t?.fr?t.fr.includes(f.id):f.id!=='olmab'&&!t?.fx?.includes(f.id)),l=a.filter(f=>f.id==='olmab'||f.m.includes(m));return(l.length?l:a)[Math.floor(dt(d)/DAY)%(l.length||a.length)]};
function weekMenu(mon){const ok=MENU.dishes.filter(x=>dishOk(x)),n=Math.round(dt(mon)/DAY/7),c={},out=[];
 for(let i=0;i<7;i++){const d=dshift(mon,i),o=S.mn[d]||{},day=[];
  for(let s=0;s<3;s++){const l=ok.filter(x=>x.s.includes(s)),own=o[s]&&l.find(x=>x.id===o[s]),x=own||l.map((x,j)=>[(c[x.id]||0)*100+(j+n*3)%l.length+(day.includes(x)?1e4:0),x]).sort((a,b)=>a[0]-b[0])[0][1];c[x.id]=(c[x.id]||0)+1;day.push(x)}
  out.push({d,day,v:vegOf(d),f:fruitOf(d)})}return out}
const dayMenu=d=>weekMenu(monday(d))[wd(d)];
/* кун рўйхати: 3 таом, сабзавот, мева */
function dayItems(d){const m=dayMenu(d),l=m.day.map((x,i)=>({k:i,slot:i,h:SLOT[i],t:x.t[0],kc:dishK(x),p:parts(x),pic:x.id,id:x.id}));
 if(m.v)l.push({k:3,slot:3,h:'Кун сабзавоти',t:MENU.ingr[m.v].t[0],kc:Math.round(MENU.ingr[m.v].k*1.5),g:150,pic:'v_'+m.v,id:m.v});
 l.push({k:4,slot:3,h:'Кун меваси',t:m.f.t[0],kc:Math.round(m.f.k*1.5),g:150,pic:'f_'+m.f.id,id:m.f.id});return l}
const ate=k=>S.meals.findIndex(m=>m.mn===k);
const dietRow=()=>{const t=table();return row({i:'doc',t:t?`Парҳез столи: №${t.n}`:'Парҳез столи',s:t?'Меню шу столга мосланган':'Шифокор айтган рақамни танланг',...(t?{act:'dietOpen',arg:t.n}:{go:'diets'})})};
const MENUNO=()=>info('Режани шифокор тузади','Ҳомиладорликда илова машқ ва овқат режасини бермайди. Шифокорингиз билан гаплашинг.','w');
def('mealplan','Ҳафталик меню','food','food',()=>{const w=T.wk;
 return`<div class="chips wh">${['Бу ҳафта','Кейинги','Сақланган'].map((t,i)=>`<button class="${w===i?'on':''}" aria-pressed="${w===i}" data-act="wk" data-arg="${i}">${t}</button>`).join('')}</div>
 ${w===2?S.saved.length?S.saved.map(s=>row({i:'book',t:rec(s).t,s:rec(s).m[0],act:'openRec',arg:s})).join(''):'<div class="card" style="text-align:center;padding:30px;color:var(--mut)">Сақланган рецепт йўқ. Рецепт саҳифасида «Рецептни сақлаш»ни босинг.</div>':S.profile.preg?MENUNO():`${dietRow()}${weekMenu(dshift(monday(),w*7)).map(x=>`<button class="row mday ${x.d===TODAY?'now':''}" data-act="mday" data-arg="${x.d}">${pic(x.day[1].id,'sm')}<span class="tx"><b>${WD[wd(x.d)]}${x.d===TODAY?' • бугун':''}</b><small>${x.day.map(y=>`<span>${y.t[0]}</span>`).join('<br>')}</small></span>${ic('next',21)}</button>`).join('')}`}
 ${btns(btn('Харид рўйхатини очиш',{k:'f',i:'doc',go:'shopping'}))}`},{s:'Душанбадан якшанбагача'});
def('menuday','Кунлик меню','food','mealplan',()=>{if(S.profile.preg)return MENUNO();const d=T.md||TODAY,L=dayItems(d),now=d===TODAY,mon=monday(d),t=table(),body=!calNo(),sum=L.reduce((a,x)=>a+x.kc,0),v=L.filter(x=>x.k>2);
 const eat=x=>{const on=now&&ate(x.k)>=0;return now?btn(on?'Ейилди':'Едим',{k:on?'p':'f',i:on?'check':'plus',act:'mEat',arg:x.k,c:'nar'}):''};
 return`<div class="wk7">${['Ду','Се','Чо','Па','Жу','Ша','Як'].map((n,i)=>{const k=dshift(mon,i);return`<button class="${k===d?'on':''}" aria-pressed="${k===d}" data-act="mday" data-arg="${k}"><small>${n}</small><b class="notr">${+k.slice(8)}</b></button>`}).join('')}</div>
 ${t?.few?info('Бу стол қисқа муддатга','Неча кун ейишни фақат шифокор айтади.','w','alert'):''}
 ${L.filter(x=>x.k<3).map(x=>`<div class="card mc">${pic(x.pic)}<div class="mh"><small>${x.h}</small><b>${x.t}</b><p>~${num(x.kc)} ккал • ${x.p.reduce((a,p)=>a+p[1],0)} г</p></div><details><summary>Нималар керак?</summary><ul>${x.p.map(([i,g])=>`<li><span>${MENU.ingr[i].t[0]}</span><span>${g} г</span></li>`).join('')}</ul></details><div class="${now?'two':''}">${eat(x)}${d>=TODAY?btn('Алмаштириш',{k:'s',act:'mSwap',arg:x.k,c:'nar'}):''}</div></div>`).join('')}
 <div class="${v.length>1?'two':''}">${v.map(x=>`<div class="card mc">${pic(x.pic)}<div class="mh"><small>${x.h}</small><b>${x.t}</b><p>~${x.kc} ккал • ${x.g} г</p></div>${eat(x)}</div>`).join('')}</div>
 <div class="card" style="padding:8px 14px"><div class="kv"><span>Шу кун менюси</span><span>~${num(sum)} ккал</span></div>${body?`<div class="kv"><span>Танангиз кунига сарфлайди</span><span>~${num(Math.round(baseK()/10)*10)} ккал</span></div>`:''}</div>
 ${now&&body?(()=>{const e=energy(),[a,b]=dayMsg(e);return`<button class="card tap calc" data-go="balance" style="text-align:left"><b class="${e.left>50?'hot':''}" style="font-size:18px;display:block">${a}</b><p style="color:var(--mut);margin:4px 0 12px;font-size:16px">${b}</p>${calNums(e)}${e.left>50?`<p class="lnk" style="margin:10px 0 -8px;display:flex;align-items:center">Юриш ёки машқ билан ёқиш →</p>`:''}</button>`})():''}
 ${btn('Масаллиқларни харид рўйхатига қўшиш',{k:'s',i:'plus',act:'mShop',c:'nar'})}
 ${dietRow()}
 <p style="font-size:14.5px;color:var(--mut)">Расмлар намуна, калория тахминий. Меню қоралама, диетолог текширувидан ўтмаган.</p>
 <button class="lnk" data-go="photos">Расмлар муаллифлари →</button>`},{get t(){return WD[wd(T.md||TODAY)]},get s(){const d=T.md||TODAY;return`${+d.slice(8)} ${MONF[+d.slice(5,7)-1]}${d===TODAY?' • бугун':''}`}});
def('photos','Расмлар муаллифлари','food','mealplan',()=>`<div class="card rank">${Object.entries(PICS).map(([k,x])=>`<div style="grid-template-columns:72px 1fr">${pic(k,'sm')}<span class="notr" style="overflow-wrap:anywhere"><b style="font-size:15px">${esc(x.by)}</b><small>${esc(x.f)} · ${esc(x.lic)}</small><small>${esc(decodeURIComponent(x.page.replace('https://','')))}</small></span></div>`).join('')}</div>`,{s:'Wikimedia Commons, расмлар кесилган ва кичрайтирилган'});

/* ---- парҳез столлари: рақамни фақат шифокор айтади ---- */
const DSRC=()=>`<p style="font-size:14.5px;color:var(--mut)">Манба: <span class="notr">${MENU.tables.src.n}, ${S.lang==='la'?lat(MENU.tables.src.by):MENU.tables.src.by}, ${ddot(MENU.tables.src.d)}</span>. Матн қоралама, шифокор текширувидан ўтмаган.</p>`;
def('diets','Парҳез столлари','food','food',()=>`${info('Столни шифокор танлайди','Шифокорингиз айтган рақамни босинг. Унгача ўзингизча танламанг.')}
 ${MENU.tables.items.map(t=>`<button class="row" data-act="dietOpen" data-arg="${t.n}"><span class="ib"><b class="notr" style="font-size:19px">${t.n}</b></span><span class="tx"><b>${t.n}-стол</b><small>${t.f[0]}</small></span>${S.diet?.n===t.n?ic('check',21,'ok'):ic('next',21)}</button>`).join('')}
 ${info('Билиб қўйинг','1а, 5а каби ҳарфли турлари алоҳида, уларни шифокор тушунтиради. Рақамли столлар эски тизим: Россияда 2003 йилда расман алмаштирилган, лекин шифокорлар ҳали ҳам ишлатади.')}${DSRC()}`,{s:'1 дан 15 гача'});
def('diet','Парҳез столи','food','diets',()=>{const t=MENU.tables.items.find(x=>x.n===(T.dt||S.diet?.n))||MENU.tables.items[0],on=S.diet?.n===t.n,c=(h,i,x,k='')=>`${sec(h)}<div class="card" style="display:flex;gap:12px;font-size:17px"><span style="flex:none;color:var(--${k||'p'})">${ic(i,22)}</span><p>${x}</p></div>`;
 return`${on?info('Шу стол танланган',`${ddot(S.diet.d)} дан бери. Ҳафталик меню шунга мосланган.`,'','check'):''}<div class="info" style="font-size:17px"><b>Кимлар учун?</b>${t.f[0]}</div>
 ${t.few?info('Бу стол қисқа муддатга','Неча кун ейишни фақат шифокор айтади.','w','alert'):''}
 ${c('Мумкин','check',t.y[0])}${c('Мумкин эмас','x',t.x[0],'red')}${c('Қандай ейилади?','clock',t.h[0])}
 ${btns(on?btn('Шу столга мос меню',{i:'book',go:'mealplan'}):btn('Шифокорим шу столни айтган',{i:'check',act:'dietAsk',arg:t.n}),on?btn('Столни бекор қилиш',{k:'s',act:'dietOff'}):btn('Бошқа столлар',{k:'s',go:'diets'}))}${DSRC()}`},{get t(){return`${T.dt||S.diet?.n||1}-стол`}});

/* ---- дори курслари: {n, ts:[вақт], from, days (0 — доимий), at — биринчи куни киритилган вақт, note, log:{кун:[тартиб]}} ---- */
const medDay=(m,d=TODAY)=>Math.round((dt(d)-dt(m.from))/DAY)+1, medEnd=m=>m.days?dshift(m.from,m.days-1):'', medOn=(m,d=TODAY)=>d>=m.from&&(!m.days||d<=medEnd(m));
const doses=(d=TODAY)=>S.meds.flatMap((m,i)=>medOn(m,d)?m.ts.map((t,j)=>({i,j,t,m,ok:!!m.log[d]?.includes(j)})).filter(x=>x.ok||d!==m.from||!m.at||x.t>=m.at):[]).sort((a,b)=>a.t.localeCompare(b.t));
/* хабар келишига халақит берадиган созламалар, ҳар бири битта босишда тузатилади */
const medWhen=t=>{const d=new Date(t),k=new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),h=d.toTimeString().slice(0,5);return`${k===TODAY?'бугун':k===dshift(TODAY,1)?'эртага':ddot(k)} ${h}`};
/* ҳар телефон фондаги иловани ўзича тўхтатади: қаерда рухсат берилиши ишлаб чиқарувчига қараб айтилади */
const KEEP=[[/samsung/,'Батарея → Фонда ишлатишни чеклаш → «Ҳеч қачон ухламайдиган иловалар»га Соғлом ҳаётни қўшинг.'],[/xiaomi|redmi|poco/,'«Автоишга тушириш» рўйхатида Соғлом ҳаётни ёқинг.'],[/huawei|honor/,'Соғлом ҳаётни қўлда бошқаришга ўтказинг ва учта рухсатни ҳам ёқинг.'],[/oppo|realme|oneplus|vivo|tecno|infinix|itel|transsion/,'Автоишга тушириш рўйхатида Соғлом ҳаётни ёқинг.']];
const keepHow=()=>KEEP.find(k=>k[0].test(medInfo().brand||''))?.[1]||'';
const medCare=(at='next')=>{const x=medInfo(),hw=keepHow();if(!x[at])return'';return(x.missed?info('Охирги хабар кечикди','Телефон иловани фонда тўхтатган бўлиши мумкин.','r','alert')+btn('Созлашни очиш',{i:'phone',act:'medKeep'}):hw&&!S.keep?info('Илова ёпиқ бўлса ҳам келсин','Телефонингизда битта созламани ёқиш керак.','w','alert')+btn('Созлашни очиш',{i:'phone',act:'medKeep'}):'')+(x.bat===false||x.bg===false?info('Хабар кечикиши мумкин','Телефон батареяни тежаш учун иловани тўхтатиб қўяди.','w','alert')+btn('Рухсат бериш',{i:'sun',act:x.bg===false?'appSet':'batteryOff'}):'')+(x.vol===false?info('Будильник овози ўчиқ','Дори хабари будильник овозида чалинади, ҳозир у нолда.','w','alert')+btn('Овозни ёқиш',{k:'s',i:'snd',act:'soundSet'}):'')+info(`Кейинги хабар: ${medWhen(x[at])}`,'Илова ёпиқ ёки интернет йўқ бўлса ҳам келади.','','bell')};
/* бош саҳифада: вақти келгани дарҳол белгиланади, кейингиси фақат кўрсатилади */
const medHome=()=>{if(!S.meds.length)return row({i:'pill',t:'Дори ичиш',s:'Қўшиб қўйинг, вақтида эслатамиз',act:'medNew'});
 const D=doses(),w=D.filter(x=>!x.ok),n=now(),off=D.length&&(medBad()||!S.rem[3][2]),due=w.filter(x=>x.t<=n),L=due.length?due:w.filter(x=>x.t===w[0].t);
 return`<div class="card mh"><button data-go="meds"><span class="ib ${off?'red':due.length?'or':''}">${ic('pill',24)}</span><span class="tx"><b>Дори ичиш</b><small>${off?'Эслатма ўчиқ, босиб ёқинг':!D.length?'Бугун дори йўқ':w.length?`${D.length-w.length} / ${D.length} ичилди`:'Бугунгиси ичилди'}</small></span>${ic('next',21)}</button>${L.map(x=>`<div class="mhd ${x.t<=n?'due':''}"><span class="tx"><b class="notr">${x.t} • ${esc(x.m.n)}</b><small>${x.t<=n?'Вақти келди':'Кейингиси'}</small></span>${x.t<=n?btn('Ичдим',{act:'medDone',arg:`${x.i}|${x.j}`}):''}</div>`).join('')}</div>`};
/* ---- тайёр соғлом овқат: ҳамкор ошхоналар, рўйхати админдан. Буюртма ва тўлов илова орқали ўтмайди ---- */
const shops=()=>NEWS.shops||[], ppRow=()=>row({i:'food',t:'Тайёр соғлом овқат',s:shops().length?'Уйга етказиб берадиган ошхоналар':'Уйга етказиб бериш, тайёрланмоқда',go:'pp'});
def('pp','Тайёр соғлом овқат','food','food',()=>shops().length?shops().map(x=>`<div class="card" style="display:grid;gap:9px"><div><span class="chip">Ҳамкор</span></div><b style="font-size:20px">${tr(x.t)}</b>${tx(x.b)?`<p style="white-space:pre-line;font-size:17px;line-height:1.45">${tr(x.b)}</p>`:''}${tx(x.area)?`<p style="color:var(--txt2);font-size:16px"><span>Етказиб беради:</span> ${tr(x.area)}</p>`:''}${x.tel?btn('Қўнғироқ қилиш',{i:'phone',act:'call',arg:x.tel}):''}${x.tg?btn('Telegram орқали ёзиш',{k:x.tel?'s':'',i:'share',act:'ppTg',arg:x.tg}):''}</div>`).join('')+info('Буюртмадан олдин сўранг','Ошхона ва илова бошқа-бошқа: таом таркибини биз текширмаганмиз. Қандли диабет, аллергия ёки парҳезингиз бўлса, ошхонага айтинг.','w','alert')
 :info('Ошхоналар ҳали қўшилмаган','Уйга соғлом овқат етказиб берадиган ошхоналар қўшилганда, рақами шу ерда чиқади.','','food')+btn('Ҳафталик менюни очиш',{go:'mealplan'}),{s:'Уйга етказиб бериш'});
const medLen=m=>m.days?`${m.days} кун`:'доимий';
function medGrid(m){const n=m.days||Math.min(30,medDay(m)),a=m.days?m.from:dshift(TODAY,1-n);if(n<1)return'';return`<div class="mgr" role="img" aria-label="Кунлар бўйича қайд">${Array.from({length:n},(_,i)=>{const d=dshift(a,i),k=m.log[d]?.length||0;return`<i class="${k>=m.ts.length?'ok':k?'half':d<TODAY?'no':''} ${d===TODAY?'now':''}"></i>`}).join('')}</div>`}
def('meds','Дори эслатмалари','profile','profile',()=>{const L=doses(),live=S.meds.map((m,i)=>[m,i]),on=live.filter(([m])=>!m.days||TODAY<=medEnd(m)),old=live.filter(([m])=>m.days&&TODAY>medEnd(m));
 const card=([m,i])=>{const k=medDay(m),z=m.days&&k>m.days;return`<div class="card"><div style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:18px"><span style="flex:1;overflow-wrap:anywhere" class="notr">${esc(m.n)}</span><button class="icb" data-act="medEdit" data-arg="${i}" aria-label="Ўзгартириш">${ic('edit',20)}</button><button class="icb" data-act="medDel" data-arg="${i}" aria-label="Эслатмани ўчириш">${ic('trash',20)}</button></div><p style="color:var(--txt2);font-size:16px;margin:2px 0 8px"><span>${m.ts.length} маҳал</span> • <span class="notr">${m.ts.map(esc).join(', ')}</span>${m.note?` • <span class="notr">${esc(m.note)}</span>`:''}</p>
  <p style="font-size:16px;margin-bottom:9px"><b>${z?'Курс тугади':k<1?`${ddot(m.from)} дан бошланади`:m.days?`${k}-кун / ${m.days}`:`${k}-кун • доимий`}</b>${m.days&&!z?` <span style="color:var(--mut)">• ${ddot(medEnd(m))} гача</span>`:''}</p>${medGrid(m)}</div>`};
 const off=medBad()?info('Билдиришнома ўчиқ','Дори вақти келганда телефон хабар бера олмайди.','r','alert')+btn('Билдиришномани ёқиш',{i:'bell',act:'noteOn'}):S.meds.length&&!S.rem[3][2]?info('Дори эслатмаси ўчирилган','Вақти келганда хабар келмайди.','w','alert')+btn('Эслатмани ёқиш',{i:'bell',act:'remT',arg:3}):medCare();
 return`${off}${L.length?sec('Бугун')+L.map(x=>`<div class="row"><span class="ib ${x.ok?'':x.t<=now()?'or':''}">${ic('pill',23)}</span><span class="tx"><b class="notr">${x.t} • ${esc(x.m.n)}</b><small>${x.ok?'Ичилди':x.t<=now()?'Вақти келди':'Кутилмоқда'}</small></span><button class="tick ${x.ok?'on':''}" data-act="medDone" data-arg="${x.i}|${x.j}" aria-pressed="${x.ok}" aria-label="Ичдим">${ic('check',22)}</button></div>`).join(''):S.meds.length?info('Бугун дори йўқ','Навбатдаги кун келганда эслатамиз.','','check'):'<div class="card" style="text-align:center;padding:28px;color:var(--mut)">Эслатма йўқ</div>'}
 ${on.length?sec('Курслар')+on.map(card).join(''):''}${old.length?sec('Тугаган курслар')+old.map(card).join(''):''}
 ${btn('Дори қўшиш',{i:'plus',act:'medNew'})}${!medBad()?btn('Билдиришномани синаб кўриш',{k:'s',i:'bell',act:'medTest'}):''}${APP?'':info('Сайт очиқ туриши керак','Хабар сайт очиқ турганда келади, бошқа ойнада ўтирсангиз ҳам. Сайт ёпиқ бўлса ҳам келиши учун телефонга иловани ўрнатинг.','w','alert')}${info('Шахсий режа','Илова дори ёки дозани танламайди. Белгиланган режани ўзингиз киритинг.')}`},{s:'Фақат шифокор буюрган дорилар'});
const TS=[['08:00'],['08:00','20:00'],['08:00','14:00','20:00'],['08:00','12:00','16:00','20:00']], CRS=[[7,'1 ҳафта'],[15,'15 кун'],[30,'1 ой'],[0,'Доимий']];
const mfNew=()=>({i:-1,n:'',ts:TS[0],from:TODAY,days:7,note:''});
def('medadd','Дори эслатмаси','profile','meds',()=>{const f=T.mf||(T.mf=mfNew()),ch=(l,v,a)=>`<div class="chips wh">${l.map(([k,t])=>`<button class="${k===v?'on':''}" aria-pressed="${k===v}" data-act="${a}" data-arg="${k}">${t}</button>`).join('')}</div>`;
 return`${fld('Дори номи','mn',f.n,{ph:'Шифокор рецептидаги ном',max:60})}
 <div class="fld"><span>Кунига неча маҳал?</span>${ch([1,2,3,4].map(n=>[n,`${n} маҳал`]),f.ts.length,'mfTs')}</div>
 <div class="two">${f.ts.map((t,j)=>fld(`${j+1}-вақт`,'mt'+j,t,{type:'time'})).join('')}</div>
 <div class="fld"><span>Неча кун ичилади?</span>${ch(CRS,f.days,'mfDays')}</div>
 ${T.mo.med||f.note||f.from!==TODAY&&f.i<0||!CRS.some(c=>c[0]===f.days)?`${f.days?fld('Ёки кунлар сони','md',f.days,{im:'numeric',max:3}):''}
 ${f.i<0?`<div class="fld"><span>Қачондан?</span>${ch([[TODAY,'Бугундан'],[dshift(TODAY,1),'Эртадан']],f.from,'mfFrom')}</div>`:''}
 ${fld('Шифокор кўрсатмаси','mk',f.note,{ph:'Масалан, овқатдан кейин',max:120})}`:btn('Бошқа кун сони ёки изоҳ',{k:'s',act:'mfMore'})}<div id="err"></div>
 ${btn('Эслатмани сақлаш',{act:'medSave'})}${info('Эҳтиёт','Дозани ўзгартириш ёки ўтказиб юборилган дозани қоплаш бўйича илова йўриқ бермайди.')}`},{get t(){return T.mf?.i>=0?'Дорини ўзгартириш':'Дори қўшиш'}});
const mfRead=()=>{const f=T.mf,v=id=>$('#'+id)?.value??'';f.n=v('mn').trim();if($('#mk'))f.note=v('mk').trim();f.ts=f.ts.map((t,j)=>v('mt'+j)||t);const d=nval(v('md'));if(f.days&&d>0)f.days=d;return f};

/* ---- поликлиника кўриги: S.kor {id, n, d, t, ev — неча ойда такрор (0 — бир марта), note, ack:[тушунилган эслатмалар]}. Борилгани S.visits тарихига ёзилади ---- */
const hmin=t=>+t.slice(0,2)*60+ +t.slice(3), mhm=m=>`${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
/* эслатма икки марта: бир кун олдин 18:00 да ва ўша куни 2 соат олдин (жуда эрта қабулда 06:30 дан олдин эмас) */
const korT=v=>{const m=hmin(v.t);return[[dshift(v.d,-1),'18:00'],[v.d,mhm(Math.max(0,m-120,Math.min(m-30,390)))]]};
const korKey=(v,j)=>`v${v.id}|${j}|${v.d}|${v.t}`, korN=v=>KN.includes(v.n)?lng(v.n):v.n, korTxt=v=>[v.t,korN(v),v.note].filter(Boolean).join(' • '), korList=()=>[...S.kor].sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t));
const korIn=v=>Math.round((dt(v.d)-dt(TODAY))/DAY), korDay=v=>{const n=korIn(v);return n<0?'Вақти ўтди':n===0?'Бугун':n===1?'Эртага':`Яна ${n} кун`}, korNear=()=>S.kor.some(v=>korIn(v)<=7);
const korRow=()=>{const v=korList()[0];return row({i:'cal',tone:v&&korIn(v)<2?'or':'',t:'Поликлиника кўриги',s:v?`<span>${korDay(v)}</span> • <span class="notr">${ddot(v.d)} ${esc(v.t)}</span>`:'Қачон бориш кераклигини эслатамиз',go:'kor'})};
/* телефонга бериладиган эслатмалар. Дори билан бир хил йўлдан ўтади: илова ёпиқ бўлса ҳам келади */
const korRem=()=>S.rem[4][2]?S.kor.flatMap((v,i)=>korT(v).map(([d,t],j)=>({id:900+i*2+j,t,from:d,to:d,title:lng(j?'Бугун поликлиникага кўрик':'Эртага поликлиникага кўрик'),text:korTxt(v),k:korKey(v,j),done:v.ack?.includes(j)?d:'',ok:lng('Тушундим'),later:lng('10 дақиқадан кейин'),ch:lng('Дори эслатмалари'),wt:lng('Кўрик эслатмаси ёқилган'),wn:lng('Кейингиси')})).filter(x=>x.to>=TODAY)):[];
function korAck(k){S.kor.forEach(v=>[0,1].forEach(j=>{if(korKey(v,j)===k&&!(v.ack||(v.ack=[])).includes(j))v.ack.push(j)}))}
/* браузерда: сайт очиқ турганда */
function korTick(){if(!S.onboard||!S.rem[4][2]||$('#ov'))return;const c=hmin(now()),m=mtRead(),l=S.kor.flatMap(v=>korT(v).map(([d,t],j)=>({v,j,d,a:c-hmin(t),k:korKey(v,j)}))).filter(x=>x.d===TODAY&&x.a>=0&&x.a<180&&!x.v.ack?.includes(x.j)&&m[TODAY+'|'+x.k]===undefined);
 if(!l.length)return;vidClose();const h=x=>x.j?'Бугун поликлиникага кўрик':'Эртага поликлиникага кўрик';l.forEach(x=>{mtSet(TODAY+'|'+x.k,0);webNote(lng(h(x)),korTxt(x.v),x.k)});beep();
 sheet(h(l[0]),l.map(x=>`<div class="card"><b class="notr" style="font-size:20px;overflow-wrap:anywhere">${esc(korTxt(x.v))}</b></div>`).join('')+btn('Тушундим',{act:'close'}))}
const KN=['Терапевт','Қон таҳлили','Кардиолог','Эндокринолог','Кўз шифокори'], KE=[[0,'Бир марта'],[3,'Ҳар 3 ой'],[6,'Ҳар 6 ой'],[12,'Ҳар йили']];
/* ой қўшиш: 31-кун йўқ ойда охирги кун олинади */
const madd=(d,n)=>{const[y,m,k]=d.split('-').map(Number),e=new Date(Date.UTC(y,m-1+n+1,0));return new Date(Date.UTC(y,m-1+n,Math.min(k,e.getUTCDate()))).toISOString().slice(0,10)};
def('kor','Поликлиника кўриги','profile','profile',()=>{const L=korList(),off=!L.length?'':medBad()?info('Билдиришнома ўчиқ','Кўрик куни телефон хабар бера олмайди.','r','alert')+btn('Билдиришномани ёқиш',{i:'bell',act:'noteOn'}):!S.rem[4][2]?info('Кўрик эслатмаси ўчирилган','Вақти келганда хабар келмайди.','w','alert')+btn('Эслатмани ёқиш',{i:'bell',act:'remT',arg:4}):medCare('any');
 return`${off}${L.map(v=>{const i=S.kor.indexOf(v),n=korIn(v);return`<div class="card"><div style="display:flex;gap:8px;align-items:center;font-weight:700;font-size:19px"><span style="flex:1;overflow-wrap:anywhere" class="notr">${esc(korN(v))}</span><button class="icb" data-act="korEdit" data-arg="${i}" aria-label="Ўзгартириш">${ic('edit',20)}</button><button class="icb" data-act="korDel" data-arg="${i}" aria-label="Эслатмани ўчириш">${ic('trash',20)}</button></div>
  <p style="font-size:17.5px;margin:4px 0 12px"><b style="color:var(${n<2?'--warn':'--p'})">${korDay(v)}</b> • <span class="notr">${ddot(v.d)}, ${esc(v.t)}</span>${v.note?`<br><span class="notr" style="color:var(--txt2);overflow-wrap:anywhere">${esc(v.note)}</span>`:''}</p>${n<=0?btn('Кўрикка бордим',{i:'check',act:'korDone',arg:i}):''}</div>`}).join('')||'<div class="card" style="text-align:center;padding:28px;color:var(--mut)">Ҳали кўрик ёзилмаган</div>'}
 ${btns(btn('Кўрик қўшиш',{i:'plus',act:'korNew'}),S.clinic.t?btn('Поликлиникага қўнғироқ',{k:'f',i:'phone',act:'call',arg:S.clinic.t}):btn('Поликлиника рақамини қўшиш',{k:'s',i:'phone',go:'clinicedit'}))}
 ${L.length?info('Икки марта эслатамиз','Бир кун олдин соат 18:00 да ва кўрик куни 2 соат олдин.','','bell'):''}${APP||!L.length?'':info('Сайт очиқ туриши керак','Хабар сайт очиқ турганда келади, бошқа ойнада ўтирсангиз ҳам. Сайт ёпиқ бўлса ҳам келиши учун телефонга иловани ўрнатинг.','w','alert')}
 ${S.visits.length?sec('Борилган кўриклар')+S.visits.map((v,i)=>`<div class="row"><span class="ib">${ic('check',23)}</span><span class="tx"><b class="notr" style="overflow-wrap:anywhere">${esc(v)}</b></span><button class="icb" data-act="visDel" data-arg="${i}" aria-label="Ўчириш">${ic('trash',20)}</button></div>`).reverse().join(''):''}`},{s:'Шифокор кўриги ва таҳлиллар'});
const kfNew=()=>({i:-1,n:'',d:dshift(TODAY,1),t:'09:00',ev:0,note:''});
def('koradd','Кўрик','profile','kor',()=>{const f=T.kf||(T.kf=kfNew()),ch=(l,v,a)=>`<div class="chips wh">${l.map(([k,t])=>`<button class="${k===v?'on':''}" aria-pressed="${k===v}" data-act="${a}" data-arg="${k}">${t}</button>`).join('')}</div>`;
 return`<div class="fld"><span>Қайси шифокор ёки таҳлил?</span>${ch(KN.map(k=>[k,k]),f.n,'kfN')}</div>${fld('Ёки ўзингиз ёзинг','kn',KN.includes(f.n)?'':f.n,{ph:'Масалан, УТТ',max:60})}
 ${fld('Қайси куни?','kd',f.d,{type:'date'})}${fld('Соат нечада?','kt',f.t,{type:'time'})}
 <div class="fld"><span>Қайта кўрик (шифокор айтган бўлса)</span>${ch(KE,f.ev,'kfE')}</div>
 ${fld('Изоҳ','kk',f.note,{ph:'Масалан, таҳлил қоғозини олиш',max:120})}<div id="err"></div>${btn('Эслатмани сақлаш',{act:'korSave'})}${info('Навбат олинмайди','Бу фақат эслатма. Қабулга поликлиниканинг ўзида ёки телефон орқали ёзиласиз.')}`},{get t(){return T.kf?.i>=0?'Кўрикни ўзгартириш':'Кўрик қўшиш'}});
const kfRead=()=>{const f=T.kf,v=id=>$('#'+id)?.value.trim()??'';if(v('kn'))f.n=v('kn');else if(!KN.includes(f.n))f.n='';f.d=v('kd');f.t=v('kt');f.note=v('kk');return f};

/* ---- йўриқнома: бош саҳифадаги жойларни бирма-бир кўрсатади ---- */
const TOUR=[['.aigo','AI ёрдамчи','Саволингиз бўлса, шу ерни босиб ёзинг ёки гапиринг.'],['.calc','Бугунги калория','Нима есангиз, суратга олинг ёки ёзинг. Яна қанча ейиш мумкинлиги шу ерда чиқади.'],['[data-act=quick]','Бугунги 4 иш','Бажарган ишингизнинг ўнг томондаги белгисини босинг.'],['#tabs','Пастдаги меню','Саломатлик: қанд ва босим. Овқат: меню ва парҳез. Фаоллик: қадам ва машқ. Профиль: дорилар ва созламалар.']];
const tourEnd=()=>$('#tour')?.remove();
function tour(i=0){tourEnd();if(cur!=='home')return;const l=TOUR.filter(x=>$('#scr '+x[0]));if(i>=l.length)return;const[q,t,s]=l[i],scr=$('#scr');let e=$('#scr '+q);if(q.includes('quick'))e=e.closest('.row');
 e.scrollIntoView({block:'center'});const R=scr.getBoundingClientRect(),k=R.width/scr.offsetWidth||1,r=e.getBoundingClientRect(),y=(r.top-R.top)/k-6,h=r.height/k+12,low=y+h/2>scr.offsetHeight/2,d=document.createElement('div');d.id='tour';
 d.innerHTML=`<i style="left:${(r.left-R.left)/k-6}px;top:${y}px;width:${r.width/k+12}px;height:${h}px"></i><div role="dialog" aria-modal="true" aria-label="${t}" style="${low?`bottom:${scr.offsetHeight-y+12}px`:`top:${y+h+12}px`}"><small>${i+1} / ${l.length}</small><b>${t}</b><p>${s}</p><div class="two">${i<l.length-1?btn('Ёпиш',{k:'s',act:'tourEnd',c:'nar'}):''}${btn(i<l.length-1?'Давом этиш':'Тушунарли',{act:'tourGo',arg:i+1,c:'nar'})}</div></div>`;
 scr.append(d);applyLang(d);$('.btn.p',d).focus({preventScroll:true})}
const tourFirst=()=>{if(S.onboard&&!S.guide&&cur==='home'){S.guide=1;save();setTimeout(()=>tour(0),30)}};
/* ---- кўриниш: ёруғ ёки тунги ---- */
const dark=()=>S.theme==='dark';

const A6={
 mday(d){T.md=d;cur==='menuday'?draw():go('menuday')},
 mEat(k){k=+k;const i=ate(k),x=dayItems(TODAY).find(y=>y.k===k);if(i>=0){S.meals.splice(i,1);upd();return toast('Белги олиб ташланди')}if(!x)return;S.meals.push({slot:x.slot,name:x.t,unit:(x.g||x.p.reduce((a,p)=>a+p[1],0))+' г',kcal:x.kc,mn:k});if(k===3)S.veg=true;upd();toast('Кундаликка сақланди')},
 mSwap(k){k=+k;const d=T.md||TODAY,c=dayMenu(d).day[k];T.sw=k;sheet(`${SLOT[k]}: алмаштириш`,MENU.dishes.filter(x=>x.s.includes(k)&&dishOk(x)).map(x=>`<button class="row" data-act="mSet" data-arg="${x.id}">${pic(x.id,'sm')}<span class="tx"><b>${x.t[0]}</b><small>~${num(dishK(x))} ккал</small></span>${x===c?ic('check',21,'ok'):ic('next',21)}</button>`).join(''))},
 mSet(id){const d=T.md||TODAY,k=T.sw;S.mn[d]={...S.mn[d],[k]:id};const i=d===TODAY?ate(k):-1;if(i>=0){S.meals.splice(i,1);A.mEat(k)}closeOv();upd();toast('Меню янгиланди')},
 mShop(){const m=dayMenu(T.md||TODAY),l=[...m.day.flatMap(x=>Object.keys(x.p)),...(m.v?[m.v]:[])].map(i=>MENU.ingr[i].t[0]).concat(m.f.id==='olmab'?'Олма':m.f.t[0]).map(s=>s.replace(/\s*\(.*\)/,'')),a=[...new Set(l)].filter(n=>!S.shop.some(x=>x[0].toLowerCase()===n.toLowerCase()));a.forEach(n=>S.shop.push([n,0]));upd();toast(a.length?`Харид рўйхатига ${a.length} та маҳсулот қўшилди`:'Ҳаммаси рўйхатда бор')},
 dietOpen(n){T.dt=+n;cur==='diet'?draw():go('diet')},
 dietAsk(n){sheet(`${n}-столни танлайсизми?`,`<p>Бу столни сизга шифокор буюрган бўлсагина танланг. Ҳафталик меню шунга мосланади.</p>${btns(btn('Ҳа, шифокор айтган',{act:'dietSet',arg:n}),btn('Йўқ',{k:'s',act:'close'}))}`)},
 dietSet(n){S.diet={n:+n,d:TODAY};S.mn={};T.dt=+n;closeOv();upd();toast('Стол сақланди, меню мосланди')},dietOff(){const o=S.diet;S.diet=null;S.mn={};upd();toast('Стол бекор қилинди',()=>S.diet=o)},
 more(k){T.mo[k]=!T.mo[k];upd()},mfMore(){mfRead();T.mo.med=1;upd()},
 medNew(){T.mo.med=0;T.mf=mfNew();go('medadd')},medEdit(i){const m=S.meds[i];T.mf={i:+i,n:m.n,ts:[...m.ts],from:m.from,days:m.days,note:m.note};go('medadd')},
 mfTs(n){mfRead();T.mf.ts=TS[n-1];upd()},mfDays(n){mfRead();T.mf.days=+n;upd()},mfFrom(d){mfRead();T.mf.from=d;upd()},
 medSave(){const raw=$('#md')?.value,f=mfRead();if(!f.n)return fail('Рецептдаги номни киритинг','mn');const b=f.ts.findIndex(t=>!okT(t));if(b>=0)return fail('Вақтни 08:00 шаклида киритинг','mt'+b);if(new Set(f.ts).size<f.ts.length)return fail('Вақтлар бир хил бўлмасин','mt0');
  if(raw!=null&&!(Number.isInteger(nval(raw))&&lim(nval(raw),1,365)))return fail('Кунлар 1–365 оралиғида бўлсин','md');
  const ts=[...f.ts].sort(),o=S.meds[f.i];if(o){if(o.ts.length!==ts.length)delete o.log[TODAY];Object.assign(o,{n:f.n,ts,days:f.days,note:f.note})}else S.meds.push({n:f.n,ts,from:f.from,days:f.days,note:f.note,at:f.from===TODAY?new Date(Math.max(Date.now()-6e5,new Date().setHours(0,0,0,0))).toTimeString().slice(0,5):'',log:{}});
  S.rem[3][2]=1;T.mf=null;T.batAsk=1;askNotify();go('meds');stack=stack.filter(x=>x!=='medadd'&&x!=='meds');{const n=medInfo().next;toast(n?`Сақланди. Хабар ${medWhen(n)} да келади`:'Эслатма сақланди')}if(APP&&!medBad())batAsk()},
 medKeep(){sheet('Илова ёпиқ бўлса ҳам келсин',`<p style="font-size:17.5px;line-height:1.45">${keepHow()||'Батарея бўлимида Соғлом ҳаёт учун чекловни олиб ташланг.'}</p>${btns(btn('Созламани очиш',{act:'keepGo'}),btn('Кейинроқ',{k:'s',act:'close'}))}`)},keepGo(){S.keep=1;closeOv();upd();N.autoStart()},batteryOff(){closeOv();N.batteryOff()},appSet(){N.appSettings()},soundSet(){N.soundSettings()},
 noteOn(){if(APP)return N.noteOn();if(Notification.permission==='default')return askNotify();sheet('Билдиришнома тақиқланган',`<p>Браузерда манзил ёнидаги қулф белгисини босинг, «Билдиришномалар» (Notifications) га рухсат беринг ва саҳифани янгиланг.</p>${btn('Тушундим',{act:'close'})}`)},medTook,medLater,
 medTest(){if(!APP){setTimeout(()=>{webNote(lng('Синов хабари'),lng('Дори вақти келганда хабар шундай чиқади.'));beep();sheet('Синов хабари',`<p>Дори вақти келганда хабар шундай чиқади.</p>${btn('Тушундим',{act:'close'})}`)},10000);return toast('10 сониядан кейин хабар келади')}N.medTest(lng('Синов хабари'),lng('Дори вақти келганда хабар шундай чиқади.'),lng('Дори эслатмалари'));toast('Экранни ўчиринг, 10 сониядан кейин хабар келади')},
 medDone(a){const[i,j]=a.split('|').map(Number),m=S.meds[i],l=m.log[TODAY]||(m.log[TODAY]=[]),k=l.indexOf(j);k<0?l.push(j):l.splice(k,1);upd();k<0?toast('Қайд сақланди',()=>{const q=l.indexOf(j);if(q>=0)l.splice(q,1)}):toast('Белги олиб ташланди')},
 ppTg(t){if(!TG.test(t))return;const u='https://t.me/'+t;APP?N.site(u):window.open(u,'_blank','noopener')},
 medDel(i){const m=S.meds.splice(i,1)[0];upd();toast('Эслатма ўчирилди',()=>S.meds.splice(i,0,m))},
 korNew(){T.kf=kfNew();go('koradd')},korEdit(i){const v=S.kor[i];if(!v)return;T.kf={i:+i,n:v.n,d:v.d,t:v.t,ev:v.ev,note:v.note};go('koradd')},kfN(n){kfRead();T.kf.n=n;$('#kn').value='';upd()},kfE(n){kfRead();T.kf.ev=+n;upd()},
 korSave(){const f=kfRead();if(!f.n)return fail('Шифокор ёки таҳлилни танланг','kn');if(!/^\d{4}-\d\d-\d\d$/.test(f.d)||f.d<TODAY)return fail('Бугунги ёки кейинги кунни танланг','kd');if(f.d>dshift(TODAY,1100))return fail('Сана жуда узоқ','kd');if(!okT(f.t))return fail('Вақтни 09:00 шаклида киритинг','kt');if(f.d===TODAY&&f.t<=now())return fail('Бу вақт ўтиб кетган','kt');
  const o=S.kor[f.i],x={n:f.n,d:f.d,t:f.t,ev:f.ev,note:f.note};if(o){if(o.d!==x.d||o.t!==x.t)o.ack=[];Object.assign(o,x)}else S.kor.push({id:Date.now(),...x,ack:[]});
  S.rem[4][2]=1;T.kf=null;T.batAsk=1;askNotify();go('kor');stack=stack.filter(s=>s!=='koradd'&&s!=='kor');toast('Кўрик сақланди');if(APP&&!medBad())batAsk()},
 korDone(i){const v=S.kor[i];if(!v)return;const k=JSON.stringify(v),h=`${ddot(v.d)} • ${korN(v)}`;S.visits.push(h);let nx='';if(v.ev){let d=madd(v.d,v.ev);while(d<=TODAY)d=madd(d,v.ev);nx=d;Object.assign(v,{d,ack:[]})}else S.kor.splice(i,1);upd();toast(nx?`Қайд сақланди. Кейингиси: ${ddot(nx)}`:'Қайд сақланди',()=>{S.visits.splice(S.visits.lastIndexOf(h),1);const o=JSON.parse(k);if(v.ev)Object.assign(v,o);else S.kor.splice(i,0,o)})},
 korDel(i){const v=S.kor.splice(i,1)[0];upd();toast('Эслатма ўчирилди',()=>S.kor.splice(i,0,v))},
 tour(){go('home',false);setTimeout(()=>tour(0),30)},tourGo(i){tour(+i)},tourEnd,
 theme(){S.theme=dark()?'light':'dark';upd();toast(dark()?'Тунги режим ёқилди':'Ёруғ режим ёқилди')},
};
