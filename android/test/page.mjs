// android/build/test.html: APK саҳифаси + mock.js, браузерда текшириш учун
import fs from'node:fs';import path from'node:path';
const D=import.meta.dirname,o=path.join(D,'../build');fs.mkdirSync(o,{recursive:true});for(const f of['crawl.js','logic.js','ble.js','chat.js','plan.js','web.js'])fs.copyFileSync(path.join(D,f),path.join(o,f));
fs.cpSync(path.join(D,'../../maket/img'),path.join(o,'img'),{recursive:true});
fs.writeFileSync(path.join(o,'test.html'),fs.readFileSync(path.join(D,'../../maket/index.html'),'utf8').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,'').replace('<body>','<body class="app"><script>'+fs.readFileSync(path.join(D,'mock.js'),'utf8')+'</script>'));
// web.html: сайт кўриниши, Native кўпригисиз (web.js шу саҳифада ишлайди)
fs.writeFileSync(path.join(o,'web.html'),fs.readFileSync(path.join(D,'../../maket/index.html'),'utf8').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,''));fs.copyFileSync(path.join(D,'../../maket/sw.js'),path.join(o,'sw.js'));
