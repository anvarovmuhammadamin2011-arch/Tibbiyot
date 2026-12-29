// src/ ва shared/ дан битта index.html йиғади: node maket/build.mjs
import{readFileSync as r,writeFileSync as w}from'node:fs';
const u=p=>new URL(p,import.meta.url),t=p=>r(u(p),'utf8'),j=p=>JSON.parse(t('../shared/'+p));
const data=`const RULES=${JSON.stringify(j('medical_rules/1.0.0.json'))};\nconst FOODS=${JSON.stringify(j('foods/foods.json').items)};\nconst RECIPES=${JSON.stringify(j('recipes/recipes.json').items)};\nconst SEASON=${JSON.stringify(j('season/calendar.json'))};\nconst MENU=${JSON.stringify(j('menu/menu.json'))};\nconst PICS=${JSON.stringify(j('menu/photos.json'))};\n${[['VIDEOS','videos'],['DIS','diseases'],['PLANS','plans'],['VEGS','vegetables']].map(([n,f])=>`const ${n}=${JSON.stringify(j(`content/${f}.json`))};`).join('\n')}`;
const js=[data,...['ru','pedo','native','google','texts','core','ble','screens1','screens2','screens3','screens4','chat','app'].map(f=>t(`src/${f}.js`))].join('\n').replaceAll('</script','<\\/script');
new Function(js); // синтаксис хатоси бўлса, йиғиш шу ерда тўхтайди
w(u('index.html'),`<!DOCTYPE html>
<html lang="uz-Cyrl"><head><meta charset="utf-8"><title>Соғлом ҳаёт 30+ макет</title>
<meta name="claude:search" content="Соғлом ҳаёт 30+ иловасининг босиб кўриладиган макети: телефон рамкасида. Сув, глюкоза, қон босими, овқат, гимнастика ва оила бўлимлари ишлайди, уч тил: кирилл, лотин, рус. Маълумотлар намунавий.">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap">
<meta name="theme-color" content="#176B4B"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Соғлом ҳаёт"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon.svg">
<style>${t('src/style.css')}</style></head><body>
<script>try{if(!window.Native&&(matchMedia('(display-mode: standalone)').matches||navigator.standalone||innerWidth<760))document.body.classList.add('app')}catch(e){}</script>
<div id="app"><aside id="side" aria-label="Экранлар рўйхати"><div class="brand"><span class="lg"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20S3 14.500 3 8.700A4.700 4.700 0 0 1 12 6.600 4.700 4.700 0 0 1 21 8.700C21 14.500 12 20 12 20z"/></svg></span><div><b>Соғлом ҳаёт 30+</b><small>Макет • намунавий маълумот</small></div></div>
<input id="find" type="search" placeholder="Экран қидириш" aria-label="Экран қидириш" autocomplete="off"><div id="list"></div>
<div class="tools"><button data-step="-1" aria-label="Олдинги экран">←</button><button data-step="1" aria-label="Кейинги экран">→</button><button data-act="reset" style="flex:2">Бошидан</button></div></aside>
<main id="stage"><div id="frame"><div id="scr"><div class="stat"><span class="tm">9:41</span><button id="menuBtn" data-act="menu">☰ Экранлар</button><span id="net"></span></div><div id="body"></div><nav class="tabs" id="tabs" aria-label="Асосий меню"></nav></div></div></main></div><div id="print"></div>
<script>
${js}
</script>
<script>if('serviceWorker'in navigator&&location.protocol.startsWith('http'))addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})</script></body></html>`);

// админ саҳифаси: лотин матн иловадаги lat() билан бир хил чиқади
const core=t('src/core.js'),latSrc=core.slice(core.indexOf('const LM='),core.indexOf('return o}')+9),V=j('content/videos.json');
// таҳрирлаш учун аслий матнлар; рецептларнинг русчаси иловадаги таржимондан олинади
const s1=t('src/screens1.js'),part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
const TEXTS=new Function(`${data}\n${t('src/ru.js')}\n${part(core,'const LM=','const lng=')}\n${part(s1,'const FEAT=','const matches=')}\n${t('src/texts.js')}\n${part(t('src/screens3.js'),'const baseText=','/* ---- админ матнлари')}\nreturn baseText()`)();
w(u('admin.html'),t('src/admin.html'));
w(u('admin.js'),`${latSrc}\nconst PLANS=${JSON.stringify({tasks:j('content/plans.json').tasks})};\n${t('src/texts.js')}\nconst TEXTS=${JSON.stringify(TEXTS)};\nconst SECTIONS=${JSON.stringify(V.sections)}, BUILTIN=${JSON.stringify(V.items.map(({id,s,t,by})=>({id,s,t,by})))};\n${t('src/admin.js')}`);

// Telegram мини-иловаси: буюртма формаси
new Function(t('src/buyurtma.js'));for(const f of['buyurtma.html','buyurtma.js','maxfiylik.html'])w(u(f),t('src/'+f));
