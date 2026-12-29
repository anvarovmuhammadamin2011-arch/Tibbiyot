/* Google орқали кириш. Иловада телефон браузери очилади, вебда шу саҳифа Google'га ўтиб қайтади.
   Сервер созланмаган бўлса (T.gOn йўқ), тугмалар кўринмайди ва ҳаммаси аввалгидек ишлайди. */
const GK='soglom_google', GV='soglom_google_v', GA='soglom_google_ai';
const gGet=k=>{try{return localStorage.getItem(k)||''}catch{return''}},gPut=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch{}};
let gU;
/* {name,email} ёки null. Вебда калит ҳам шу ёзувда, S'га ва экспортга тушмайди */
const gUser=()=>{if(gU===undefined)try{const j=JSON.parse((APP?N.gUser():gGet(GK))||'null');gU=j&&typeof j.email==='string'?j:null}catch{gU=null}return gU};
const gTok=()=>APP?'':gUser()?.token||'';
const GLOGO='<svg width="21" height="21" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
const gShow=()=>!!T.gOn&&!gUser();
const gBtn=()=>gShow()?`<button class="btn s" data-act="gIn"${T.gBusy?' disabled':''}>${GLOGO}${T.gBusy?'Кириляпти…':'Google орқали кириш'}</button>`:'';
window.onGoogleCfg=on=>{T.gOn=!!on;if(['welcome','profile','assistant','privacy'].includes(cur)&&!$('#ov')&&!$('#cq')?.value)draw(1)};
/* 1: кирилди, 0: бекор қилинди, -1: интернет йўқ */
window.onGoogle=r=>{T.gBusy=0;gU=undefined;const ai=gGet(GA);gPut(GA,'');const u=r===1&&gUser();if(!u){if(cur!=='assistant'||!T.cBusy)draw(1);return toast(r===-1?'Интернетга уланиб бўлмади':'Google орқали кирилмади')}
  T.gOn=true;const on=ai&&!minor();if(on){S.aiChat=1;S.aiOk=true}if(!S.onboard&&!S.profile.name)S.profile.name=u.name;save();closeOv();cur==='welcome'?go('disclaimer'):draw(1);toast(on?'Google орқали кирдингиз. Gemini ёқилди':'Google орқали кирдингиз')};
const gB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const gCfg=()=>{if(APP)N.gCfg();else if(AIWEB)fetch('/api/google?cfg=1').then(r=>r.ok?r.json():{}).then(j=>onGoogleCfg(j.on===true),()=>{})};
/* вебда Google'дан қайтиш: /#g=чипта */
function gBack(){const m=!APP&&location.hash.match(/^#g=([\w-]*)$/);if(!m)return;history.replaceState(null,'',location.pathname);const v=gGet(GV);gPut(GV,'');if(!v||m[1].length<60)return setTimeout(()=>onGoogle(0),0);T.gBusy=1;
  fetch('/api/google',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({ticket:m[1],verifier:v})}).then(async r=>{const j=r.ok?await r.json():null;if(j?.token)gPut(GK,JSON.stringify({token:j.token,name:j.name,email:j.email}));onGoogle(j?.token?1:0)},()=>onGoogle(-1))}
const A5={
 /* рухсат ва кириш битта ойнада: рози бўлса, кирган заҳоти Gemini ёқилади. Белги GA браузерга ўтиб қайтгунча сақланади */
 gIn(){if(!aiReady()||minor()||S.aiChat===1)return A.gGo();sheet('Google орқали кириш',`<p><b>Кирсангиз, Gemini ўзи ёқилади. Калит керак эмас.</b></p>${CONSENT()}<p>Таом расми ёки номини юборсангиз, улар ҳам Gemini’га кетади. Расмга одам ёки ҳужжат тушмасин.</p>${btns(btn('Розиман, кириш',{act:'gAi'}),btn('AI’сиз кириш',{k:'s',act:'gGo'}))}`)},
 gAi(){A.gGo(1)},
 async gGo(ai){gPut(GA,ai===1?'1':'');closeOv();if(APP)return N.gStart();const v=gB64(crypto.getRandomValues(new Uint8Array(32))),h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));gPut(GV,v);save();location.href='/api/google?ch='+gB64(h)},
 gAcc(){const u=gUser();if(u)sheet('Google ҳисоби',`<p class="notr"><b>${esc(u.name)}</b><br>${esc(u.email)}</p><p>Исм ва почтангиз фақат шу телефонда туради, серверимизда сақланмайди. Ҳисобдан чиқсангиз, кундалигингиз ўчмайди.</p>${btn('Ҳисобдан чиқиш',{k:'s',act:'gOut'})}`)},
 gOut(){gDrop();closeOv();upd();toast('Google ҳисобидан чиқдингиз')},
};
const gDrop=()=>{APP?N.gOut():(gPut(GK,''),gPut(GV,''),gPut(GA,''));gU=undefined};
