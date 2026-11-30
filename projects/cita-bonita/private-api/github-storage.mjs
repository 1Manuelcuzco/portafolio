import {currentSelection} from './current-selection.mjs';
// GitHub credentials exist only in the Worker's environment, never in Pages.
const MAX_FILE = 900000;
class StorageError extends Error { constructor(code){super(code);this.code=code;} }
function encode(bytes){let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
function decode(content){return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g,'')),c=>c.charCodeAt(0)));}
export async function openArchive(env,send=fetch){
 if(!env.GITHUB_ARCHIVE_TOKEN||!/^[-\w.]+\/[-\w.]+$/.test(env.GITHUB_ARCHIVE_REPO||''))throw new StorageError('archive_not_configured');
 const base='https://api.github.com/repos/'+env.GITHUB_ARCHIVE_REPO;
 const headers={Authorization:'Bearer '+env.GITHUB_ARCHIVE_TOKEN,Accept:'application/vnd.github.object+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Lati-private-archive'};
 const request=(url,init={})=>send(url,{...init,headers:{...headers,...init.headers},signal:AbortSignal.timeout(20000)});
 const info=await request(base);if(!info.ok)throw new StorageError('archive_unavailable');if((await info.json()).private!==true)throw new StorageError('archive_must_be_private');
 async function read(path){const response=await request(base+'/contents/'+path);if(response.status===404)return null;if(!response.ok)throw new StorageError('archive_unavailable');const file=await response.json();if(file.type!=='file'||file.encoding!=='base64'||file.size>MAX_FILE)throw new StorageError('archive_file_too_large');return {sha:file.sha,value:JSON.parse(decode(file.content))};}
 async function write(path,value,sha){const bytes=new TextEncoder().encode(JSON.stringify(value,null,2)+'\n');if(bytes.length>MAX_FILE)throw new StorageError('archive_file_too_large');return request(base+'/contents/'+path,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Actualizar registro de Lati',content:encode(bytes),...(sha?{sha}:{})})});}
 async function immutable(path,value){for(let attempt=0;attempt<3;attempt++){const old=await read(path);if(old){if(JSON.stringify(old.value)!==JSON.stringify(value))throw new StorageError('immutable_plan');return;}const response=await write(path,value);if(response.ok)return;if(![409,422].includes(response.status))throw new StorageError('archive_unavailable');}throw new StorageError('archive_conflict');}
 async function append(mode,sessionId,incoming){
  const path='historial/'+mode+'/'+sessionId+'.json';
  for(let attempt=0;attempt<4;attempt++){
   const old=await read(path),events=new Map((old?.value.events||[]).map(e=>[e.id,e]));let added=false;
   for(const event of incoming){if(events.has(event.id)){if(JSON.stringify(events.get(event.id))!==JSON.stringify(event))throw new StorageError('event_conflict');}else{events.set(event.id,event);added=true;}}
   if(!added)return;
   const ordered=[...events.values()].sort((a,b)=>a.sequence-b.sequence||a.id.localeCompare(b.id));
   const report={schemaVersion:1,sessionId,mode,events:ordered,counts:countSelections(ordered),currentSelection:currentSelection(ordered),latestReview:[...ordered].reverse().find(e=>e.type==='completion')?.data.snapshot||null,confirmedPlanIds:ordered.filter(e=>e.type==='plan_confirmed').map(e=>e.data.plan.planId)};
   const response=await write(path,report,old?.sha);if(response.ok)return;if(![409,422].includes(response.status))throw new StorageError('archive_unavailable');
  }
  throw new StorageError('archive_conflict');
 }
 async function list(path){const response=await request(base+'/contents/'+path);if(response.status===404)return [];if(!response.ok)throw new StorageError('archive_unavailable');const payload=await response.json(),entries=Array.isArray(payload)?payload:payload.entries;if(!Array.isArray(entries))throw new StorageError('archive_unavailable');return entries.filter(e=>e.type==='file').map(e=>({name:e.name}));}
 async function image(path){const response=await request(base+'/contents/'+path,{headers:{Accept:'application/vnd.github.raw+json'}});if(response.status===404)return null;if(!response.ok)throw new StorageError('archive_unavailable');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>2*1024*1024||bytes.length<8||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))throw new StorageError('invalid_image');return bytes;}
 async function archivedSessions(mode){const index=await read('archivo/'+mode+'.json');return new Set((index?.value.items||[]).map(item=>item.sessionId));}
 async function setArchived(mode,ids,archived){
  const path='archivo/'+mode+'.json',timestamp=new Date().toISOString();
  for(let attempt=0;attempt<4;attempt++){
   const old=await read(path),items=new Map((old?.value.items||[]).map(item=>[item.sessionId,item]));let changed=0;
   for(const sessionId of ids){if(archived&&!items.has(sessionId)){items.set(sessionId,{sessionId,archivedAt:timestamp});changed++;}else if(!archived&&items.delete(sessionId))changed++;}
   if(!changed)return {changed:0};
   const response=await write(path,{schemaVersion:1,mode,items:[...items.values()].sort((a,b)=>a.sessionId.localeCompare(b.sessionId)),updatedAt:timestamp},old?.sha);
   if(response.ok)return {changed};if(![409,422].includes(response.status))throw new StorageError('archive_unavailable');
  }
  throw new StorageError('archive_conflict');
 }
 return {read,immutable,append,list,image,archivedSessions,setArchived};
}
export function countSelections(events){const counts=new Map();for(const event of events){if(event.type!=='selection')continue;const d=event.data,key=JSON.stringify([d.groupId,d.option]);if(!counts.has(key))counts.set(key,{groupId:d.groupId,groupName:d.groupName,option:d.option,adds:0,removes:0});counts.get(key)[d.action==='add'?'adds':'removes']++;}return [...counts.values()];}
export {StorageError};
