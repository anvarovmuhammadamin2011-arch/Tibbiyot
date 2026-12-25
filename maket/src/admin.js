/* Админ саҳифаси. Ҳамма матн textContent/value орқали чиқади, innerHTML ишлатилмайди */
const TYPES={news:'Yangilik',weather:'Ob-havo',advice:'Maslahat',warn:'Ogohlantirish',veg:'Sabzavot'}, API='/api/content';
const TPL=[['Yomg‘ir','weather',3,'Ёмғирли кунларда эҳтиёт бўлинг','Осторожно в дождливые дни','Йўл сирпанчиқ. Сирпанмайдиган пойабзал кийинг, соябон олинг ва шошилмай юринг.','Дорога скользкая. Наденьте нескользкую обувь, возьмите зонт и не спешите.'],['Issiq','warn',3,'Кун жуда иссиқ','Сильная жара','11:00 дан 17:00 гача офтобда юрманг. Сувни оз-оздан тез-тез ичинг, машқни эрталабга ёки кечга қолдиринг.','С 11:00 до 17:00 не гуляйте на солнце. Пейте воду часто и понемногу, занятия перенесите на утро или вечер.'],['Muzlama','warn',3,'Йўллар яхлаган','На дорогах гололёд','Ҳовлида ва зинада эҳтиёт бўлинг. Бугун юришни уй ичидаги машққа алмаштириш мумкин.','Осторожно во дворе и на лестнице. Сегодня прогулку можно заменить занятием дома.']];
const $=s=>document.querySelector(s), M=$('#m');
let D={items:[],videos:[],off:[]}, etag='', tab='items', dirty=false;
const el=(t,p={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(p))k==='on'?Object.entries(v).forEach(([n,f])=>e.addEventListener(n,f)):k in e&&k!=='list'?e[k]=v:e.setAttribute(k,v);e.append(...c.flat().filter(x=>x!=null&&x!==false));return e};
const btn=(t,f,c='',p={})=>el('button',{type:'button',className:c,textContent:t,on:{click:f},...p});
const fld=(t,e)=>el('label',{},t,e), show=(...c)=>{M.replaceChildren(...c.flat().filter(Boolean));scrollTo(0,0)};
let mt;const msg=t=>{const m=$('#msg');m.textContent=t;m.hidden=false;clearTimeout(mt);mt=setTimeout(()=>m.hidden=true,4500)};
const day=(n=0)=>new Date(Date.now()+5*36e5+n*864e5).toISOString().slice(0,10), dd=s=>s.split('-').reverse().join('.');
async function call(url,method='GET',b){let r,j={};try{r=await fetch(url,{method,credentials:'same-origin',headers:b?{'content-type':'application/json'}:{},body:b?JSON.stringify(b):undefined})}catch{return{code:0,err:'Internet yo‘q'}}try{j=await r.json()}catch{}return{...j,code:r.status,err:r.ok?'':lat(j.err||'Xatolik '+r.status)}}

/* ---- кириш ---- */
function login(ready=true){$('#out').hidden=true;const p=el('input',{type:'password',autocomplete:'current-password',maxLength:200,required:true}),e=el('div'),b=el('button',{textContent:'Kirish'});
 show(el('form',{className:'card',on:{submit:async ev=>{ev.preventDefault();b.disabled=true;const r=await call('/api/login','POST',{password:p.value});b.disabled=false;if(!r.err)return load();p.value='';e.replaceChildren(el('div',{className:'err',role:'alert',textContent:r.err}))}}},el('h1',{textContent:'Kirish'}),!ready&&el('div',{className:'err',textContent:'Vercel sozlamasida ADMIN_PASSWORD kiritilmagan yoki 12 belgidan qisqa.'}),fld('Parol',p),e,b));p.focus()}
async function load(){const r=await call(API+'?all=1');if(r.code===401)return login();if(r.err)return show(el('div',{className:'err',textContent:r.err}),el('div',{className:'btns'},btn('Qayta urinish',load)));D=r.data;etag=r.etag;$('#out').hidden=false;list()}
async function save(next,ok){const r=await call(API,'PUT',{data:next,etag});if(r.code===401){msg('Kirish vaqti tugagan, qayta kiring');login();return false}if(r.err){msg(r.err);return false}D=next;etag=r.etag;dirty=false;list();msg(ok+' Ilovada 5 daqiqagacha chiqadi.');return true}
const put=(k,x,old)=>({...D,[k]:old?D[k].map(y=>y.id===old?x:y):[x,...D[k]]}), del=(k,id)=>({...D,[k]:D[k].filter(x=>x.id!==id)});

