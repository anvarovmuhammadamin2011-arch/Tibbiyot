// Қадам санагич синови: node maket/src/pedo.test.mjs
import{readFileSync}from'node:fs';
const{pedometer,walkMET}=new Function(readFileSync(new URL('pedo.js',import.meta.url),'utf8')+';return{pedometer,walkMET}')();
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,noise=s=>{let x=0;for(let i=0;i<6;i++)x+=rnd();return(x-3)*1.414*s};
function run(f,sec,hz=60){let n=0,ms=0;const p=pedometer((k,d)=>{n+=k;ms+=d});for(let i=0;i<sec*hz;i++){const t=i/hz;p.push(9.81+f(t),t*1000+noise(2))}return{n,ms}}
// юриш: асосий частота, иккинчи гармоника, чап-ўнг фарқи, шовқин
const walk=(cad,amp,{h2=.4,asym=.25,ns=.25}={})=>{let ph=0,pt=0;return t=>{ph+=(t-pt)*cad/60*(1+noise(.04));pt=t;const w=2*Math.PI*ph;return amp*(1+asym*Math.cos(w/2))*Math.sin(w)+amp*h2*Math.sin(2*w+.8)+noise(ns)}};
let bad=0;const ok=(name,got,lo,hi)=>{const y=got>=lo&&got<=hi;if(!y)bad++;console.log(y?'ok  ':'ХАТО',name,got,`[${lo}..${hi}]`)};
for(const hz of[30,60,100])for(const[c,a]of[[70,1],[90,1.2],[100,2],[115,2.5],[130,3.5],[160,6]]){const e=c*2,{n,ms}=run(walk(c,a),120,hz);ok(`юриш ${c}/дақ, ${a} м/с², ${hz} Гц`,n,e*.95,e*1.05);ok('  вақт, с',Math.round(ms/1000),108,126)}
ok('секин ва кучсиз юриш',run(walk(65,.8),120).n,115,137);
ok('стол устида турибди',run(()=>noise(.05),300).n,0,0);
ok('қўлда ушлаб турибди',run(()=>noise(.25)+.3*Math.sin(rnd()),300).n,0,0);
ok('титраш (вибрация 25 Гц)',run(t=>3*Math.sin(2*Math.PI*25*t),60).n,0,0);
ok('бир неча силкиниш',run(t=>t%20<1.5?5*Math.sin(2*Math.PI*2*t):noise(.05),200).n,0,0);
{let v=0,next=0;ok('машинадаги тартибсиз зарбалар',run(t=>{if(t>next){v=2+rnd()*3;next=t+.3+rnd()*2.5}v*=.9;return v+noise(.2)},600).n,0,40)}
{const w=walk(110,2.5);const{n}=run(t=>t%60<30?w(t):(w(t),noise(.05)),240);ok('юриб-тўхтаб (4×30 с)',n,205,235)}
ok('MET 100',walkMET(100),3,3);ok('MET 130',walkMET(130),6,6);ok('MET 200',walkMET(200),6,6);ok('MET 40',walkMET(40),2,2);
console.log(bad?`${bad} та хато`:'ҳаммаси ўтди');process.exit(bad?1:0);
