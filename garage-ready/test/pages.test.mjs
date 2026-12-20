import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const root='https://cuzcuz49.github.io/Garageready./garage-ready/public/';
test('manifest works under GitHub project subdirectory',async()=>{
 const m=JSON.parse(await readFile('public/manifest.webmanifest','utf8'));
 assert.equal(new URL(m.start_url,root).href,root);
 assert.equal(new URL(m.scope,root).href,root);
 assert.equal(new URL(m.icons[0].src,root).href,root+'icon.svg');
});
test('offline shell caches scoped URLs, handles only own assets and preserves other caches',async()=>{
 const handlers={},added=[],deleted=[],names=[];
 const cache={addAll:async a=>added.push(...a),match:async r=>r.url};
 const context={URL,self:{registration:{scope:root},addEventListener:(n,f)=>handlers[n]=f},caches:{open:async n=>{names.push(n);return cache},keys:async()=>['other-project','garage-ready-shell:'+root+':v1','garage-ready-shell-v2'],delete:async n=>deleted.push(n)},fetch:()=>{throw Error('unexpected network')}};
 vm.runInNewContext(await readFile('public/sw.js','utf8'),context);
 let pending;handlers.install({waitUntil:p=>pending=p});await pending;
 assert.equal(added.length,12);assert.ok(added.every(a=>a.startsWith(root)));
 assert.ok(added.includes(root+'smartfile.mjs'));
 handlers.activate({waitUntil:p=>pending=p});await pending;
 assert.deepEqual(deleted,['garage-ready-shell:'+root+':v1']);
 handlers.fetch({request:{method:'GET',url:root+'app.mjs'},respondWith:p=>pending=p});
 assert.equal(await pending,root+'app.mjs');
 let handled=false;handlers.fetch({request:{method:'GET',url:'https://cuzcuz49.github.io/api/vin'},respondWith:()=>handled=true});assert.equal(handled,false);
});
test('landing page links to buyer toolkit',async()=>assert.match(await readFile('../index.html','utf8'),/href="garage-ready\/public\/"/));
test('GitHub Pages lookup never calls nonexistent same-origin API',async()=>{
 const {lookup}=await import('../public/intelligence.mjs');
 const calls=[];
 globalThis.location={hostname:'cuzcuz49.github.io'};
 try{await assert.rejects(lookup('vin',{vin:'1M8GDM9AXKP042788'},async url=>{calls.push(url);throw Error('offline')}),/unknown does not mean clear/);
 assert.equal(calls.length,1);assert.match(calls[0],/^https:\/\/vpic\.nhtsa\.dot\.gov/);
 }finally{delete globalThis.location}
});
