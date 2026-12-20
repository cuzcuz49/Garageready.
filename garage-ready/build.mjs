import {readFile,mkdir,writeFile} from 'node:fs/promises';
const types={html:'text/html; charset=utf-8',css:'text/css',mjs:'text/javascript',js:'text/javascript',webmanifest:'application/manifest+json',svg:'image/svg+xml'};
const assets={};
for(const f of ['index.html','style.css','app.mjs','engine.mjs','smartfile.mjs','intelligence.mjs','sw.js','manifest.webmanifest','icon.svg','mechanic.mjs','mechanic-worker.mjs','mechanic-ui.mjs']){assets['/'+f]={content:await readFile('public/'+f,'utf8'),type:types[f.split('.').at(-1)]}}
assets['/']=assets['/index.html'];
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.js',await readFile('worker.mjs','utf8')+'\nconst assets='+JSON.stringify(assets)+';\nexport default createWorker(assets);\n');
