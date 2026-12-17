// Bundle browser scripts separately from sprites and styles for GitHub Pages.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
const root = new URL('../',import.meta.url);
const site = new URL('site/',root);
const out = new URL('play/',site);
mkdirSync(out,{recursive:true});
const read = p => readFileSync(new URL(p,root),'utf8');
const write = (p,data) => writeFileSync(new URL(p,out),data);
function asset(name,ext,data) {
  const hash = createHash('sha256').update(data).digest('hex').slice(0,12);
  const path = name+'.'+hash+'.'+ext;
  write(path,data);
  return './'+path;
}
const images = {};
for(const [id,file] of Object.entries(JSON.parse(read('assets/manifest.json')))) {
  images[id]=asset(file.slice(0,-4),'png',readFileSync(new URL('assets/'+file,root)));
}
const order=JSON.parse(read('src/order.json'));
const code='"use strict";\nconst ASSETS = '+JSON.stringify(images)+';\n'+order.map(n=>read('src/'+n+'.js')).join('\n');
new Script(code);
const script=asset('game','js',code);
const css=asset('game','css',read('src/ui/game.css'));
const cleanup=asset('migrate','js',read('web/migrate.js'));
write('index.html',read('src/page.html')
  .replace('<title>',`<meta name="theme-color" content="#18342e">
<link rel="manifest" href="../manifest.webmanifest">
<link rel="icon" href="../village-192.png">
<link rel="apple-touch-icon" href="../village-192.png">
<script src="${cleanup}" defer></script>
<title>`)
  .replace('<style>/*STYLE*/</style>','<link rel="stylesheet" href="'+css+'">')
  .replace('<script>/*CODE*/</script>','<script src="'+script+'"></script>'));
copyFileSync(new URL('tools/retire-cache.js',root),new URL('sw.js',site));

for (const name of ['index.html','classic.html']) {
  copyFileSync(new URL('web/entry.html',root),new URL(name,site));
}
for (const size of [192,512]) {
  const image = new URL('web/village-'+size+'.png',root);
  copyFileSync(image,new URL('village-'+size+'.png',site));
  copyFileSync(image,new URL('icon'+size+'.png',site));
}
copyFileSync(new URL('web/manifest.webmanifest',root),new URL('manifest.webmanifest',site));
