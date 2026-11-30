import {test} from 'node:test';
import assert from 'node:assert/strict';
import {currentSelection} from '../private-api/current-selection.mjs';
test('unfinished visits retain current choices without summary or confirmation',()=>{
 const events=[{type:'selection',data:{groupId:'coffee',option:null,action:'add'}},{type:'selection',data:{groupId:'coffee',option:'Latte',action:'add'}},{type:'selection',data:{groupId:'coffee',option:'Latte',action:'remove'}},{type:'selection',data:{groupId:'ambience',option:'Al aire libre',action:'add'}},{type:'field_change',data:{field:'date',after:'2026-12-07'}}];
 const draft=currentSelection(events);assert.deepEqual(draft.cravings.coffee,[]);assert.deepEqual(draft.moods,['Al aire libre']);assert.equal(draft.date,'2026-12-07');assert.equal(events.some(e=>e.type==='plan_confirmed'),false);
});
test('exact change snapshots replace old drafts and later edits do not change a confirmed plan',()=>{
 const plan={snapshot:{cravings:{coffee:['Latte']},note:'Primera nota'}};const latest={cravings:{chocolate:['Con leche']},moods:[],surprise:false,date:'',time:'',custom:'',note:'Cambió de idea'};
 const draft=currentSelection([{type:'plan_confirmed',data:{plan}},{type:'selection',data:{groupId:'chocolate',action:'add',option:null,snapshot:latest}}]);assert.deepEqual(Object.keys(draft.cravings),['chocolate']);assert.equal(draft.note,'Cambió de idea');assert.equal(plan.snapshot.note,'Primera nota');
});