/* ---- рўйхат ---- */
const tabs=()=>el('div',{className:'btns',role:'group','aria-label':'Bo‘limlar'},[['items','Yangilik va maslahat'],['videos','Videolar']].map(([k,t])=>btn(t,()=>{tab=k;list()},'s',{'aria-pressed':String(tab===k)})));
const state=x=>!x.pub?['Qoralama','tag o']:x.to&&x.to<day()?['Muddati tugagan','tag o']:x.from&&x.from>day()?[dd(x.from)+' dan chiqadi','tag w']:['Ilovada ko‘rinyapti','tag'];
const tag=([t,c])=>el('span',{className:c,textContent:t}), name=x=>x.t.cy?lat(x.t.cy):x.t.ru;
function list(){dirty=false;if(tab==='items')return show(tabs(),el('div',{className:'card'},el('h2',{textContent:'Yangi yozuv'}),el('div',{className:'btns'},btn('Bo‘sh yozuv',()=>item()),TPL.map(t=>btn(t[0],()=>item({type:t[1],t:{cy:t[3],ru:t[4]},b:{cy:t[5],ru:t[6]},from:day(),to:day(t[2]-1),pub:false}),'s')))),
  D.items.length?D.items.map(x=>el('div',{className:'it'},el('div',{},tag(state(x)),' ',el('span',{className:'mut',textContent:TYPES[x.type]+(x.to?` • ${dd(x.to)} gacha`:'')}),el('b',{textContent:name(x)})),btn('Tahrirlash',()=>item(x,x.id),'s'))):el('p',{className:'mut',textContent:'Hali yozuv yo‘q.'}));
 const cust=new Set(D.videos.map(v=>v.id));
 show(tabs(),el('div',{className:'card'},el('h2',{textContent:'YouTube videosi qo‘shish'}),el('p',{className:'mut',textContent:'«Kasallikdan butunlay davolaydi» degan videolarni qo‘ymang. Avval videoni oxirigacha ko‘rib chiqing.'}),el('div',{className:'btns'},btn('Video qo‘shish',()=>video()))),
  D.videos.map(x=>el('div',{className:'it'},thumb(x.id),el('div',{},tag(x.pub?['Ilovada ko‘rinyapti','tag']:['Qoralama','tag o']),el('b',{textContent:name(x)}),el('span',{className:'mut',textContent:lat(SECTIONS.find(s=>s.id===x.s).t[0])})),btn('Tahrirlash',()=>video(x,x.id),'s'))),
  el('h2',{textContent:'Ilova bilan kelgan videolar'}),BUILTIN.filter(v=>!cust.has(v.id)).map(v=>{const h=D.off.includes(v.id);return el('div',{className:'it'},el('div',{},el('b',{textContent:lat(v.t[0])}),el('span',{className:'mut',textContent:`${v.by} • ${lat(SECTIONS.find(s=>s.id===v.s).t[0])}`})),btn(h?'Ko‘rsatish':'Yashirish',e=>{e.target.disabled=true;save({...D,off:h?D.off.filter(i=>i!==v.id):[...D.off,v.id]},h?'Video qaytarildi.':'Video yashirildi.').then(k=>{if(!k)e.target.disabled=false})},h?'':'s'))}));
}
const thumb=id=>el('img',{src:`https://i.ytimg.com/vi/${id}/mqdefault.jpg`,alt:'',width:84,height:47});

