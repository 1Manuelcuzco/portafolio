import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createReceiver} from '../private-api/github-worker.mjs';
function fixture(){
 const files=new Map(),email='owner@example.com',sessionId='session-archive-0001',planId='confirmed-archive-0001';let calls=0,writes=0,conflict=false;
 function store(path,value){const bytes=value instanceof Uint8Array?Buffer.from(value):Buffer.from(JSON.stringify(value));files.set(path,{bytes,sha:'sha-'+(++writes)});}
 for(const mode of ['live','test']){const plan={planId,sessionId,mode,snapshot:{},invitation:{cravings:'Café'}};store('historial/'+mode+'/'+sessionId+'.json',{sessionId,mode,events:[{at:'2026-11-29T18:00:00Z',type:'plan_confirmed',data:{plan}}],confirmedPlanIds:[planId],counts:[]});store('planes/'+mode+'/'+planId+'.json',plan);store('invitations/'+mode+'/'+planId+'.png',new Uint8Array([137,80,78,71,13,10,26,10,0]));}
 const send=async(url,init)=>{calls++;const path=new URL(url).pathname.split('/contents/')[1];if(!path)return Response.json({private:true});if(init.method==='PUT'){if(conflict){conflict=false;return new Response('',{status:409});}const data=JSON.parse(init.body),old=files.get(path);if(old&&old.sha!==data.sha)return new Response('',{status:409});const bytes=Buffer.from(data.content,'base64');files.set(path,{bytes,sha:'sha-'+(++writes)});return Response.json({content:{sha:'sha-'+writes}},{status:201});}const file=files.get(path);if(file){if(init.headers.Accept==='application/vnd.github.raw+json')return new Response(file.bytes);return Response.json({type:'file',size:file.bytes.length,sha:file.sha,encoding:'base64',content:file.bytes.toString('base64')});}const entries=[...files.keys()].filter(key=>key.startsWith(path+'/')&&!key.slice(path.length+1).includes('/')).map(key=>({type:'file',name:key.slice(path.length+1)}));return entries.length?Response.json({type:'dir',entries}):new Response('',{status:404});};
 const worker=createReceiver(send),env={OWNER_EMAIL:email,GITHUB_ARCHIVE_TOKEN:'test-only-token',GITHUB_ARCHIVE_REPO:'owner/private'},ctx={access:{getIdentity:async()=>({email})}};
 const call=(path,init={},context=ctx)=>worker.fetch(new Request('https://panel.example'+path,init),env,context);
 const action=(mode,value,origin='https://panel.example',context=ctx)=>call('/panel/api/archive?mode='+mode,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({action:value})},context);
 const list=(mode,view='active')=>call('/panel/api/sessions?mode='+mode+'&view='+view).then(r=>r.json());
 return{files,store,sessionId,planId,call,action,list,ctx,calls:()=>calls,conflict:()=>conflict=true};
}
test('archive action requires the owner, a same-origin JSON POST and a valid mode/action',async()=>{
 const f=fixture();assert.equal((await f.action('live','archive','https://panel.example',{})).status,403);assert.equal((await f.action('live','archive','https://stranger.example')).status,403);assert.equal((await f.call('/panel/api/archive')).status,405);assert.equal((await f.action('wrong','archive')).status,400);assert.equal((await f.action('live','delete')).status,400);assert.equal(f.calls(),0);
});
test('archiving either mode hides visits without removing history, plans, images or the other mode',async()=>{
 const f=fixture(),originals=new Map([...f.files].map(([key,value])=>[key,Buffer.from(value.bytes)]));f.conflict();
 assert.equal((await (await f.action('live','archive')).json()).changed,1);assert.equal((await f.list('live')).total,0);assert.equal((await f.list('live','archived')).total,1);assert.equal((await f.list('test')).total,1);
 for(const [key,bytes] of originals)assert.deepEqual(f.files.get(key).bytes,bytes);
 const detail=await (await f.call('/panel/api/session/'+f.sessionId+'?mode=live')).json();assert.equal(detail.plans[0].planId,f.planId);assert.equal((await f.call('/panel/image/'+f.planId+'?mode=live')).status,200);
 assert.equal((await (await f.action('live','archive')).json()).changed,0);assert.equal((await (await f.action('test','archive')).json()).changed,1);assert.equal((await f.list('test')).total,0);assert.equal((await f.list('test','archived')).total,1);
});
test('late events stay archived, new visits stay active and restoring does not mix real/test records',async()=>{
 const f=fixture();await f.action('live','archive');f.store('historial/live/'+f.sessionId+'.json',{sessionId:f.sessionId,mode:'live',events:[{at:'2026-11-29T19:00:00Z'}],confirmedPlanIds:[f.planId]});
 assert.equal((await f.list('live')).total,0);f.store('historial/live/session-new-0001.json',{sessionId:'session-new-0001',mode:'live',events:[{at:'2026-11-29T20:00:00Z'}],confirmedPlanIds:[]});assert.equal((await f.list('live')).total,1);
 const restored=await (await f.action('live','restore')).json();assert.equal(restored.changed,1);assert.equal((await f.list('live')).total,2);assert.equal((await f.list('live','archived')).total,0);assert.equal((await f.list('test')).total,1);
});
