const assert = require('node:assert/strict');
const esbuild = require('esbuild');
(async () => {
  const built = await esbuild.build({entryPoints:['worker-entry.mjs'],bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'mock-app',setup(b){b.onResolve({filter:/^\.\/\.open-next\/worker\.js$/},()=>({path:'app',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export default {fetch: (...args) => globalThis.appFetch(...args)}; export const DOQueueHandler=null,DOShardedTagCache=null,BucketCachePurge=null',loader:'js'}));}}]});
  const m={exports:{}};new Function('module','exports',built.outputFiles[0].text)(m,m.exports);const worker=m.exports.default;
  let calls=0; const stored=new Map();globalThis.appFetch=async()=>{calls++;return new Response('public page '+calls,{headers:{'content-type':'text/html','cache-control':'private, no-cache'}})};
  globalThis.caches={default:{match:async k=>stored.get(k.url)?.clone(),put:async(k,v)=>stored.set(k.url,v.clone())}};
  const pending=[];const ctx={waitUntil:p=>pending.push(p)};const url='https://example.test/en/stories';
  const visit=(headers={})=>worker.fetch(new Request(url,{headers:{accept:'text/html',...headers}}),{},ctx);
  let r=await visit();assert.equal(await r.text(),'public page 1');await Promise.all(pending);
  r=await visit();assert.equal(await r.text(),'public page 1');assert.equal(r.headers.get('x-samvad-cache'),'HIT');assert.equal(r.headers.get('cache-control'),'private, no-cache');
  await visit({cookie:'admin_session=abc'});await visit({rsc:'1'});await visit({'next-router-prefetch':'1'});assert.equal(calls,4);
  await worker.fetch(new Request('https://example.test/admin',{headers:{accept:'text/html'}}),{},ctx);assert.equal(calls,5);
  console.log('Anonymous HTML cache, bypasses and original cache headers passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
