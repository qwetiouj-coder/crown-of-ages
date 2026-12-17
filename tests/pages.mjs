import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import '../tools/site.mjs';
const site = new URL('../site/',import.meta.url);
const read = p => readFileSync(new URL(p,site),'utf8');
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.start_url,'./play/');
for(const icon of manifest.icons) assert(existsSync(new URL(icon.src,site)));
for(const page of ['index.html','classic.html']) assert(read(page).includes("location.replace('./play/')"));
const html=read('play/index.html');
assert(html.includes('Деревня шамана'));
for (const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert(existsSync(new URL('play/'+url,site)));
const scope='https://example.test/project/';
const legacy='crown:'+scope+':atlas-1';
const keys=[legacy,'crown:https://example.test/other/:atlas-1','village-progress'];
const deleted=[];
const caches={keys:async()=>keys,delete:async key=>deleted.push(key)};
const registration={scope};
let registered=false;
const navigator={serviceWorker:{register:async (url,options)=>{
  assert.equal(url,scope+'sw.js');
  assert.equal(options.scope,scope);
  registered=true;
}}};
const migration=html.match(/src="(.+?migrate\.[a-f0-9]+\.js)"/)[1];
await runInNewContext(read('play/'+migration),{window:{caches},caches,navigator,URL,location:{href:scope+'play/'}});
assert.deepEqual(deleted,[legacy]);
assert(registered);
const listeners={},moved=[];
const windows=['?v=old','index.html','classic.html','play/','other/'].map(path=>({url:scope+path,navigate:async url=>{moved.push(url);await new Promise(()=>{});}}));
const self={registration,location:new URL(scope),clients:{claim:async()=>{},matchAll:async()=>windows},addEventListener:(name,fn)=>listeners[name]=fn};
runInNewContext(read('sw.js'),{self,URL,caches,Response});
let pending;
listeners.activate({waitUntil:p=>pending=p});
await pending;

assert.deepEqual(deleted,[legacy,legacy]);
assert.deepEqual(moved,Array(3).fill(scope+'play/'));
console.log('OK: installed app, entry routes, scope isolation and migration');

for (const path of ['','?v=old','index.html','classic.html','play/','other/']) {
  let response;
  listeners.fetch({request:{mode:'navigate',url:scope+path},respondWith:r=>response=r});
  if (path.endsWith('/')) assert.equal(response,undefined);
  else assert.equal(response.headers.get('Location'),scope+'play/');
}
