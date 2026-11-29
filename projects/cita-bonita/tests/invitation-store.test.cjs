const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fixture(){
 const records=new Map(),calls=[];let acknowledgement=false;
 const db={createObjectStore(){},transaction(){const tx={objectStore(){const act=fn=>{const request={};setTimeout(()=>{request.result=fn();tx.oncomplete?.()},0);return request};return{get:id=>act(()=>records.get(id)),put:record=>act(()=>{records.set(record.planId,record);return record.planId}),getAll:()=>act(()=>[...records.values()])}}};return tx;}};
 const window={PIPO_TRACKING_CONFIG:{enabled:true,endpoint:''},indexedDB:{open(){const request={result:db};setTimeout(()=>{request.onupgradeneeded?.();request.onsuccess()},0);return request}},addEventListener(){},setInterval(){}};
 const context={window,URL,fetch:async(url,options)=>{calls.push({url,options});return Response.json(acknowledgement?{acceptedPlanId:'confirmed-plan-0001'}:{acceptedPlanId:'wrong-id'})}};
 vm.runInNewContext(fs.readFileSync('dist/invitation-store.js','utf8'),context);
 return{store:window.PipoInvitationStore,records,calls,config:window.PIPO_TRACKING_CONFIG,ack:()=>acknowledgement=true};
}
test('exact PNG stays queued without connection or matching acknowledgement and retries once',async()=>{
 const f=fixture(),blob=new Blob(['exact PNG bytes'],{type:'image/png'}),plan={planId:'confirmed-plan-0001',sessionId:'session-example-0001',mode:'test'};
 await f.store.save(plan,blob);await f.store.flush();assert.equal(f.calls.length,0);
 f.config.endpoint='https://collector.example/events';await f.store.flush();assert.equal((await f.store.get(plan.planId)).archived,false);assert.equal(f.calls[0].options.body,blob);
 f.ack();await f.store.flush();assert.equal((await f.store.get(plan.planId)).archived,true);assert.equal(f.calls[1].url.searchParams.get('mode'),'test');
 await f.store.flush();assert.equal(f.calls.length,2);await f.store.save(plan,new Blob(['changed']));assert.equal((await f.store.get(plan.planId)).blob,blob);
});
