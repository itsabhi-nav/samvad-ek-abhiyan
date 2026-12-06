import assert from 'node:assert/strict';
import { buildNewsletter } from '../lib/newsletter-template.mjs';
const env={RESEND_SEGMENT_ID:'segment',NEWSLETTER_FROM:'Samvad <newsletter@example.com>'};
const data={
 stories:{title:JSON.stringify({hi:'लोकतंत्र और संसद',en:'Democracy & Parliament'}),slug:'democracy',date:'2026-12-06',author_name:JSON.stringify({hi:'लेखक',en:'Writer'}),excerpt:JSON.stringify({hi:'जनता की आवाज़ पर एक कहानी।',en:'A story about public voices.'}),image:'/api/media/uploads/story.jpg'},
 initiatives:{title:JSON.stringify({hi:'डिजिटल पंचायत',en:'Digital Panchayat'}),slug:'digital',excerpt:JSON.stringify({hi:'गाँवों में डिजिटल सेवाएँ।',en:'Digital services for villages.'}),image:'/images/stock/panchayat.jpg'},
 issues:{title:JSON.stringify({hi:'संवाद का नया अंक',en:'A new issue'}),id:'2026-q1',period:JSON.stringify({hi:'जनवरी–मार्च 2026',en:'January–March 2026'}),text:JSON.stringify({hi:'इस अंक में सार्वजनिक जीवन पर विचार।',en:'Ideas on public life.'}),cover:'/api/media/uploads/cover.jpg'},
 pathshaala_videos:{title:JSON.stringify({hi:'पंचायत की समझ',en:'Understanding Panchayats'}),id:'lesson',description:JSON.stringify({hi:'पंचायत की भूमिका जानें।',en:'Learn about local government.'}),youtube_id:'sThSMuxdlZY'}
};
let lastId='';const db={prepare(sql){const key=Object.keys(data).find(k=>sql.includes(`FROM ${k} `));return{bind(id){lastId=id;return this},async first(){return data[key]}}}};
for(const [entity,row] of Object.entries(data)){
 const msg=await buildNewsletter(db,{entity,entity_id:`source:manual:123`,title:row.title},env);
 assert.equal(lastId,'source');assert.ok(msg.html.includes('<!DOCTYPE html>'));assert.ok(msg.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'));assert.ok(msg.text.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'));assert.ok(msg.html.includes('https://samvadabhiyaan.com'));assert.equal(msg.segment_id,'segment');
 if(entity==='stories'){assert.match(msg.html,/लेखक/);assert.match(msg.html,/6 Dec 2026/)}
 if(entity==='pathshaala_videos')assert.match(msg.html,/youtube\.com\/watch\?v=sThSMuxdlZY/);else {assert.match(msg.html,/\/hi\//);assert.match(msg.html,/\/en\//);}
}
const danger={...data.stories,title:JSON.stringify({hi:'<script>alert(1)</script> {{{EMAIL}}}',en:'Safe'}),image:'https://evil.example/pixel.png'};
const badDb={prepare(){return{bind(){return this},async first(){return danger}}}};
const safe=await buildNewsletter(badDb,{entity:'stories',entity_id:'id',title:danger.title},env);
assert.ok(!safe.html.includes('<script>'));assert.ok(!safe.html.includes('evil.example'));assert.ok(!safe.html.includes('{{{EMAIL}}}'));assert.match(safe.html,/&lt;script&gt;/);
const missing={prepare(){return{bind(){return this},async first(){return null}}}};
await assert.rejects(()=>buildNewsletter(missing,{entity:'stories',entity_id:'id'},env),/no longer available/);
console.log('Four bilingual templates, real links, fallback and escaping passed');
const manual=await buildNewsletter(db,{entity:'issues',entity_id:'2026-q1:manual:000',title:data.issues.title},env);
assert.match(manual.subject,/संवाद पत्रिका/);assert.doesNotMatch(manual.html,/NEW MAGAZINE ISSUE/);assert.match(manual.text,/Read this issue/);
const fresh=await buildNewsletter(db,{entity:'issues',entity_id:'2026-q1',title:data.issues.title},env);
assert.match(fresh.html,/NEW MAGAZINE ISSUE/);
console.log('New publications and repeat broadcasts use accurate wording');
const sparseDb={prepare(){return{bind(){return this},async first(){return {title:JSON.stringify({en:'English only'}),slug:'english-only',excerpt:'{}',image:''}}}}};
const sparse=await buildNewsletter(sparseDb,{entity:'stories',entity_id:'id'},env);
assert.match(sparse.html,/English only/);assert.doesNotMatch(sparse.html,/<img /);assert.match(sparse.text,/\/en\/stories\/english-only/);
console.log('Sparse single-language content renders without broken images');
