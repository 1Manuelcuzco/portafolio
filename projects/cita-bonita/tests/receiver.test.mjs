import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../private-api/worker.mjs';
const origin = 'https://portfolio.example', token = 'private-test-token-at-least-32-characters';
function fixture() {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec(readFileSync(new URL('../private-api/schema.sql', import.meta.url), 'utf8'));
  function prepared(sql) { return { bind(...args) { return { sql, args, async all() { return { results: sqlite.prepare(sql).all(...args) }; } }; } }; }
  const env = { ADMIN_TOKEN: token, ALLOWED_ORIGINS: origin, DB: { prepare: prepared, async batch(statements) { sqlite.exec('BEGIN'); try { for (const s of statements) sqlite.prepare(s.sql).run(...s.args); sqlite.exec('COMMIT'); } catch (e) { sqlite.exec('ROLLBACK'); throw e; } } } };
  const call = (path, init = {}) => worker.fetch(new Request('https://collector.example' + path, init), env);
  const post = events => call('/events', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ schemaVersion: 1, events }) });
  const get = query => call('/admin/export' + (query || ''), { headers: { Authorization: 'Bearer ' + token } });
  return { sqlite, env, call, post, get };
}
function event(id, sequence, type, data, mode = 'live') { return { schemaVersion: 1, id, sessionId: 'session-example-0001', sequence, at: '2026-11-28T18:00:00Z', mode, type, data }; }
test('no public reads; wrong origins cannot write; admin token fails closed', async () => {
  const f = fixture(); assert.equal((await f.call('/admin/export')).status, 401);
  assert.equal((await f.call('/events')).status, 403);
  assert.equal((await f.call('/events', { method: 'POST', headers: { Origin: 'https://stranger.example' } })).status, 403);
  assert.equal((await f.call('/events', { method: 'OPTIONS', headers: { Origin: origin } })).status, 204);
  f.env.ADMIN_TOKEN = ''; assert.equal((await f.get()).status, 401); f.sqlite.close();
});
test('retries deduplicate; private export counts and latest snapshots use real SQLite', async () => {
  const f = fixture(), events = [
    event('event-example-001', 1, 'selection', { groupId: 'coffee', groupName: 'Café', option: 'Latte', action: 'add' }),
    event('event-example-002', 2, 'selection', { groupId: 'coffee', groupName: 'Café', option: 'Latte', action: 'remove' }),
    event('event-example-003', 3, 'completion', { snapshot: { cravings: {}, surprise: true } }),
    event('event-example-004', 4, 'completion', { snapshot: { cravings: { coffee: ['Latte'] }, surprise: false } }),
    event('event-example-005', 5, 'selection', { groupId: 'coffee', groupName: 'Café', option: 'Latte', action: 'add' }, 'test')
  ];
  assert.equal((await f.post(events)).status, 200); assert.equal((await f.post(events)).status, 200);
  const response = await f.get(), exported = await response.json();
  assert.equal(response.headers.get('Cache-Control'), 'no-store'); assert.equal(exported.events.length, 4);
  assert.equal(exported.counts[0].adds, 1); assert.equal(exported.counts[0].removes, 1);
  assert.equal(exported.finalSelections.length, 1); assert.equal(exported.finalSelections[0].snapshot.surprise, false);
  assert.equal((await (await f.get('?mode=test')).json()).events.length, 1);
  assert.equal((await (await f.get('?cursor=2')).json()).events.length, 2);
  assert.equal((await (await f.get('?session=session-nonexistent')).json()).events.length, 0);
  f.sqlite.close();
});
test('invalid batches rejected before any writes; unavailable storage never acknowledges', async () => {
  const f = fixture(); assert.equal((await f.post([{ id: 'bad' }])).status, 400);
  const valid = event('event-example-001', 1, 'surprise', { action: 'add' });
  assert.equal((await f.post(Array.from({ length: 26 }, () => valid))).status, 400);
  f.env.DB.batch = async () => { throw Error('offline'); };
  const response = await f.post([valid]); assert.equal(response.status, 503); assert.equal((await response.json()).acceptedIds, undefined);
  f.sqlite.close();
});
test('confirmed plans have a separate protected export and deduplicate with event retries',async()=>{
  const f=fixture();assert.equal((await f.call('/admin/plans')).status,401);
  const plan={schemaVersion:1,planId:'confirmed-plan-0001',sessionId:'session-example-0001',mode:'live',confirmedAt:'2026-11-29T15:00:00Z',snapshot:{cravings:{coffee:['Latte']},moods:['Al aire libre']},invitation:{cravings:'Café (Latte)',ambience:'Al aire libre'}};
  const e=event('event-confirmed-001',1,'plan_confirmed',{plan});
  assert.equal((await f.post([e])).status,200);assert.equal((await f.post([e])).status,200);
  const response=await f.call('/admin/plans',{headers:{Authorization:'Bearer '+token}}),data=await response.json();
  assert.equal(response.status,200);assert.equal(data.plans.length,1);assert.equal(data.plans[0].planId,plan.planId);
  assert.equal(data.events,undefined);assert.equal(data.nextCursor,null);
  const tests=await f.call('/admin/plans?mode=test',{headers:{Authorization:'Bearer '+token}});assert.equal((await tests.json()).plans.length,0);f.sqlite.close();
});
