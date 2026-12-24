// android/build/test.html: APK саҳифаси + mock.js, браузерда текшириш учун
import fs from'node:fs';import path from'node:path';
const D=import.meta.dirname,o=path.join(D,'../build');fs.mkdirSync(o,{recursive:true});fs.copyFileSync(path.join(D,'crawl.js'),path.join(o,'crawl.js'));
fs.writeFileSync(path.join(o,'test.html'),fs.readFileSync(path.join(D,'../../maket/index.html'),'utf8').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,'').replace('<body>','<body class="app"><script>'+fs.readFileSync(path.join(D,'mock.js'),'utf8')+'</script>'));