/* ---- таҳрирлаш ---- */
const inp=(v,p={})=>el(p.rows?'textarea':'input',{value:v||'',...p}), pick=(v,o)=>{const s=el('select',{},o.map(([k,t])=>el('option',{value:k,textContent:t})));s.value=v;return s};
const foot=(k,old,go,ok)=>{const b=btn('Saqlash',async()=>{const x=go();if(!x)return;b.disabled=true;await save(put(k,x,old),ok);b.disabled=false});return el('div',{className:'btns'},b,btn('Bekor qilish',()=>{if(!dirty||confirm('Yozganlaringiz saqlanmaydi. Chiqasizmi?'))list()},'s'),old&&btn('O‘chirish',()=>{if(confirm('Yozuv butunlay o‘chirilsinmi? Qaytarib bo‘lmaydi.'))save(del(k,old),'O‘chirildi.')},'d'))};
const form=(...c)=>{show(el('div',{className:'card',on:{input:()=>dirty=true}},...c))};
function item(x={type:'news',t:{},b:{},from:day(),to:'',pub:false},old){
 const ty=pick(x.type,Object.entries(TYPES)),tc=inp(x.t.cy,{maxLength:120}),tr=inp(x.t.ru,{maxLength:120}),bc=inp(x.b.cy,{rows:5,maxLength:2000}),br=inp(x.b.ru,{rows:5,maxLength:2000}),f=inp(x.from,{type:'date'}),t=inp(x.to,{type:'date'}),p=el('input',{type:'checkbox',checked:x.pub}),pr=el('div',{className:'pre'}),up=()=>pr.textContent=(lat(tc.value)+'\n\n'+lat(bc.value)).trim()||'—';
 [tc,bc].forEach(e=>e.addEventListener('input',up));up();
 form(el('h1',{textContent:old?'Yozuvni tahrirlash':'Yangi yozuv'}),fld('Turi',ty),fld('Sarlavha, kirillcha',tc),fld('Matn, kirillcha',bc),el('div',{},el('p',{className:'mut',textContent:'Lotincha o‘zi chiqadi:'}),pr),fld('Sarlavha, ruscha',tr),fld('Matn, ruscha',br),el('div',{className:'two'},fld('Qaysi kundan',f),fld('Qaysi kungacha (bo‘sh bo‘lsa, doim)',t)),el('label',{className:'chk'},p,'Chop etish (belgilanmasa, qoralama bo‘lib turadi)'),
  foot('items',old,()=>{const v=[tc,tr,bc,br].map(e=>e.value.trim());if(!v[0]&&!v[1])return msg('Sarlavhani yozing'),tc.focus();if(!v[2]&&!v[3])return msg('Matnni yozing'),bc.focus();if(f.value&&t.value&&t.value<f.value)return msg('Tugash sanasi boshlanishdan oldin'),t.focus();if(p.checked&&(!v[1]||!v[3])&&!confirm('Ruscha matn to‘liq emas, rus tilida kirillcha ko‘rinadi. Davom etasizmi?'))return;
   return{id:old||Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:ty.value,t:{cy:v[0],la:lat(v[0]),ru:v[1]},b:{cy:v[2],la:lat(v[2]),ru:v[3]},from:f.value,to:t.value,pub:p.checked}},'Saqlandi.'));
}
const ytId=s=>{s=s.trim();if(/^[\w-]{11}$/.test(s))return s;try{const u=new URL(s),h=u.hostname.replace(/^(www|m|music)\./,''),i=h==='youtu.be'?u.pathname.slice(1):h==='youtube.com'?u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]:'';return/^[\w-]{11}$/.test(i||'')?i:''}catch{return''}};
function video(x={id:'',s:'life',l:'uz',min:'',by:'',t:{},pub:false},old){
 const u=inp(x.id&&'https://youtu.be/'+x.id,{type:'url',placeholder:'https://youtu.be/…'}),s=pick(x.s,SECTIONS.map(a=>[a.id,lat(a.t[0])])),l=pick(x.l,[['uz','O‘zbekcha'],['ru','Ruscha']]),mn=inp(String(x.min||''),{inputMode:'numeric',maxLength:3}),by=inp(x.by,{maxLength:60}),tc=inp(x.t.cy,{maxLength:120}),tr=inp(x.t.ru,{maxLength:120}),p=el('input',{type:'checkbox',checked:x.pub}),pv=el('div'),up=()=>{const i=ytId(u.value);pv.replaceChildren(...(i?[thumb(i)]:[]))};u.addEventListener('input',up);up();
 form(el('h1',{textContent:old?'Videoni tahrirlash':'Yangi video'}),fld('YouTube havolasi',u),pv,fld('Nomi, kirillcha',tc),fld('Nomi, ruscha',tr),el('div',{className:'two'},fld('Bo‘lim',s),fld('Video tili',l),fld('Necha daqiqa',mn),fld('Kanal nomi',by)),el('label',{className:'chk'},p,'Chop etish (belgilanmasa, qoralama bo‘lib turadi)'),
  foot('videos',old,()=>{const id=ytId(u.value),c=tc.value.trim(),r=tr.value.trim();if(!id)return msg('YouTube havolasi noto‘g‘ri'),u.focus();if(!c&&!r)return msg('Video nomini yozing'),tc.focus();if(id!==old&&D.videos.some(v=>v.id===id))return msg('Bu video allaqachon qo‘shilgan'),u.focus();
   return{id,s:s.value,l:l.value,min:Math.min(600,parseInt(mn.value)||0),by:by.value.trim(),t:{cy:c,la:lat(c),ru:r},pub:p.checked}},'Saqlandi.'));
}
$('#out').onclick=async()=>{const r=await call('/api/login','DELETE');r.err?msg(r.err):login()};
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
call('/api/login').then(r=>r.ok?load():r.err?show(el('div',{className:'err',textContent:r.err})):login(r.ready));
