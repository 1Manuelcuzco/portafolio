// Images stay in IndexedDB until the private receiver explicitly acknowledges them.
// No GitHub credential belongs in this file or in the public configuration.
(function(root){
 'use strict';
 let database, sending=false;
 function open(){return database||(database=new Promise((resolve,reject)=>{const request=root.indexedDB.open('pipo-invitations-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('images',{keyPath:'planId'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);}));}
 async function transaction(mode,action){const db=await open();return new Promise((resolve,reject)=>{const tx=db.transaction('images',mode),request=action(tx.objectStore('images'));tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
 async function get(id){return transaction('readonly',store=>store.get(id));}
 async function save(plan,blob){const previous=await get(plan.planId);if(previous)return previous;const record={planId:plan.planId,sessionId:plan.sessionId,mode:plan.mode,blob,archived:false};await transaction('readwrite',store=>store.put(record));return record;}
 async function flush(){
  const config=root.PIPO_TRACKING_CONFIG;if(sending||!config?.enabled||!config.endpoint)return;
  sending=true;
  try{const records=await transaction('readonly',store=>store.getAll());for(const record of records){if(record.archived)continue;const url=new URL(config.endpoint);url.pathname=url.pathname.replace(/\/events\/?$/,'/invitations');url.search='';url.searchParams.set('plan',record.planId);url.searchParams.set('session',record.sessionId);url.searchParams.set('mode',record.mode);
   try{const response=await fetch(url,{method:'POST',headers:{'Content-Type':'image/png'},body:record.blob,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)continue;const result=await response.json();if(result.acceptedPlanId!==record.planId)continue;await transaction('readwrite',store=>store.put({...record,archived:true}));}catch{/* Retain the exact PNG for the next visit or retry. */}
  }}catch{/* IndexedDB may be unavailable; confirmation and download still work. */}finally{sending=false;}
 }
 root.PipoInvitationStore={get,save,flush};root.addEventListener('online',flush);root.setInterval(flush,30000);flush();
})(window);
