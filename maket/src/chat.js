/* AI суҳбат: Google Gemini. Рухсатсиз ҳеч нарса юборилмайди (S.aiChat: 1 — рози, 0 — йўқ, бошқаси — ҳали сўралмаган).
   Хавфли белги, дори, ташхис ва ўлчов рақамлари телефонда қолади: уларга ask1 ўзи жавоб беради. */
const CHAT_MODELS=['gemini-3.5-flash-lite','gemini-flash-latest','gemini-3.5-flash-lite','gemini-3.6-flash'];
let CHAT_MS=12000; // модел жим қолса, навбатдагисига ўтамиз
/* AI фақат шу экранларни таклиф қила олади */
const CHAT_GO={garden:'Уйда нима бор?',manualfood:'Таомни киритиш',camera:'AI калория сканери',foodhistory:'Овқат кундалиги',water:'Сув ичиш',steps:'Қадамлар',gym:'Гимнастика',sleep:'Уйқу кузатуви',videos:'Видеолар',plan:'Кунлик режа',goal:'Менинг мақсадим',measure:'Ўлчов қўшиш',reminders:'Эслатмалар',report:'Ҳисобот улашиш',diseases:'Касалликлар'};
const SOS=['ai','Бу хавфли белги бўлиши мумкин. Дарҳол 103 га мурожаат қилинг.','go','emergency',0,'Шошилинч ёрдам'];
const NODOSE=['ai','Дори ва доза бўйича маслаҳат бера олмайман, шифокорингизга мурожаат қилинг. Фақат белгиланган режани эслатаман.','go','meds',0,'Дори эслатмалари'];
const minor=()=>+S.profile.year>1905&&YR()-S.profile.year<18;
const aiCan=()=>aiReady()&&S.aiChat!==0&&!minor();
const ownKey=()=>APP&&!!N.hasKey();
const chatPrompt=()=>`You are the assistant inside "Соғлом ҳаёт 30+", a healthy-habits diary app for adults in Uzbekistan. Answer the user's actual question directly and warmly, in simple words an older person understands.
Language: ${S.lang==='ru'?'Russian':'Uzbek in Cyrillic script'} only. At most 4 short sentences of plain text: no markdown, no lists, no emoji, because the answer is read aloud.
You help with everyday habits, cooking and recipes, walking, sleep, water, motivation and using this app; short friendly general talk is fine.
Strict limits: you are not a doctor. Never diagnose, never interpret symptoms, test results or measurements, never state medical norms or thresholds, never name or advise medicines, supplements, doses, treatments or diets for a disease. For such questions say briefly that a doctor decides this. Never tell anyone to stop or change a treatment.
You cannot see the user's records and cannot save or change anything: never claim that you did.
If the message suggests danger to life right now (for example chest pain, trouble breathing, fainting, stroke signs, heavy bleeding, thoughts of suicide), set "sos" to true.
Reply with JSON only: {"say":"<answer>","go":"<one id or empty>","sos":false}. "go" offers a button that opens an app screen; leave it empty for greetings and general talk, and never mention a screen or section name in "say". Ids: ${Object.keys(CHAT_GO).join(', ')} (garden = recipes from products at home, manualfood = add a meal, camera = calories from a photo, measure = add a measurement, plan = daily plan).`;
/* жавоб текширилади: дори, доза ва ҳозир мумкин бўлмаган машқ маслаҳати экранга чиқмайди */
const DOSE=/\d\s*(мг|мкг|mg|mcg)(?![а-яёa-z])|таблетк|капсула|антибиотик|инсулин|метформин|парацетамол|ибупрофен|аспирин|анальгин|цитрамон|каптоприл|эналаприл|лозартан|амлодипин|нурофен|статин(?![а-яё])/i;
const MOVE=/машқ|югур|гимнастик|упражн|трениров|пробеж/i, KCAL=/ккал|калори|озиш|вазн ташла|похуд/i;
function parseChat(text){const r=aiJson(text);if(typeof r?.say!=='string')return null;const t=r.say.replace(/[*_#`]+/g,'').trim().slice(0,900);if(!t||/[а-яёўқғҳ][a-z]|[a-z][а-яёўқғҳ]/i.test(t))return null;
  if(r.sos===true)return[...SOS];if(DOSE.test(t))return[...NODOSE];
  if(S.profile.preg&&(MOVE.test(t)||KCAL.test(t)))return['ai','Ҳомиладорликда илова машқ ва овқат режасини бермайди. Шифокорингиз билан гаплашинг.'];
  if(noEx()&&MOVE.test(t))return['ai','Ҳозирги ҳолатингизда илова машқ тавсия қилмайди. Аввал шифокор билан гаплашинг.'];
  const g=Object.hasOwn(CHAT_GO,r.go)&&!(noEx()&&['gym','plan'].includes(r.go))?r.go:'';
  return['ai',t,g&&'go',g,0,g&&CHAT_GO[g],S.lang==='ru'?'ru':'uz']}
const chatBody=()=>{const h=S.chat.filter(m=>m[6]).slice(-7);while(h.length&&h[0][0]!=='me')h.shift();
  return{systemInstruction:{parts:[{text:chatPrompt()}]},contents:h.map(m=>m[0]==='me'?{role:'user',parts:[{text:m[1]}]}:{role:'model',parts:[{text:JSON.stringify({say:m[1]})}]}),generationConfig:{responseMimeType:'application/json',temperature:.5,thinkingConfig:{thinkingLevel:'low'}}}};
const chatPush=(...m)=>{S.chat.push(...m);if(S.chat.length>100)S.chat.splice(0,S.chat.length-100)};
/* қайта чизилганда ёзилаётган матн (T.cq) ва клавиатура йўқолмайди */
const chatEnd=()=>{if(cur!=='assistant')return save();const f=document.activeElement?.id==='cq';draw();if(f)$('#cq').focus({preventScroll:true});const b=$('#body');b.scrollTop=b.scrollHeight};
const chatSay=m=>say(m[1]);
const NEEDKEY='Бугунги умумий чегара тугади. Ўз Gemini’нгизни уласангиз, давом этади.';
function chatAi(q,voice){if(T.cBusy)return toast('Аввалги саволга жавоб келяпти');const me=['me',q.slice(0,300),0,0,0,0,1],st=S;chatPush(me);const id=T.cBusy=Date.now();chatEnd();
  aiAsk(chatBody(),parseChat,NEEDKEY,CHAT_MODELS,CHAT_MS).then(r=>r,e=>{me[6]=0;const t=typeof e==='string'?e:'Хизмат жавоб бермади. Кейинроқ уриниб кўринг.',k=APP&&(t===NEEDKEY||ownKey()&&t.startsWith('Калит'));return k?['ai',t,'go','aikey',0,'Ўз Gemini’мни улаш']:['ai',t]}).then(r=>{if(T.cBusy!==id)return;T.cBusy=0;if(S!==st)return;
    if(!r[6])me[6]=0;chatPush(r);chatEnd();if(voice&&cur==='assistant')chatSay(r)})}
const CONSENT=()=>`<p>Саволингиз ва суҳбатнинг охирги хабарлари жавоб олиш учун Google Gemini’га юборилади. ${APP?'Ўз Gemini калитингиз бўлмаса, серверимиз орқали ўтади.':'Сўров серверимиз орқали ўтади.'}</p><p>Илова исмингиз, ўлчовларингиз ва ҳужжатларингизни қўшмайди. Бепул тарифда Google ёзганларингизни ўқиши ва хизматини яхшилашда ишлатиши мумкин, шунинг учун шахсий маълумот ёзманг.</p><p>AI шифокор эмас ва хато қилиши мумкин. 18 ёшдан катталар учун.</p>`;
const chatAskOk=()=>sheet('AI’ни ишлатишга розимисиз?',`${CONSENT()}${btns(btn('Ҳа, розиман',{act:'chatOk'}),btn('Йўқ',{k:'s',act:'chatNo'}))}`);
/* суҳбат тепасидаги ҳолат қатори */
const cst=(t,a)=>`<button class="cst" ${a}><i></i>${t}</button>`;
const chatTop=()=>{if(!aiReady()||minor())return'';const n=!S.chat.length;
  if(S.aiChat===1)return ownKey()?cst('Ўз Gemini’нгиз уланган','data-go="aikey"'):gUser()?cst('Gemini ёқилган','data-act="gAcc"'):gShow()?cst('Gemini ёқилган','data-go="privacy"')+(n?gBtn():''):APP?cst('Gemini ёқилган','data-go="aikey"'):'';
  return S.aiChat===0||!n?row({i:'star',t:'AI суҳбат',s:S.aiChat===0?'Ўчирилган. Ёқиш учун босинг':'Ёқиш учун босинг',act:'chatAsk'}):`<div class="card okk"><b style="font-size:18px">AI’ни ишлатишга розимисиз?</b>${CONSENT()}${btns(btn('Ҳа, розиман',{act:'chatOk'}),btn('Йўқ',{k:'s',act:'chatNo'}))}</div>`};
const chatMsg=(m,i)=>{if(m[0]==='me')return`<div class="msg me notr">${esc(m[1])}</div>`;
  const b=m[4]?chip('green').replace('Меъёр','Бажарилди'):!m[2]?'':m[2]==='go'?btn(m[5]||'Очиш',{k:m[3]==='emergency'?'d':'f',go:m[3]}):btn('Ҳа, тасдиқлайман',{k:'f',act:'chatYes',arg:i}),r=m[6]?`<button class="icb" data-act="chatRead" data-arg="${i}" aria-label="Овозда эшитиш">${ic('snd',21)}</button>`:'';
  return`<div class="msg ai"><span${m[6]&&(m[6]==='ru'||S.lang==='ru')?' class="notr"':''} style="white-space:pre-line">${esc(m[1])}</span>${b||r?`<div class="mact">${b}${r}</div>`:''}</div>`};
const A4={
 chatAsk(){T.pq=null;chatAskOk()},
 chatOk(){S.aiChat=1;const p=T.pq;T.pq=null;closeOv();save();if(p){cur==='assistant'?0:go('assistant');chatAi(p.q,p.v)}else upd();
  if(!ownKey()&&gShow())return sheet('Google орқали кирасизми?',`<p>Кирсангиз, AI суҳбатда ўзингизга алоҳида кунлик чегара бўлади. Калит керак эмас.</p>${btns(gBtn(),btn('Кирмасдан давом этиш',{k:'s',act:'close'}))}`);
  if(APP&&!ownKey()&&!gUser())sheet('Ўз Gemini’нгизни улайсизми?',`<p>Google ҳисобингиздан бепул калит олсангиз, AI айнан сизнинг Gemini’нгиз орқали ишлайди. Уламасангиз ҳам суҳбат илова хизмати орқали ишлайверади.</p>${btns(btn('Ўз Gemini’мни улаш',{go:'aikey'}),btn('Ҳозирча шундай ишлатиш',{k:'s',act:'close'}))}`)},
 chatNo(){S.aiChat=0;const p=T.pq;T.pq=null;T.cBusy=0;closeOv();upd();if(p)A.ask1(p.q,p.v)},
 chatT(){if(S.aiChat===1){S.aiChat=0;T.cBusy=0;upd();toast('AI суҳбат ўчирилди')}else A.chatAsk()},
 chatRead(i){hush();if(!chatSay(S.chat[i]))toast(NOVOICE)},
 chatClear(){const c=S.chat;S.chat=[];T.cBusy=0;upd();toast('Суҳбат тозаланди',()=>S.chat=c)},
 talk(){hush();T.talk=1;A.listen()},
 keyPaste(){if(!N.pasteKey())return fail('Нусхада калит топилмади. Аввал калит саҳифасида нусха олинг.','ak');A.keyTest()},
 keyTest(){const id=T.kBusy=Date.now();T.kMsg='';upd();aiAsk({contents:[{role:'user',parts:[{text:'Reply with the single word OK'}]}]},t=>{try{return JSON.parse(t).candidates?1:null}catch{return null}},'Калит ишлади, лекин бугунги бепул чегараси тугаган.',CHAT_MODELS,CHAT_MS).then(()=>['','Gemini уланди. AI энди сизнинг калитингиз орқали ишлайди.'],e=>['w',typeof e==='string'?e:'Хизмат жавоб бермади. Кейинроқ уриниб кўринг.']).then(r=>{if(T.kBusy!==id)return;T.kBusy=0;T.kMsg=ownKey()?r:'';if(cur==='aikey')draw(1)})},
};
