const { test } = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const { createTracker } = require('../dist/tracking.js');
function storage() { const map = new Map(); return { get length() { return map.size; }, key: i => [...map.keys()][i], getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k) }; }
function fixture(config = {}, extra = {}) {
  const local = storage(), session = storage(), timers = new Map(); let timer = 0;
  const options = { config: { enabled: true, endpoint: '', ...config }, storage: local, sessionStorage: session, crypto: webcrypto, hostname: 'localhost', setTimeout: (f, delay) => { timers.set(++timer, { f, delay }); return timer; }, clearTimeout: id => timers.delete(id), ...extra };
  return { tracker: createTracker(options), options, local, session, timers };
}
const catalog = [{ id: 'coffee', name: 'Café' }];
const initial = () => ({ cravings: {}, surprise: false, custom: '', date: '', time: '', note: '' });
test('tracks repeated adds/removes, automatic group selection, and parent removal; ignores compression', () => {
  const { tracker } = fixture(), state = initial(); tracker.capture(state, catalog);
  state.cravings.coffee = ['Latte']; tracker.capture(state, catalog);
  tracker.capture(state, catalog, 'compress');
  state.cravings.coffee = []; tracker.capture(state, catalog);
  state.cravings.coffee = ['Latte']; tracker.capture(state, catalog);
  delete state.cravings.coffee; tracker.capture(state, catalog);
  const events = tracker.pending().filter(e => e.type === 'selection');
  assert.deepEqual(events.map(e => [e.data.option, e.data.action]), [[null,'add'],['Latte','add'],['Latte','remove'],['Latte','add'],['Latte','remove'],[null,'remove']]);
  assert.equal(events.at(-2).data.reason, 'parent_removed');
});
test('surprise preserves history and drafts; completion records exact final state', () => {
  const { tracker } = fixture(), state = initial(); tracker.capture(state, catalog);
  state.cravings.coffee = ['Latte']; tracker.capture(state, catalog);
  state.surprise = true; tracker.capture(state, catalog); tracker.complete(state);
  assert.equal(tracker.pending().filter(e => e.type === 'selection').length, 2);
  const final = tracker.pending().find(e => e.type === 'completion').data.snapshot;
  assert.equal(final.surprise, true); assert.deepEqual(final.cravings.coffee, ['Latte']);
  state.surprise = false; tracker.capture(state, catalog);
  assert.equal(final.surprise, true); // Immutable snapshot.
  assert.deepEqual(tracker.pending().filter(e => e.type === 'surprise').map(e => e.data.action), ['add','remove']);
});
test('no endpoint means zero requests; queue survives tracker reload with same session', async () => {
  let calls = 0; const f = fixture({}, { fetch: async () => { calls++; } });
  f.tracker.capture(initial(), catalog); await f.tracker.flush(); assert.equal(calls, 0);
  const next = createTracker(f.options); assert.equal(next.pending().length, 1); assert.equal(next.status().sessionId, f.tracker.status().sessionId);
  next.emit('surprise', { action: 'add' }); assert.equal(next.pending().at(-1).sequence, 2);
});
test('failed sends keep IDs; only explicit acknowledgements are removed', async () => {
  let fail = true, sent;
  const f = fixture({ endpoint: 'https://collector.example/events' }, { fetch: async (_url, init) => { sent = JSON.parse(init.body).events; if (fail) throw Error('offline'); return { ok: true, json: async () => ({ acceptedIds: [sent[0].id] }) }; } });
  f.tracker.capture(initial(), catalog); f.tracker.emit('surprise', { action: 'add' });
  const ids = f.tracker.pending().map(e => e.id); await f.tracker.flush(); assert.deepEqual(f.tracker.pending().map(e => e.id), ids);
  fail = false; await f.tracker.flush(); assert.deepEqual(f.tracker.pending().map(e => e.id), [ids[1]]);
  assert.deepEqual(sent.map(e => e.id), ids); await f.tracker.flush(); assert.equal(f.tracker.pending().length, 0);
});
test('free text commits are deduplicated and test/live modes remain distinct', () => {
  const f = fixture(), state = initial(); f.tracker.capture(state, catalog);
  state.custom = 'Churros'; f.tracker.capture(state, catalog, 'text_commit'); f.tracker.capture(state, catalog, 'change');
  assert.equal(f.tracker.pending().filter(e => e.type === 'field_change').length, 1); assert.equal(f.tracker.status().mode, 'test');
  assert.equal(fixture({ mode: 'live' }).tracker.status().mode, 'live');
  const broken = fixture({}, { storage: { get length() { throw Error('blocked'); }, setItem() { throw Error('quota'); } } });
  broken.tracker.capture(initial(), catalog); assert.equal(broken.tracker.pending().length, 1); assert.equal(broken.tracker.status().storageError, true);
});
test('ambience selections and removals are counted separately from food', () => {
  const { tracker } = fixture(), state = { ...initial(), moods: [] }; tracker.capture(state, catalog);
  state.moods = ['Al aire libre', 'Con musiquita de fondo']; tracker.capture(state, catalog);
  tracker.capture(state, catalog, 'render');
  state.moods = ['Tú elige, confío en ti']; tracker.capture(state, catalog);
  tracker.complete(state);
  const events = tracker.pending().filter(e => e.type === 'selection');
  assert.deepEqual(events.map(e => [e.data.option,e.data.action]), [['Al aire libre','add'],['Con musiquita de fondo','add'],['Al aire libre','remove'],['Con musiquita de fondo','remove'],['Tú elige, confío en ti','add']]);
  assert(events.every(e => e.data.groupId === 'ambience'));
  assert.deepEqual(tracker.pending().find(e => e.type === 'completion').data.snapshot.moods, state.moods);
});
test('confirmation is separate from summaries, immutable, and repeated confirmation is idempotent', () => {
  const f=fixture(),state={...initial(),moods:['Con musiquita de fondo']};f.tracker.capture(state,catalog);f.tracker.complete(state);
  assert.equal(f.tracker.pending().filter(e=>e.type==='plan_confirmed').length,0);
  const view={cravings:'Café',ambience:'Con musiquita de fondo',day:'sábado',time:'6 p. m.',note:''};
  const first=f.tracker.confirm(state,view),again=f.tracker.confirm(state,view);
  assert.equal(first.plan.planId,again.plan.planId);assert.equal(first.persisted,true);
  assert.equal(f.tracker.pending().filter(e=>e.type==='plan_confirmed').length,1);
  const reloaded=createTracker(f.options).confirm(state,view);assert.equal(reloaded.plan.planId,first.plan.planId);
  state.note='Sin azúcar';assert.equal(first.plan.snapshot.note,'');
  assert.notEqual(f.tracker.confirm(state,view).plan.planId,first.plan.planId);
  assert(f.local.getItem('pipo.plan.v1.'+first.plan.planId));
});

