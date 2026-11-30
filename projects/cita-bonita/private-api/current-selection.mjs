// Reconstruct old histories too; new events carry an exact snapshot per change.
function normalize(source={}){
 const state={cravings:Object.create(null),moods:[],surprise:source.surprise===true,custom:'',date:'',time:'',note:''};
 if(source.cravings&&typeof source.cravings==='object'&&!Array.isArray(source.cravings)){for(const [id,options] of Object.entries(source.cravings)){if(/^[a-z][a-z0-9_-]{0,79}$/.test(id)&&Array.isArray(options))state.cravings[id]=[...new Set(options.filter(o=>typeof o==='string'))];}}
 if(Array.isArray(source.moods))state.moods=[...new Set(source.moods.filter(o=>typeof o==='string'))];
 for(const key of ['custom','date','time','note'])if(typeof source[key]==='string')state[key]=source[key];
 return state;
}
export function currentSelection(events){
 let state=normalize();
 for(const event of events){const data=event.data||{};
  const snapshot=data.snapshot||(event.type==='plan_confirmed'?data.plan?.snapshot:null);
  if(snapshot&&typeof snapshot==='object'&&!Array.isArray(snapshot)){state=normalize(snapshot);continue;}
  if(event.type==='selection'){
   if(data.groupId==='ambience'){if(data.action==='add'&&!state.moods.includes(data.option))state.moods.push(data.option);if(data.action==='remove')state.moods=state.moods.filter(o=>o!==data.option);}
   else if(/^[a-z][a-z0-9_-]{0,79}$/.test(data.groupId||'')){if(data.action==='add'){if(!Object.hasOwn(state.cravings,data.groupId))state.cravings[data.groupId]=[];if(data.option!==null&&!state.cravings[data.groupId].includes(data.option))state.cravings[data.groupId].push(data.option);}else if(data.option===null)delete state.cravings[data.groupId];else if(Object.hasOwn(state.cravings,data.groupId))state.cravings[data.groupId]=state.cravings[data.groupId].filter(o=>o!==data.option);}
  }else if(event.type==='surprise')state.surprise=data.action==='add';
  else if(event.type==='field_change'&&['custom','date','time','note'].includes(data.field)&&typeof data.after==='string')state[data.field]=data.after;
 }
 return state;
}
