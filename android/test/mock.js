/* Браузерда APK муҳитини тақлид қилади: window.Native ўрнига. Фақат синов учун. */
window.__log=[];window.__steps={on:false,cad:0,days:{}};window.__key=false;window.__ai=null;
window.Native=new Proxy({
  stepsOk:()=>true,steps:()=>JSON.stringify(__steps),stepStart(){__steps.on=true;setTimeout(()=>onSteps(true),0)},stepStop(){__steps.on=false},stepClear(){__steps={on:false,cad:0,days:{}}},
  sleep:()=>window.__sleep||'',version:()=>'1.2',news(){__log.push(['news']);if(window.__news)setTimeout(()=>onNews(200,__news),10)},newsJob(...a){__log.push(['newsJob',...a])},video(...a){__log.push(['video',...a])},
  notifyOk:()=>true,reminders(j,c){__log.push(['reminders',j,c]);return true},hasKey:()=>__key,setKey(k){__key=!!k;return true},canSay:()=>false,
  ai(id,m,b){__log.push(['ai',m,b.length]);setTimeout(()=>{const r=__ai?__ai(m,b):[200,JSON.stringify({candidates:[{content:{parts:[{text:'{"items":[{"name":"Палов","grams":300,"kcal_per_100g":190},{"name":"<b>Ачичуқ</b>","grams":120,"kcal_per_100g":35},{"name":"bad","grams":-5,"kcal_per_100g":100}],"confidence":"medium"}'}]}}]})];onAi(id,...r)},20)},
},{get:(t,k)=>t[k]||((...a)=>{__log.push([k,...a])})});
window.__err=[];addEventListener('error',e=>__err.push(e.message+' @'+(window.cur||'')));addEventListener('unhandledrejection',e=>__err.push('rej '+e.reason));
/* сохта камера: тарелка расми */
if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{if(window.__nocam)throw new DOMException('x','NotAllowedError');const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');const d=()=>{x.fillStyle='#b98a4a';x.fillRect(0,0,800,600);x.fillStyle='#fff';x.beginPath();x.arc(400,300,230,0,7);x.fill();x.fillStyle='#d99b3a';x.beginPath();x.arc(400,300,170,0,7);x.fill()};d();setInterval(d,100);return c.captureStream(15)};
