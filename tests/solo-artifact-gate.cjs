'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'_site'),variant=process.argv[3]||'normal';const read=p=>fs.readFileSync(path.join(root,p),'utf8');const solo=read('solo.html'),index=read('index.html'),sw=read('sw.js'),guard=read('solo-guard.js'),mode=read('solo-mode.js');
assert(solo.includes('data-play-solo-build="'+variant+'"'));assert(solo.includes("connect-src 'self' https://raw.githubusercontent.com;"));assert(!/api-gen-beta\.vercel\.app|pusher\.com|peerjs\.com|railway/.test(solo.match(/connect-src [^;]+;/)[0]));
assert(solo.indexOf('src="network-guard.js"')<solo.indexOf('src="solo-guard.js"'));assert(solo.indexOf('src="solo-guard.js"')<solo.indexOf('src="app.js"'));assert(solo.indexOf('src="app.js"')<solo.indexOf('src="solo-mode.js"'));assert(!index.includes('solo-mode.js'));assert(!index.includes('solo-guard.js'));
for(const f of ['solo.html','solo-guard.js','solo-mode.js'])assert(sw.includes("'./"+f+"'"));
assert(guard.includes("['GET','HEAD']"));assert(mode.includes("currentRoomCode=null"));assert(mode.includes("bridgeBidSoloV1:"));
if(variant==='normal'){const tag=s=>s.match(/<meta name="play-shell-build" content="([^\"]+)">/)[1];assert.equal(tag(solo),tag(index));}else assert(solo.indexOf('src="beta-storage.js"')>=0&&solo.indexOf('src="beta-storage.js"')<solo.indexOf('src="app.js"'));
console.log('Solo artifact isolated, correct cache + CSP, regular index untouched: '+variant);
