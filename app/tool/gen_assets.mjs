// Веб манбадан Flutter учун файллар: node app/tool/gen_assets.mjs
// Манба битта: shared/*.json, maket/src/ru.js, maket/src/core.js. Чиққан файлларни қўлда ўзгартирманг.
import{readFileSync as r,writeFileSync as w,copyFileSync as cp}from'node:fs';
import{fileURLToPath as f}from'node:url';
const u=p=>f(new URL(p,import.meta.url)),t=p=>r(u(p),'utf8').replace(/\r\n/g,'\n');
const pairs=s=>s.trim().split('\n').filter(l=>l.includes(' = ')).map(l=>{const i=l.indexOf(' = ');return[l.slice(0,i),l.slice(i+3)]});
const src=t('../../maket/src/ru.js'),a=src.indexOf('`'),RU=Object.fromEntries([...pairs(src.slice(a+1,src.indexOf('`',a+1))),...pairs(t('ru_extra.txt'))]);
w(u('../assets/ru_map.json'),JSON.stringify(RU,null,0));
cp(u('../../shared/medical_rules/1.0.0.json'),u('../assets/medical_rules.json'));
const core=t('../../maket/src/core.js'),cut=(x,y)=>core.slice(core.indexOf(x),core.indexOf(y));
const P=new Function(cut('const P = {','const ic=')+';return P')();
w(u('../lib/icons.g.dart'),`// tool/gen_assets.mjs яратади (манба: maket/src/core.js)\nconst iconPaths = <String, String>{\n${Object.entries(P).map(([k,v])=>`  '${k}': '${v}',`).join('\n')}\n};\n`);
// Паритет намунаси: веб функциялари берган жавоблар, Dart айнан шуни қайтариши керак (test/i18n_test.dart)
const{lat,ru}=new Function('RU','S',cut('const LM={','const lng=')+';return{lat,ru}')(RU,{lang:'ru'});
let n=0;const nums=['1','2','5','11','21','104','1 250','7.4','120/80','08:20'],fill=s=>s.replace(/#/g,()=>nums[n++%nums.length]);
const keys=Object.keys(RU),inp=[...new Set([...keys.filter(k=>k.includes('#')).flatMap(k=>[fill(k),fill(k)]),...keys.filter((_,i)=>i%6===0),
 'Глюкоза: 7.4 ммоль/л','28 дек. • 12:14 • оч қоринга • Меъёр','Глюкоза, Қон босими','  Сақлаш  ','Ҳеч қаерда йўқ матн','Сақлаш!','ЕЛЕНА Ёқуб Eъзоз ЧОЙ Чой','Саломатлик • Йўқ бундай • Вазн','123','abc'])];
w(u('../test/golden_i18n.json'),JSON.stringify(inp.map(s=>[s,lat(s),ru(s)]),null,0));
console.log(`ru_map ${keys.length}, icons ${Object.keys(P).length}, golden ${inp.length}`);
