import {validEvent} from './worker.mjs';
import {openArchive,StorageError} from './github-storage.mjs';
import {archiveInvitation} from './invitations.mjs';
import {servePanel} from './panel.mjs';
const ID=/^[a-zA-Z0-9_-]{8,100}$/;
async function readJson(request){const reader=request.body?.getReader();if(!reader)throw Error();const chunks=[];let length=0;while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>60000){await reader.cancel();throw Error()}chunks.push(part.value);}const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return JSON.parse(new TextDecoder().decode(bytes));}
export function createReceiver(send=fetch){return {async fetch(request,env,ctx){
 const url=new URL(request.url),origin=request.headers.get('Origin'),allowed=new Set((env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean));
 const cors=allowed.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'}:{};
 const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...cors}});
 if(url.pathname==='/panel'||url.pathname.startsWith('/panel/'))return servePanel(request,env,ctx,send);
 if(url.pathname==='/health'&&request.method==='GET')return json({service:'lati-private-archive',version:'1.2.0'});
 if(!['/events','/invitations'].includes(url.pathname))return json({error:'not_found'},404);
 if(!origin||!allowed.has(origin))return json({error:'origin_not_allowed'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(request.method!=='POST')return json({error:'method_not_allowed'},405);
 try{
  if(url.pathname==='/events'){
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'json_required'},415);
   if(Number(request.headers.get('Content-Length'))>60000)return json({error:'too_large'},413);
   let body;try{body=await readJson(request)}catch{return json({error:'invalid_json'},400)}
   if(body.schemaVersion!==1||!Array.isArray(body.events)||body.events.length<1||body.events.length>25||!body.events.every(validEvent))return json({error:'invalid_events'},400);
   const archive=await openArchive(env,send),groups=new Map();
   for(const event of body.events){const key=event.mode+'/'+event.sessionId;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(event);if(event.type==='plan_confirmed')await archive.immutable('planes/'+event.mode+'/'+event.data.plan.planId+'.json',event.data.plan);}
   for(const events of groups.values())await archive.append(events[0].mode,events[0].sessionId,events);
   return json({acceptedIds:body.events.map(e=>e.id)});
  }
  const planId=url.searchParams.get('plan'),session=url.searchParams.get('session'),mode=url.searchParams.get('mode');
  if(!ID.test(planId||'')||!ID.test(session||'')||!['live','test'].includes(mode))return json({error:'invalid_plan'},400);
  const archive=await openArchive(env,send);
  const readConfirmedPlan=async()=>{const found=await archive.read('planes/'+mode+'/'+planId+'.json');return {results:found&&found.value.sessionId===session&&found.value.mode===mode?[{payload:JSON.stringify(found.value)}]:[]};};
  return archiveInvitation(request,{...env,readConfirmedPlan},json,send);
 }catch(error){return json({error:error instanceof StorageError?error.code:'archive_unavailable'},503);}
}};}
export default createReceiver();
