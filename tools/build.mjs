import {readFileSync, writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = new URL('../',import.meta.url);
const read = path => readFileSync(new URL(path,root),'utf8');
const order = JSON.parse(read('src/order.json'));
const art = JSON.parse(read('assets/manifest.json'));
const images = {};
for (const [id,name] of Object.entries(art)) {
  const data = readFileSync(new URL('assets/'+name,root));
  images[id] = 'data:image/png;base64,' + data.toString('base64');
}

const scripts = order.map(name => {
  const source = read('src/'+name+'.js');
  return '// '+name+'\n'+source;
});
const code = '"use strict";\nconst ASSETS = '+JSON.stringify(images)+';\n'+scripts.join('\n');
new Script(code);
const html = read('src/page.html')
  .replace('/*STYLE*/',()=>read('src/ui/game.css'))
  .replace('/*CODE*/',()=>code);
writeFileSync(new URL('index.html',root),html);
console.log('Built',fileURLToPath(new URL('index.html',root)));
