import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createReceiver} from '../private-api/github-worker.mjs';
const email='owner@example.com',sessionId='session-panel-0001',planId='confirmed-panel-0001';
function fixture(){
 const plan={planId,sessionId,mode:'test',confirmedAt:'2026-11-29T18:00:00Z',city:'Cajamarca',invitation:{cravings:'Café',day:'domingo',time:'17:30',note:'<img src=x onerror=alert(1)>'}};
 const history={schemaVersion:1,sessionId,mode:'test',events:[{id:'event-panel-0001',at:'2026-11-29T18:00:00Z',sequence:1,type:'plan_confirmed',data:{plan}}],counts:[],confirmedPlanIds:[planId]};
 const files=new Map([['historial/test/'+sessionId+'.json',history],['planes/test/'+planId+'.json',plan]]);let requests=0;
 const send=async(url,init)=>{requests++;assert.equal(init.headers.Authorization,'Bearer private-server-token');const path=new URL(url).pathname.split('/contents/')[1];if(!path)return Response.json({private:true});if(path==='historial/test')return Response.json({type:'dir',entries:[{type:'file',name:sessionId+'.json'},{type:'dir',name:'ignored'},{type:'file',name:'../bad.json'}]});if(path==='invitations/test/'+planId+'.png')return new Response(new Uint8Array([137,80,78,71,13,10,26,10,0]));const value=files.get(path);if(!value)return new Response('',{status:404});const bytes=Buffer.from(JSON.stringify(value));return Response.json({type:'file',size:bytes.length,encoding:'base64',content:bytes.toString('base64'),sha:'example-sha'});};
 const env={OWNER_EMAIL:email,GITHUB_ARCHIVE_TOKEN:'private-server-token',GITHUB_ARCHIVE_REPO:'owner/private',ALLOWED_ORIGINS:'https://portfolio.example'},ctx={access:{getIdentity:async()=>({email})}},worker=createReceiver(send);
 const call=(path,context=ctx,init={})=>worker.fetch(new Request('https://collector.example'+path,init),env,context);
 return {call,env,ctx,history,requests:()=>requests};
}
test('panel, JSON and images require trusted Access context; request headers cannot impersonate owner',async()=>{
 const f=fixture();for(const path of ['/panel','/panel/api/sessions','/panel/api/session/'+sessionId,'/panel/image/'+planId]){const response=await f.call(path,{}, {headers:{'Cf-Access-Authenticated-User-Email':email,'Cf-Access-Jwt-Assertion':'forged'}});assert.equal(response.status,403);assert.match(response.headers.get('Cache-Control'),/no-store/);}
 assert.equal((await f.call('/panel',{access:{getIdentity:async()=>({email:'someone-else@example.com'})}})).status,403);delete f.env.OWNER_EMAIL;assert.equal((await f.call('/panel')).status,403);assert.equal(f.requests(),0);
});
test('owner gets protected HTML, bounded session summaries, history and matching plans',async()=>{
 const f=fixture(),page=await f.call('/panel');assert.equal(page.status,200);const html=await page.text();assert.match(html,/Tu rincón con Lati/);assert.ok(!html.includes('private-server-token'));assert.match(page.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);assert.match(page.headers.get('Cache-Control'),/private, no-store/);
 const list=await (await f.call('/panel/api/sessions?mode=test')).json();assert.equal(list.total,1);assert.equal(list.sessions[0].sessionId,sessionId);assert.equal(list.nextOffset,null);
 const detail=await (await f.call('/panel/api/session/'+sessionId+'?mode=test')).json();assert.equal(detail.plans[0].planId,planId);assert.equal(detail.history.events.length,1);
 assert.equal((await f.call('/panel/api/sessions?mode=other')).status,400);assert.equal((await f.call('/panel/api/sessions?offset=-1')).status,400);
});
test('images are owner-only, have no public cache or CORS, and arbitrary paths are refused',async()=>{
 const f=fixture();const image=await f.call('/panel/image/'+planId+'?mode=test&download=1');assert.equal(image.status,200);assert.equal(image.headers.get('Content-Type'),'image/png');assert.match(image.headers.get('Content-Disposition'),/attachment/);assert.equal(image.headers.get('Access-Control-Allow-Origin'),null);assert.match(image.headers.get('Cache-Control'),/private, no-store/);
 assert.equal((await f.call('/panel/image/invalid')).status,404);assert.equal((await f.call('/panel/api/session/invalid')).status,404);assert.equal((await f.call('/panel',f.ctx,{method:'POST'})).status,405);
});
