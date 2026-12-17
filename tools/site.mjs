// Bundle browser scripts separately from sprites and styles for GitHub Pages.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
const root = new URL('../',import.meta.url);
const out = new URL('site/',root);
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
write('index.html',read('src/page.html')
  .replace('<style>/*STYLE*/</style>','<link rel="stylesheet" href="'+css+'">')
  .replace('<script>/*CODE*/</script>','<script src="'+script+'"></script>'));
copyFileSync(new URL('tools/retire-cache.js',root),new URL('sw.js',out));
