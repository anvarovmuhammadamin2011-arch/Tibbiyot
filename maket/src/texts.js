/* Админ таҳрирлай оладиган матнлар: майдонлар ва чегаралар. Илова, админ саҳифаси ва йиғишда бир хил ишлатилади.
   Инсульт, хавфли белгилар, чегаралар ва режа тартиби бу ерда атайлаб йўқ: улар фақат янги APK билан ўзгаради */
const SPEC={dis:[['t','Номи',120],['a','Қисқача тушунтириш',600],['test','Нимани текшириш керак',300],['doc','Қайси шифокор',200],['hab','Кунлик одатлар',200,1]],
 veg:[['t','Номи',120],['how','Қандай ейилади',600]],rec:[['ing','Масаллиқлар',600],['st','Тайёрлаш',300,1]],
 plan:Object.keys(PLANS.tasks).flatMap(k=>[[k+'_t',PLANS.tasks[k].t[0],120],[k+'_s','Изоҳи',200]])};
const okPair=(p,n)=>Array.isArray(p)&&p.length===2&&p.every(s=>typeof s==='string'&&s.length<=n)&&!!p[0].trim();
function okText(key,v){const s=SPEC[key.split(':')[0]];return!!s&&!!v&&key!=='dis:stroke'&&s.every(([f,,n,l])=>l?Array.isArray(v[f])&&v[f].length>0&&v[f].length<=12&&v[f].every(p=>okPair(p,n)):okPair(v[f],n))&&(key!=='plan'||v.walk_t.every(x=>!x||x.includes('{n}')))}
/* 1.10 > 1.9: нуқта билан бўлиб, сон қилиб солиштирилади */
const VER=/^\d{1,3}(\.\d{1,3}){1,2}$/, newer=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0}return false};
/* ҳамкор ошхона рақами ва Telegram номи: илова бошқа ҳеч қандай ҳаволани очмайди */
const TEL=/^\+998\d{9}$/, TG=/^[A-Za-z]\w{4,31}$/;
/* APK фақат шу икки жойдан: пароль ўғирланса ҳам, бегона дастурга ҳавола қўйиб бўлмасин */
const APKURL=/^https:\/\/(github\.com\/anvarovmuhammadamin2011-arch\/Tibbiyot\/releases\/(?!.*\.\.)[\w.\/-]{1,150}|tibbiyot-eta\.vercel\.app\/[\w-][\w.-]{0,80}\.apk)$/;
