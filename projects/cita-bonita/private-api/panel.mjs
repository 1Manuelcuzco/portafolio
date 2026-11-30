import {openArchive} from './github-storage.mjs';
import {panelHtml} from './panel-view.mjs';
import {currentSelection} from './current-selection.mjs';
const ID=/^[a-zA-Z0-9_-]{8,100}$/;
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Vary':'Cookie, Cf-Access-Jwt-Assertion'};
export async function ownerAuthorized(env,ctx){
 if(!env.OWNER_EMAIL||!ctx?.access?.getIdentity)return false;
 try{const identity=await ctx.access.getIdentity();return typeof identity?.email==='string'&&identity.email.toLowerCase()===env.OWNER_EMAIL.toLowerCase();}catch{return false;}
}
export async function servePanel(request,env,ctx,send=fetch){
 const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...privateHeaders,'Content-Type':'application/json; charset=utf-8'}});
 if(!await ownerAuthorized(env,ctx))return new Response('Panel privado. Inicia sesión con tu cuenta autorizada mediante Cloudflare Access.',{status:403,headers:{...privateHeaders,'Content-Type':'text/plain; charset=utf-8'}});
 const url=new URL(request.url),pathname=url.pathname;
 const archiveAction=pathname==='/panel/api/archive';
 if(request.method!=='GET'&&!(archiveAction&&request.method==='POST'))return json({error:'method_not_allowed'},405);
 if(pathname==='/panel'||pathname==='/panel/'){
  const nonce=crypto.randomUUID();return new Response(panelHtml(nonce),{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`}});
 }
 const mode=url.searchParams.get('mode')||'live';if(!['live','test'].includes(mode))return json({error:'invalid_filter'},400);
 try{
  if(archiveAction){
   if(request.method!=='POST')return json({error:'method_not_allowed'},405);
   if(request.headers.get('Origin')!==url.origin)return json({error:'origin_not_allowed'},403);
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'json_required'},415);
   const reader=request.body?.getReader();if(!reader)return json({error:'invalid_action'},400);let text='',size=0;const decoder=new TextDecoder();
   while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>1024){await reader.cancel();return json({error:'too_large'},413);}text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();
   let body;try{body=JSON.parse(text)}catch{return json({error:'invalid_action'},400);}
   if(!body||!['archive','restore'].includes(body.action))return json({error:'invalid_action'},400);
   const archive=await openArchive(env,send),files=await archive.list('historial/'+mode),ids=files.filter(f=>f.name.endsWith('.json')&&ID.test(f.name.slice(0,-5))).map(f=>f.name.slice(0,-5));
   const result=await archive.setArchived(mode,ids,body.action==='archive');return json({mode,action:body.action,changed:result.changed});
  }
  if(pathname==='/panel/api/sessions'){
   const offset=Number(url.searchParams.get('offset')||0);if(!Number.isSafeInteger(offset)||offset<0)return json({error:'invalid_filter'},400);
   const view=url.searchParams.get('view')||'active';if(!['active','archived'].includes(view))return json({error:'invalid_filter'},400);
   const archive=await openArchive(env,send),archived=await archive.archivedSessions(mode),files=(await archive.list('historial/'+mode)).filter(f=>f.name.endsWith('.json')&&ID.test(f.name.slice(0,-5))&&archived.has(f.name.slice(0,-5))===(view==='archived')).sort((a,b)=>a.name.localeCompare(b.name));
   const page=files.slice(offset,offset+20),sessions=[];
   // Bounded GitHub requests; no background polling of private records.
   for(let i=0;i<page.length;i+=5){const rows=await Promise.all(page.slice(i,i+5).map(f=>archive.read('historial/'+mode+'/'+f.name)));for(const row of rows){if(!row)continue;const r=row.value,events=r.events||[];sessions.push({sessionId:r.sessionId,firstAt:events[0]?.at,lastAt:events.at(-1)?.at,eventCount:events.length,confirmedCount:r.confirmedPlanIds?.length||0});}}
   sessions.sort((a,b)=>(b.lastAt||'').localeCompare(a.lastAt||''));return json({sessions,total:files.length,nextOffset:offset+page.length<files.length?offset+page.length:null});
  }
  const sessionMatch=pathname.match(/^\/panel\/api\/session\/([a-zA-Z0-9_-]{8,100})$/);
  if(sessionMatch){const archive=await openArchive(env,send),record=await archive.read('historial/'+mode+'/'+sessionMatch[1]+'.json');if(!record)return json({error:'not_found'},404);const ids=[...new Set(record.value.confirmedPlanIds||[])].filter(id=>ID.test(id)).slice(-20);const plans=[];for(const id of ids){const plan=await archive.read('planes/'+mode+'/'+id+'.json');if(plan&&plan.value.sessionId===sessionMatch[1]&&plan.value.mode===mode)plans.push(plan.value);}return json({history:{...record.value,currentSelection:record.value.currentSelection||currentSelection(record.value.events||[])},plans});}
  const imageMatch=pathname.match(/^\/panel\/image\/([a-zA-Z0-9_-]{8,100})$/);
  if(imageMatch){const archive=await openArchive(env,send),bytes=await archive.image('invitations/'+mode+'/'+imageMatch[1]+'.png');if(!bytes)return json({error:'not_found'},404);return new Response(bytes,{headers:{...privateHeaders,'Content-Type':'image/png',...(url.searchParams.get('download')==='1'?{'Content-Disposition':'attachment; filename="invitacion-'+imageMatch[1]+'.png"'}:{})}});}
  return json({error:'not_found'},404);
 }catch{return json({error:'archive_unavailable'},503);}
}
