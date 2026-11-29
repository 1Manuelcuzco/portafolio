const MAX_PNG = 2 * 1024 * 1024;
const ID = /^[a-zA-Z0-9_-]{8,100}$/;
async function readPng(request){
 const reader=request.body?.getReader();if(!reader)throw Error('invalid_png');
 const chunks=[];let length=0;
 while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>MAX_PNG){await reader.cancel();throw Error('too_large')}chunks.push(part.value);}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 const signature=[137,80,78,71,13,10,26,10];if(bytes.length<33||!signature.every((n,i)=>bytes[i]===n)||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')throw Error('invalid_png');
 const view=new DataView(bytes.buffer),width=view.getUint32(16),height=view.getUint32(20);if(width!==1080||height<600||height>20000)throw Error('invalid_dimensions');
 return bytes;
}
export async function archiveInvitation(request,env,json,github=fetch){
 const url=new URL(request.url),planId=url.searchParams.get('plan'),session=url.searchParams.get('session'),mode=url.searchParams.get('mode');
 if(!ID.test(planId||'')||!ID.test(session||'')||!['test','live'].includes(mode))return json({error:'invalid_plan'},400);
 if((!env.DB&&!env.readConfirmedPlan)||!env.GITHUB_ARCHIVE_TOKEN||!/^[-\w.]+\/[-\w.]+$/.test(env.GITHUB_ARCHIVE_REPO||''))return json({error:'archive_not_configured'},503);
 if(request.headers.get('Content-Type')!=='image/png')return json({error:'png_required'},415);
 if(Number(request.headers.get('Content-Length'))>MAX_PNG)return json({error:'too_large'},413);
 let bytes;try{bytes=await readPng(request)}catch(e){return json({error:e.message},e.message==='too_large'?413:400)}
 try{
  const found=env.readConfirmedPlan?await env.readConfirmedPlan():await env.DB.prepare('SELECT payload FROM confirmed_plans WHERE plan_id=? AND session_id=? AND mode=?').bind(planId,session,mode).all();
  if(!found.results.length)return json({error:'confirmation_pending'},409);
  const base='https://api.github.com/repos/'+env.GITHUB_ARCHIVE_REPO,headers={'Authorization':'Bearer '+env.GITHUB_ARCHIVE_TOKEN,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Pipo-private-invitations'};
  // Recheck visibility every time. Refuse to write a PNG to a public repository.
  const repo=await github(base,{headers});if(!repo.ok)return json({error:'archive_unavailable'},503);
  if((await repo.json()).private!==true)return json({error:'archive_must_be_private'},503);
  const path='/contents/invitations/'+mode+'/'+planId+'.png';
  const prefix=new TextEncoder().encode('blob '+bytes.length+'\0'),gitBytes=new Uint8Array(prefix.length+bytes.length);gitBytes.set(prefix);gitBytes.set(bytes,prefix.length);
  const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-1',gitBytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
  const existing=await github(base+path,{headers:{...headers,Accept:'application/vnd.github.object+json'}});
  if(existing.ok){if((await existing.json()).sha!==sha)return json({error:'immutable_invitation'},409);return json({acceptedPlanId:planId});}
  if(existing.status!==404)return json({error:'archive_unavailable'},503);
  let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const saved=await github(base+path,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Guardar invitación '+planId,content:btoa(binary)})});
  if(!saved.ok)return json({error:'archive_unavailable'},503);
  return json({acceptedPlanId:planId});
 }catch{return json({error:'archive_unavailable'},503);}
}
