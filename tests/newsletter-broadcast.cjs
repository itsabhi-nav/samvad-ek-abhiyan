const assert=require('node:assert/strict'); const esbuild=require('esbuild');
(async()=>{
 const src=await esbuild.build({entryPoints:['app/api/admin/newsletter-broadcast/route.js'],bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'mock',setup(b){b.onResolve({filter:/^(next\/server|@\/lib\/auth|@\/lib\/cf|@\/lib\/audit)$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:({'next/server':'export const NextResponse = {json: (data, init) => Response.json(data, init), redirect: (url, status) => Response.redirect(url, status)}','@/lib/auth':'export const requireAdminApi = async () => globalThis.testSession; export const verifyCsrf = async (_req,value) => value === "valid"','@/lib/cf':'export const getDB = async () => globalThis.testDB; export const cfEnv = async () => ({NEWSLETTER_TEST_SEGMENT_ID:"test-segment"})','@/lib/audit':'export const logAudit = async () => {}'})[a.path],loader:'js'}))}}]});
 const mod={exports:{}};new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require);const post=mod.exports.POST;
 const request=(data,json=false)=>{let form=new FormData();for(const [k,v] of Object.entries(data))form.set(k,v);return new Request('https://example.test/api/admin/newsletter-broadcast',{method:'POST',headers:json?{accept:'application/json'}:{},body:form})};
 const valid={_csrf:'valid',entity:'stories',id:'existing',request_id:'a1234567-1234-4123-8123-123456789abc'}; let calls=[]; let parameters=[];
 globalThis.testSession=null; assert.equal((await post(request(valid))).status,401); globalThis.testSession={sub:'admin'};
 assert.equal((await post(request({...valid,_csrf:'wrong'}))).status,403); assert.equal((await post(request({...valid,entity:'settings'}))).status,400);
 globalThis.testDB={prepare(sql){calls.push(sql);return {bind(...args){parameters.push(args);return this},async run(){return {meta:{changes:1}}},async first(){return null}}}};
 for(const entity of ['stories','issues','initiatives','pathshaala_videos']){const res=await post(request({...valid,entity}));assert.equal(res.status,303);assert.match(res.headers.get('location'),/broadcast=queued/)}
 const jsonResponse=await post(request(valid,true)); assert.equal(jsonResponse.status,200); assert.equal((await jsonResponse.json()).ok,true);
 assert.equal((await post(request({...valid,test_only:"1"}))).status,400); assert.equal(parameters.at(-1)[2],null);
 assert.ok(calls.every(x=>x.includes("status = 'published'") && x.includes("newsletterEnabled")));
 globalThis.testDB={prepare(){return {bind(){return this},async run(){return {meta:{changes:0}}},async first(){return null}}}};
 globalThis.testDB={prepare(){return {bind(){return this},async run(){return {meta:{changes:0}}},async first(){return {id:42}}}}}; const retry=await post(request(valid,true)); assert.equal((await retry.json()).ok,true);
 globalThis.testDB={prepare(){return {bind(){return this},async run(){return {meta:{changes:0}}},async first(){return null}}}};
 assert.match((await post(request(valid))).headers.get('location'),/broadcast=unavailable/); assert.equal((await post(request(valid,true))).status,409);
 console.log('Manual broadcast: authentication, CSRF, four types and published/enabled checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
