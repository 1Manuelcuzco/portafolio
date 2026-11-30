import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createReceiver} from '../private-api/github-worker.mjs';
const origin='https://1manuelcuzco.github.io';
function fixture(){
 const files=new Map();let privateRepo=true,fail=false,conflict=false,writes=0;
 const send=async(url,init)=>{
  assert.equal(init.headers.Authorization,'Bearer server-only-token');
  const path=new URL(url).pathname.split('/contents/')[1];if(!path)return Response.json({private:privateRepo});
  if(fail)return new Response('',{status:503});
  const old=files.get(path);
  if(init.method==='PUT'){
   if(conflict){conflict=false;return new Response('',{status:409});}
   const body=JSON.parse(init.body);if(old&&body.sha!==old.sha)return new Response('',{status:409});
   const bytes=Buffer.from(body.content,'base64'),sha=Buffer.from(await crypto.subtle.digest('SHA-1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]))).toString('hex');
   files.set(path,{bytes,sha});writes++;return Response.json({content:{sha}},{status:201});
  }
  if(!old)return new Response('',{status:404});return Response.json({type:'file',size:old.bytes.length,encoding:'base64',sha:old.sha,content:old.bytes.toString('base64')});
 };
 const worker=createReceiver(send),env={ALLOWED_ORIGINS:origin,GITHUB_ARCHIVE_REPO:'owner/private',GITHUB_ARCHIVE_TOKEN:'server-only-token'};
 const call=(path,init={})=>worker.fetch(new Request('https://collector.example'+path,init),env);
 const post=events=>call('/events',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:1,events})});
 return {files,call,post,env,writes:()=>writes,public:()=>privateRepo=false,fail:()=>fail=true,conflict:()=>conflict=true};
}
function event(id,sequence,type,data,mode='live'){return {schemaVersion:1,id,sequence,sessionId:'session-example-0001',at:'2026-11-29T18:00:00Z',mode,type,data};}
test('GitHub receiver refuses public reads, foreign origins, invalid events and public archives',async()=>{
 const f=fixture();assert.equal((await f.call('/admin/export')).status,404);assert.equal((await f.call('/events')).status,403);
 assert.equal((await f.post([{}])).status,400);f.public();assert.equal((await f.post([event('event-example-001',1,'session_start',{})])).status,503);assert.equal(f.writes(),0);
});
test('history merges retries without counting twice and keeps test sessions separate',async()=>{
 const f=fixture(),first=event('event-example-001',1,'selection',{groupId:'coffee',groupName:'Café',option:'Latte',action:'add'}),second=event('event-example-002',2,'selection',{...first.data,action:'remove'});
 f.conflict();assert.equal((await f.post([first])).status,200);assert.equal((await f.post([first,second])).status,200);assert.equal((await f.post([first,second])).status,200);
 const report=JSON.parse(f.files.get('historial/live/session-example-0001.json').bytes);assert.equal(report.events.length,2);assert.equal(report.counts[0].adds,1);assert.equal(report.counts[0].removes,1);assert.equal(f.writes(),2);assert.deepEqual(report.currentSelection.cravings.coffee,[]);assert.deepEqual(report.confirmedPlanIds,[]);
 await f.post([{...first,mode:'test'}]);assert.ok(f.files.has('historial/test/session-example-0001.json'));
 f.fail();const response=await f.post([event('event-example-003',3,'completion',{snapshot:{surprise:true}})]);assert.equal(response.status,503);assert.equal((await response.json()).acceptedIds,undefined);
});
test('confirmed plans and exact PNG are separate private files and unrelated sessions cannot upload',async()=>{
 const f=fixture(),plan={schemaVersion:1,planId:'confirmed-plan-0001',sessionId:'session-example-0001',mode:'live',confirmedAt:'2026-11-29T18:00:00Z',snapshot:{date:'2026-12-06'},invitation:{day:'domingo'}};
 const e=event('event-confirmed-001',1,'plan_confirmed',{plan});assert.equal((await f.post([e])).status,200);assert.deepEqual(JSON.parse(f.files.get('planes/live/confirmed-plan-0001.json').bytes),plan);
 const bytes=Buffer.alloc(40);bytes.set([137,80,78,71,13,10,26,10]);bytes.write('IHDR',12);bytes.writeUInt32BE(1080,16);bytes.writeUInt32BE(1426,20);
 const upload=session=>f.call('/invitations?plan='+plan.planId+'&session='+session+'&mode=live',{method:'POST',headers:{Origin:origin,'Content-Type':'image/png'},body:bytes});
 assert.equal((await upload('unrelated-session-001')).status,409);assert.equal((await upload(plan.sessionId)).status,200);assert.deepEqual(f.files.get('invitations/live/confirmed-plan-0001.png').bytes,bytes);
 const count=f.writes();assert.equal((await upload(plan.sessionId)).status,200);assert.equal(f.writes(),count);
 assert.equal((await f.post([{...e,data:{plan:{...plan,snapshot:{date:'2026-12-07'}}}}])).status,503);
});
