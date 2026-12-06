import assert from 'node:assert/strict';
import { processNewsletter } from '../lib/newsletter-worker.mjs';

function fakeDb({ enabled = true, contact = null, job = null } = {}) {
  const writes = [];
  return { writes, async batch(statements) { for (const statement of statements) await statement.run(); }, prepare(sql) { return { args: [], bind(...args) { this.args = args; return this; }, async first() { if (sql.includes('site_settings')) return { value: enabled ? 'true' : 'false' }; if (sql.includes('newsletter_jobs')) return job; if (sql.includes('FROM stories') || sql.includes('FROM initiatives')) return {title:JSON.stringify({hi:'कहानी',en:'Story'}),slug:'story',excerpt:'{}',image:''}; }, async all() { return { results: contact ? [contact] : [] }; }, async run() { writes.push({ sql, args: this.args }); return { meta: { changes: 1 } }; } }; } };
}
const env = { NEWSLETTER_REQUEST_INTERVAL_MS: 0, RESEND_API_KEY: 'test', RESEND_SEGMENT_ID: 'segment', NEWSLETTER_FROM: 'Samvad <newsletter@example.com>' };
let calls = [];
globalThis.fetch = async (url, init) => { calls.push({url,init}); if (url.includes('/contacts/')) return new Response(JSON.stringify({id:'existing',unsubscribed:true}), {status:200}); if (url.endsWith('/broadcasts')) return new Response(JSON.stringify({id:'broadcast'}), {status:200}); return new Response('{}',{status:200}); };
let db = fakeDb({enabled:false}); await processNewsletter({...env,DB:db}); assert.equal(calls.length, 0);
db = fakeDb({contact:{subscriber_id:'1',updated_at:'today',email:'person@example.com',name:'Person'}}); await processNewsletter({...env,DB:db}); assert.equal(calls.length,2); assert.equal(calls.some(c=>c.init.body?.includes('unsubscribed')),false); assert.ok(db.writes.some(w=>w.sql.includes('synced = 1')));
calls=[]; db=fakeDb({job:{id:1,status:'pending',entity:'stories',entity_id:'story',slug:'story',title:JSON.stringify({hi:'कहानी',en:'Story'})}}); await processNewsletter({...env,DB:db}); assert.equal(calls.length,2); const payload=JSON.parse(calls[0].init.body); assert.match(payload.text,/RESEND_UNSUBSCRIBE_URL/); assert.match(payload.text,/samvadabhiyaan.com\/hi\/stories\/story/); assert.ok(db.writes.some(w=>w.sql.includes("status = 'sent'")));
console.log('newsletter worker checks passed');
// A quota response must be retried on the next cron run, using the saved draft.
calls=[]; globalThis.fetch=async (url,init)=>{calls.push({url,init});return new Response(JSON.stringify({name:'rate_limit_exceeded'}),{status:429});};
db=fakeDb({job:{id:2,status:'draft',broadcast_id:'saved-draft',entity:'issues',entity_id:'issue',slug:'issue',title:'{"en":"Issue"}'}}); await processNewsletter({...env,DB:db}); assert.equal(calls.length,1); assert.match(calls[0].url,/saved-draft\/send$/); assert.ok(db.writes.some(w=>w.args[0]==='pending'));
// A network timeout is ambiguous: stop for review instead of sending twice.
globalThis.fetch=async()=>{throw new Error('network timeout')};
db=fakeDb({job:{id:3,status:'pending',entity:'initiatives',entity_id:'init',slug:'init',title:'{"en":"Initiative"}'}}); await processNewsletter({...env,DB:db}); assert.ok(db.writes.some(w=>w.args[0]==='needs_review'));
console.log('newsletter failure handling passed');
// Simulate a burst of 200 opted-in signups. No real contacts or emails are created.
const people=Array.from({length:200},(_,i)=>({subscriber_id:String(i),generation:0,email:`test${i}@example.test`,name:'Test',synced:0}));
const burstDb={async batch(statements){for(const statement of statements)await statement.run()},prepare(sql){return {args:[],bind(...args){this.args=args;return this},async first(){if(sql.includes('site_settings'))return {value:'true'};if(sql.includes('SELECT 1 AS pending'))return people.some(p=>!p.synced)?{pending:1}:null;return null},async all(){return {results:people.filter(p=>!p.synced).slice(0,10)}},async run(){if(sql.includes('SET synced = 1'))people.find(p=>p.subscriber_id===this.args[0]).synced=1;return {meta:{changes:1}}}}}};
globalThis.fetch=async(url,init)=>new Response(JSON.stringify({id:'contact'}),{status:200});
for(let i=0;i<20;i++)await processNewsletter({...env,DB:burstDb});
assert.equal(people.filter(p=>!p.synced).length,0);
console.log('200-subscriber burst simulation passed');
// A campaign must wait when a sync batch still leaves pending subscribers.
let broadcastCalls=0;globalThis.fetch=async(url)=>{if(url.endsWith('/broadcasts'))broadcastCalls++;return new Response('{"id":"ok"}',{status:200})};
let sentJob=false;const blockedDb={prepare(sql){return {bind(){return this},async first(){if(sql.includes('site_settings'))return {value:'true'};if(sql.includes('SELECT 1 AS pending'))return {pending:1};if(sql.includes('newsletter_jobs')){sentJob=true;return {id:1,status:'pending'}}},async all(){return {results:[]}},async run(){return {meta:{changes:1}}}}}};
await processNewsletter({...env,DB:blockedDb});assert.equal(sentJob,false);assert.equal(broadcastCalls,0);
console.log('pending audience blocks broadcast as expected');
// A provider error after six contacts preserves the completed work for retries.
for(const person of people)person.synced=0;
let attempts=0;globalThis.fetch=async()=>{attempts++;if(attempts===13)return new Response('{}',{status:429});return new Response('{"id":"contact"}',{status:200})};
await processNewsletter({...env,DB:burstDb});assert.equal(people.filter(p=>p.synced).length,6);
console.log('Partial sync progress is preserved on provider failure');
// An old isolated test job must never be sent to the real audience.
let legacySent=false;globalThis.fetch=async()=>{legacySent=true;return new Response('{}',{status:200})};
const legacyDb={prepare(sql){return {bind(){return this},async first(){if(sql.includes('site_settings'))return {value:'true'};if(sql.includes('SELECT * FROM newsletter_jobs')&&!sql.includes('audience_segment IS NULL'))return {id:99,status:'pending',entity:'stories',title:'{"en":"Old test"}',slug:'old'};return null},async all(){return {results:[]}},async run(){return {meta:{changes:1}}}}},async batch(){}};
await processNewsletter({...env,DB:legacyDb});assert.equal(legacySent,false);console.log('Legacy test jobs cannot reach the real audience');
// If a queued item was removed, do not create or send a broken broadcast.
let outgoing=false;globalThis.fetch=async()=>{outgoing=true;return new Response('{}',{status:200})};
const goneJob={id:45,status:'pending',entity:'stories',entity_id:'gone',slug:'gone',title:'{"en":"Gone"}'};
const goneDb={writes:[],prepare(sql){return {args:[],bind(...args){this.args=args;return this},async first(){if(sql.includes('site_settings'))return {value:'true'};if(sql.includes('SELECT * FROM newsletter_jobs'))return goneJob;return null},async all(){return {results:[]}},async run(){goneDb.writes.push({sql,args:this.args});return {meta:{changes:1}}}}},async batch(){}};
await processNewsletter({...env,DB:goneDb});assert.equal(outgoing,false);assert.ok(goneDb.writes.some(w=>w.args[0]==='needs_review'));
console.log('Removed content is held for review instead of emailing a broken link');
