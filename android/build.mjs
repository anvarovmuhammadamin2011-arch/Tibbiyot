// APK йиғади, Gradle керак эмас: node android/build.mjs
// Керак: JDK 17+ (JAVA_HOME ёки ~/.jdks), Android SDK build-tools ва platforms/android-35 ёки 36
import{execFileSync as x}from'node:child_process';import fs from'node:fs';import path from'node:path';import os from'node:os';import crypto from'node:crypto';
const D=import.meta.dirname,R=path.join(D,'..'),B=path.join(D,'build'),H=os.homedir(),E=process.platform==='win32'?'.exe':'',newest=d=>fs.readdirSync(d).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).at(-1);
const jdk=[process.env.JAVA_HOME,path.join(H,'AppData/Local/Microsoft/jdk-17'),...(fs.existsSync(path.join(H,'.jdks'))?fs.readdirSync(path.join(H,'.jdks')).map(j=>path.join(H,'.jdks',j)):[])].find(j=>j&&fs.existsSync(path.join(j,'bin/javac'+E)));
const sdk=[process.env.ANDROID_HOME,path.join(H,'AppData/Local/Android/Sdk'),path.join(H,'Android/Sdk')].find(s=>s&&fs.existsSync(path.join(s,'build-tools')));
if(!jdk||!sdk)throw Error('JDK ёки Android SDK топилмади');
const bt=path.join(sdk,'build-tools',newest(path.join(sdk,'build-tools'))),jar=path.join(sdk,'platforms',newest(path.join(sdk,'platforms')),'android.jar');
const run=(c,a,o={})=>x(c,a,{stdio:['ignore','inherit','inherit'],env:{...process.env,JAVA_HOME:jdk},...o}),J=t=>path.join(jdk,'bin',t+E),T=t=>path.join(bt,t+E),lib=t=>path.join(bt,'lib',t+'.jar');
const files=(d,e)=>fs.readdirSync(d,{recursive:true}).map(f=>path.join(d,f)).filter(f=>f.endsWith(e));
fs.rmSync(B,{recursive:true,force:true});for(const d of['gen','cls','test','dex','assets'])fs.mkdirSync(path.join(B,d),{recursive:true});
run(process.execPath,[path.join(R,'maket/build.mjs')]);
const html=fs.readFileSync(path.join(R,'maket/index.html'),'utf8').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,'').replace(/<meta name="claude:search"[^>]*>\n?/,'').replace('<body>','<body class="app">');
if(html.includes('fonts.googleapis'))throw Error('ташқи ҳавола қолди');fs.writeFileSync(path.join(B,'assets/index.html'),html);
// aapt2 Windows'да ички папкани «assets/img\\x» деб ёзади ва телефон расмни тополмайди, шунинг учун расмлар jar билан қўшилади
const P=path.join(B,'pics');fs.cpSync(path.join(R,'maket/img'),path.join(P,'assets/img'),{recursive:true});
// қадам ва уйқу ҳисоби синови
run(J('javac'),['-encoding','UTF-8','-d',path.join(B,'test'),...['StepLog','SleepLog','Ver','HrPacket','FitPro','When'].flatMap(c=>[path.join(D,`src/uz/soglom/hayot/${c}.java`),path.join(D,`test/${c}Test.java`)])]);
for(const c of['StepLogTest','SleepLogTest','VerTest','HrPacketTest','FitProTest','WhenTest'])run(J('java'),['-cp',path.join(B,'test'),'uz.soglom.hayot.'+c]);
run(T('aapt2'),['compile','--dir',path.join(D,'res'),'-o',path.join(B,'res.zip')]);
run(T('aapt2'),['link','-I',jar,'--manifest',path.join(D,'AndroidManifest.xml'),'-A',path.join(B,'assets'),'--java',path.join(B,'gen'),'-o',path.join(B,'base.apk'),path.join(B,'res.zip')]);
run(J('javac'),['-encoding','UTF-8','-Xlint:-options','-source','11','-target','11','-classpath',jar,'-d',path.join(B,'cls'),...files(path.join(D,'src'),'.java'),...files(path.join(B,'gen'),'.java')]);
run(J('java'),['-cp',lib('d8'),'com.android.tools.r8.D8','--release','--min-api','26','--lib',jar,'--output',path.join(B,'dex'),...files(path.join(B,'cls'),'.class')]);
run(J('jar'),['uf0',path.join(B,'base.apk'),'-C',path.join(B,'dex'),'classes.dex','-C',P,'assets/img']);
const names=new Set(x(J('jar'),['tf',path.join(B,'base.apk')],{encoding:'utf8'}).split(/\r?\n/)),lost=fs.readdirSync(path.join(R,'maket/img')).filter(f=>!names.has('assets/img/'+f));
if(lost.length||[...names].some(n=>n.includes('\\')))throw Error('APK ичида расм йўли нотўғри: '+lost.slice(0,5));
run(T('zipalign'),['-f','-p','4',path.join(B,'base.apk'),path.join(B,'aligned.apk')]);
// имзо калити git'га тушмайди (android/keys). Йўқолса, эски ўрнатилган иловани янгилаб бўлмайди
const K=path.join(D,'keys'),ks=path.join(K,'release.p12'),pw=path.join(K,'password.txt');
if(!fs.existsSync(ks)){fs.mkdirSync(K,{recursive:true});fs.writeFileSync(pw,crypto.randomBytes(24).toString('hex'),{mode:0o600});run(J('keytool'),['-genkeypair','-keystore',ks,'-storetype','PKCS12','-storepass:file',pw,'-alias','app','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Soglom hayot'])}
const out=path.join(R,`soglom-hayot-${fs.readFileSync(path.join(D,'AndroidManifest.xml'),'utf8').match(/versionName="([^"]+)"/)[1]}.apk`);
run(J('java'),['-jar',lib('apksigner'),'sign','--ks',ks,'--ks-pass','file:'+pw,'--out',out,path.join(B,'aligned.apk')]);
run(J('java'),['-jar',lib('apksigner'),'verify','--print-certs',out]);
fs.rmSync(out+'.idsig',{force:true});console.log(out,(fs.statSync(out).size/1024).toFixed(0)+' КБ');
