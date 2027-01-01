import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const src=f=>read('maket/src/'+f+'.js');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const make=new Function('DIS',part(src('core'),'const LM=','/* ---- рус')+'\n'+src('native').split('\n').find(l=>l.startsWith('function aiJson'))+'\n'+part(src('chat'),'const CHAT_MODELS','const chatPush')+
"const S={chat:[],profile:{year:1980},lang:'la',aiChat:1},T={},YR=()=>2026,aiReady=()=>true,noEx=()=>false,lim=()=>true;"+
"const chatPush=(...v)=>S.chat.push(...v), chatEnd=()=>{},chatAi=q=>'online',A={"+part(src('app'),' ask1(q,voice)',' chatYes(i)')+"};return {S,parseChat,chatBody,ask:q=>A.ask1(q)||S.chat.at(-1)[3]}");
const {ask,S,parseChat,chatBody}=make(JSON.parse(read('shared/content/diseases.json')));
for(const q of ['Diabet nima?','Belgilari qanday?','Гипертония нима?','Kamqonlik qanday kasallik?','Gastrit nima?','Что такое анемия?']){
 S.lang=q.startsWith('Что')?'ru':q.startsWith('Г')?'cy':'la';
 assert.equal(ask(q),'diseases',q);assert.ok(S.chat.at(-1)[8],q);
}
S.chat.push(['me','why',0,0,0,0,1]);
assert.match(chatBody().systemInstruction.parts[0].text,/anaemia/);
for(const [q,v] of [['Ko‘kragim og‘riyapti','emergency'],['Мне тяжело дышать','emergency'],['Что такое сердце?','online'],['Yurak qanday ishlaydi?','online'],['Qand kasalligi qanday paydo bo‘ladi?','online'],['Uyqusizlik sabablari','online'],['Menda qanday kasallik bor?','diseases'],['Bosimim 150/95','bpentry'],['Qandim 9.5','glucoseentry'],['Metformin qancha ichay?','meds'],['2 stakan suv ichdim',2]])assert.equal(ask(q),v,q);
const reply=r=>parseChat(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(r)}]}}]}));
assert.equal(reply({sos:true})[3],'emergency');
assert.equal(reply({say:'Ичинг 300 мг'})[3],'meds');
assert.equal(reply({say:'Метформин'})[3],'meds');
console.log('Chat routing and response checks passed');