test('a selection is persisted and sent automatically without another interaction or confirmation', async () => {
  const calls=[];const f=fixture({endpoint:'https://collector.example/events'},{fetch:async(_url,init)=>{const events=JSON.parse(init.body).events;calls.push({events,keepalive:init.keepalive});return {ok:true,json:async()=>({acceptedIds:events.map(e=>e.id)})}}});
  const state={...initial(),moods:[]};f.tracker.capture(state,catalog);state.cravings.coffee=['Latte'];f.tracker.capture(state,catalog);
  const draft=JSON.parse(f.local.getItem('pipo.draft.v1.'+f.tracker.status().sessionId));assert.deepEqual(draft.snapshot.cravings,{coffee:['Latte']});
  await new Promise(resolve=>setImmediate(resolve));assert.equal(calls.length,1);assert.equal(calls[0].keepalive,true);assert.ok(calls[0].events.some(e=>e.type==='selection'&&e.data.option==='Latte'));assert.ok(!calls[0].events.some(e=>['completion','plan_confirmed'].includes(e.type)));assert.deepEqual(calls[0].events.at(-1).data.snapshot,state);assert.equal(f.tracker.pending().length,0);
});

test('leaving while a save is in flight sends newer changes with keepalive', async () => {
  const calls=[],resolvers=[];const f=fixture({endpoint:'https://collector.example/events'},{fetch:(_url,init)=>{const events=JSON.parse(init.body).events;calls.push({events,keepalive:init.keepalive});return new Promise(resolve=>resolvers.push(()=>resolve({ok:true,json:async()=>({acceptedIds:events.map(e=>e.id)})})))}});
  const state=initial();f.tracker.capture(state,catalog);await Promise.resolve();assert.equal(calls.length,1);
  state.cravings.coffee=[];f.tracker.capture(state,catalog);const closing=f.tracker.flush(true);assert.equal(calls.length,2);assert.equal(calls[1].keepalive,true);assert.ok(calls[1].events.every(e=>e.type==='selection'));assert.equal(calls[1].events[0].data.action,'add');
  resolvers[1]();await closing;resolvers[0]();await new Promise(resolve=>setImmediate(resolve));assert.equal(f.tracker.pending().length,0);
});
