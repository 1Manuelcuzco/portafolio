import { archiveInvitation } from './invitations.mjs';
const TYPES = new Set(['session_start', 'selection', 'surprise', 'field_change', 'completion', 'plan_confirmed']);
const ID = /^[a-zA-Z0-9_-]{8,100}$/;
function validEvent(e) {
  return e && e.schemaVersion === 1 && typeof e.id === 'string' && typeof e.sessionId === 'string' && ID.test(e.id) && ID.test(e.sessionId) &&
    Number.isSafeInteger(e.sequence) && e.sequence > 0 && typeof e.at === 'string' && Number.isFinite(Date.parse(e.at)) &&
    ['live', 'test'].includes(e.mode) && TYPES.has(e.type) && e.data && typeof e.data === 'object' && !Array.isArray(e.data) &&
    JSON.stringify(e.data).length <= 12000 &&
    (e.type !== 'selection' || (['add', 'remove'].includes(e.data.action) && typeof e.data.groupId === 'string' && e.data.groupId.length <= 80 && typeof e.data.groupName === 'string' && e.data.groupName.length <= 100 && (e.data.option === null || typeof e.data.option === 'string' && e.data.option.length <= 200))) &&
    (e.type !== 'field_change' || (['custom', 'date', 'time', 'note'].includes(e.data.field) && typeof e.data.before === 'string' && typeof e.data.after === 'string' && e.data.before.length <= 350 && e.data.after.length <= 350)) &&
    (e.type !== 'surprise' || ['add', 'remove'].includes(e.data.action)) &&
    (e.type !== 'completion' || (e.data.snapshot && typeof e.data.snapshot === 'object' && !Array.isArray(e.data.snapshot))) &&
    (e.type !== 'plan_confirmed' || (e.data.plan && typeof e.data.plan.planId === 'string' && ID.test(e.data.plan.planId) && e.data.plan.sessionId === e.sessionId && e.data.plan.mode === e.mode && typeof e.data.plan.confirmedAt === 'string' && Number.isFinite(Date.parse(e.data.plan.confirmedAt)) && e.data.plan.snapshot && e.data.plan.invitation));
}
async function authorized(request, token) {
  if (!token || token.length < 32) return false;
  const supplied = request.headers.get('Authorization') || '';
  const [a, b] = await Promise.all([supplied, 'Bearer ' + token].map(s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
  const aa = new Uint8Array(a), bb = new Uint8Array(b); let difference = 0;
  for (let i = 0; i < aa.length; i++) difference |= aa[i] ^ bb[i];
  return difference === 0;
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url), origin = request.headers.get('Origin');
    const allowed = new Set((env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean));
    const cors = origin && allowed.has(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' } : {};
    const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors, ...headers } });
    if (url.pathname === '/invitations') {
      if (!origin || !allowed.has(origin)) return json({error:'origin_not_allowed'},403);
      if (request.method === 'OPTIONS') return new Response(null,{status:204,headers:cors});
      if (request.method !== 'POST') return json({error:'method_not_allowed'},405);
      return archiveInvitation(request,env,json);
    }
    if (url.pathname === '/events') {
      if (!origin || !allowed.has(origin)) return json({ error: 'origin_not_allowed' }, 403);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
      if (!env.DB) return json({ error: 'storage_not_configured' }, 503);
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'json_required' }, 415);
      if (Number(request.headers.get('Content-Length')) > 60000) return json({ error: 'too_large' }, 413);
      let body;
      try {
        const reader = request.body?.getReader(); if (!reader) return json({ error: 'empty_body' }, 400);
        const chunks = []; let size = 0;
        while (true) { const part = await reader.read(); if (part.done) break; size += part.value.length; if (size > 60000) { await reader.cancel(); return json({ error: 'too_large' }, 413); } chunks.push(part.value); }
        const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
        body = JSON.parse(new TextDecoder().decode(bytes));
      } catch { return json({ error: 'invalid_json' }, 400); }
      if (body.schemaVersion !== 1 || !Array.isArray(body.events) || body.events.length < 1 || body.events.length > 25 || !body.events.every(validEvent)) return json({ error: 'invalid_events' }, 400);
      try {
        const statements = body.events.flatMap(e => {
          const inserts = [env.DB.prepare('INSERT OR IGNORE INTO events (event_id, session_id, sequence, occurred_at, mode, event_type, payload) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(e.id, e.sessionId, e.sequence, e.at, e.mode, e.type, JSON.stringify(e.data))];
          if (e.type === 'plan_confirmed') { const p = e.data.plan; inserts.push(env.DB.prepare('INSERT OR IGNORE INTO confirmed_plans (plan_id,session_id,mode,confirmed_at,payload) VALUES (?,?,?,?,?)').bind(p.planId,e.sessionId,e.mode,p.confirmedAt,JSON.stringify(p))); }
          return inserts;
        });
        await env.DB.batch(statements);
        return json({ acceptedIds: body.events.map(e => e.id) });
      } catch { return json({ error: 'storage_unavailable' }, 503); }
    }
    if (url.pathname === '/admin/plans') {
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
      if (!await authorized(request, env.ADMIN_TOKEN)) return json({ error: 'unauthorized' }, 401);
      if (!env.DB) return json({ error: 'storage_not_configured' }, 503);
      const mode=url.searchParams.get('mode')==='test'?'test':'live',cursor=Number(url.searchParams.get('cursor')||0),session=url.searchParams.get('session');
      if (!Number.isSafeInteger(cursor)||cursor<0||(session&&!ID.test(session))) return json({error:'invalid_filter'},400);
      try {
        const where='mode=?'+(session?' AND session_id=?':''),args=session?[mode,session,cursor]:[mode,cursor];
        const page=await env.DB.prepare(`SELECT rowid AS cursor,payload FROM confirmed_plans WHERE ${where} AND rowid>? ORDER BY rowid LIMIT 1000`).bind(...args).all();
        return json({schemaVersion:1,exportedAt:new Date().toISOString(),mode,plans:page.results.map(row=>JSON.parse(row.payload)),nextCursor:page.results.length===1000?page.results.at(-1).cursor:null},200,{'Content-Disposition':'attachment; filename="pipo-planes-'+mode+'.json"'});
      } catch { return json({error:'storage_unavailable'},503); }
    }
    if (url.pathname === '/admin/export') {
      // Read access is always authenticated; no token is shipped to the public site.
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
      if (!await authorized(request, env.ADMIN_TOKEN)) return json({ error: 'unauthorized' }, 401);
      if (!env.DB) return json({ error: 'storage_not_configured' }, 503);
      const mode = url.searchParams.get('mode') === 'test' ? 'test' : 'live';
      const session = url.searchParams.get('session');
      if (session && !ID.test(session)) return json({ error: 'invalid_session' }, 400);
      const cursor = Number(url.searchParams.get('cursor') || 0);
      if (!Number.isSafeInteger(cursor) || cursor < 0) return json({ error: 'invalid_cursor' }, 400);
      const where = 'mode = ?' + (session ? ' AND session_id = ?' : '');
      const args = session ? [mode, session] : [mode];
      try {
        const page = await env.DB.prepare(`SELECT rowid AS cursor, event_id AS id, session_id AS sessionId, sequence, occurred_at AS at, received_at AS receivedAt, mode, event_type AS type, payload FROM events WHERE ${where} AND rowid > ? ORDER BY rowid LIMIT 1000`).bind(...args, cursor).all();
        const counts = await env.DB.prepare(`SELECT json_extract(payload,'$.groupId') AS groupId, json_extract(payload,'$.groupName') AS groupName, json_extract(payload,'$.option') AS option, SUM(CASE WHEN json_extract(payload,'$.action')='add' THEN 1 ELSE 0 END) AS adds, SUM(CASE WHEN json_extract(payload,'$.action')='remove' THEN 1 ELSE 0 END) AS removes FROM events WHERE ${where} AND event_type='selection' GROUP BY groupId, groupName, option ORDER BY groupName, option`).bind(...args).all();
        const completions = await env.DB.prepare(`SELECT session_id AS sessionId, occurred_at AS at, payload FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY sequence DESC, rowid DESC) AS rank FROM events WHERE ${where} AND event_type='completion') WHERE rank=1`).bind(...args).all();
        const surprise = await env.DB.prepare(`SELECT SUM(CASE WHEN json_extract(payload,'$.action')='add' THEN 1 ELSE 0 END) AS adds, SUM(CASE WHEN json_extract(payload,'$.action')='remove' THEN 1 ELSE 0 END) AS removes FROM events WHERE ${where} AND event_type='surprise'`).bind(...args).all();
        const events = page.results.map(({ payload, ...row }) => ({ ...row, data: JSON.parse(payload) }));
        return json({ schemaVersion: 1, exportedAt: new Date().toISOString(), mode, events, counts: counts.results, surpriseCounts: { adds: surprise.results[0]?.adds || 0, removes: surprise.results[0]?.removes || 0 }, finalSelections: completions.results.map(({ payload, ...row }) => ({ ...row, ...JSON.parse(payload) })), nextCursor: events.length === 1000 ? events.at(-1).cursor : null }, 200, { 'Content-Disposition': 'attachment; filename="pipo-' + mode + '.json"' });
      } catch { return json({ error: 'storage_unavailable' }, 503); }
    }
    return json({ error: 'not_found' }, 404);
  }
};
export { validEvent };
