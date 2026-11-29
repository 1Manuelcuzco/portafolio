import {test} from 'node:test';
import assert from 'node:assert/strict';
import {archiveInvitation} from '../private-api/invitations.mjs';
function fixture(){
 const bytes=new Uint8Array(40);bytes.set([137,80,78,71,13,10,26,10],0);bytes.set(new TextEncoder().encode('IHDR'),12);const view=new DataView(bytes.buffer);view.setUint32(16,1080);view.setUint32(20,1426);
 const env={GITHUB_ARCHIVE_REPO:'owner/private-invitations',GITHUB_ARCHIVE_TOKEN:'server-only-secret',DB:{prepare:()=>({bind:()=>({all:async()=>({results:[{payload:'{}'}]})})})}};
 const request=(body=bytes)=>new Request('https://collector.example/invitations?plan=confirmed-plan-0001&session=session-example-0001&mode=live',{method:'POST',headers:{'Content-Type':'image/png'},body});
 const json=(data,status=200)=>new Response(JSON.stringify(data),{status});return{bytes,env,request,json};
}
test('archive refuses public repositories and invalid/unconfirmed images before writing',async()=>{
 const f=fixture();let writes=0;
 const github=async(url,init)=>{if(init.method==='PUT')writes++;return Response.json({private:false});};
 assert.equal((await archiveInvitation(f.request(),f.env,f.json,github)).status,503);assert.equal(writes,0);
 assert.equal((await archiveInvitation(f.request('not a PNG'),f.env,f.json,github)).status,400);
 f.env.DB.prepare=()=>({bind:()=>({all:async()=>({results:[]})})});
 assert.equal((await archiveInvitation(f.request(),f.env,f.json,github)).status,409);assert.equal(writes,0);
});
test('private archive saves exact PNG once; retries acknowledge only identical bytes',async()=>{
 const f=fixture();let stored=null,writes=0;
 const github=async(url,init)=>{
  assert.equal(init.headers.Authorization,'Bearer server-only-secret');
  if(!url.includes('/contents/'))return Response.json({private:true});
  if(init.method==='PUT'){writes++;const body=JSON.parse(init.body);stored=Uint8Array.from(atob(body.content),c=>c.charCodeAt(0));assert.deepEqual(stored,f.bytes);return Response.json({content:{}},{status:201});}
  if(!stored)return new Response('',{status:404});
  const prefix=new TextEncoder().encode('blob '+stored.length+'\0'),data=new Uint8Array(prefix.length+stored.length);data.set(prefix);data.set(stored,prefix.length);
  return Response.json({sha:Buffer.from(await crypto.subtle.digest('SHA-1',data)).toString('hex')});
 };
 const first=await archiveInvitation(f.request(),f.env,f.json,github);assert.equal((await first.json()).acceptedPlanId,'confirmed-plan-0001');
 assert.equal((await archiveInvitation(f.request(),f.env,f.json,github)).status,200);assert.equal(writes,1);
 const changed=f.bytes.slice();changed[39]=1;assert.equal((await archiveInvitation(f.request(changed),f.env,f.json,github)).status,409);assert.equal(writes,1);
});
