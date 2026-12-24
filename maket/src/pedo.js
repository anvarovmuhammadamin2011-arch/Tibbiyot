/* Қадам санагич: акселерометр сигналидан қадам ажратади. Браузерга боғлиқ эмас, node'да синалади (pedo.test.mjs).
   push(m, t): m — тезланиш модули (м/с², оғирлик кучи билан), t — миллисекунд.
   onStep(n, ms, cad): n янги қадам, ms уларга кетган вақт, cad қадам/дақиқа. */
const PED={min:270,max:1500,gap:2000,need:8,floor:.45};
function pedometer(onStep){
  let pt=null,g=0,a=0,b=0,v=0,armed=false,last=null,iv=[],pend=[],walk=false;
  const avg=l=>l.reduce((x,y)=>x+y,0)/l.length;
  const cv=l=>{const m=avg(l);return Math.sqrt(avg(l.map(x=>(x-m)**2)))/m};
  const drop=t=>{walk=false;iv=[];pend=t==null?[]:[t]};
  function step(t){
    const d=last==null?Infinity:t-last;
    if(d<PED.min)return;
    last=t;
    if(d>(walk?PED.gap:PED.max))return drop(t);
    iv.push(d);if(iv.length>PED.need-1)iv.shift();
    if(walk){if(iv.length>4&&cv(iv)>.45)return drop(t);return onStep(1,d,6e4/avg(iv))}
    pend.push(t);
    if(pend.length<PED.need)return;
    if(cv(iv)>.3){pend.shift();return}        // тартибсиз силкиниш: қадам эмас
    walk=true;const m=avg(iv);onStep(PED.need,m*PED.need,6e4/m);pend=[];
  }
  return{push(m,t){
    if(!Number.isFinite(m)||!Number.isFinite(t))return;
    if(pt==null||t-pt>1000||t<pt){pt=t;g=m;a=b=v=0;armed=false;if(last!=null){last=null;drop()}return}
    const dt=(t-pt)/1000;if(!dt)return;pt=t;
    const k=tau=>1-Math.exp(-dt/tau);
    g+=k(.5)*(m-g);a+=k(.045)*(m-g-a);b+=k(.045)*(a-b);v+=k(1.5)*(b*b-v);
    const th=Math.max(PED.floor,.45*Math.sqrt(v));
    if(b<0)armed=true;else if(armed&&b>th){armed=false;step(t)}
  }};
}
/* юриш суръатидан MET: 100 қадам/дақ = 3, 130 = 6 (CADENCE-Adults); 60 дан паст — 2, оралиқ чизиқли, 6 дан оширилмайди */
const walkMET=c=>c<=60?2:c<100?2+(c-60)/40:Math.min(6,3+(c-100)/10);
