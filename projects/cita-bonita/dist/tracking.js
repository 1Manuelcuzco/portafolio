/* No server connection is made until endpoint is configured. */
(function (root) {
  'use strict';
  function createTracker(options) {
    const { config = {}, storage, sessionStorage, fetch: send, crypto, now = () => new Date().toISOString(), setTimeout: later, clearTimeout: cancel } = options;
    const prefix = 'pipo.event.v1.';
    let memory = new Map(), busy = false, retryTimer, sendQueued = false, failures = 0, sequence = 0, storageError = false, capturedState;
    const inFlight = new Set();
    const uid = () => crypto.randomUUID();
    let sessionId;
    try { sessionId = sessionStorage.getItem('pipo.session.v1') || uid(); sessionStorage.setItem('pipo.session.v1', sessionId); sequence = Number(sessionStorage.getItem('pipo.sequence.v1')) || 0; } catch { sessionId = uid(); }
    const mode = config.mode === 'test' || (config.mode !== 'live' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(options.hostname || '')) ? 'test' : 'live';
    function pending() {
      const events = new Map(memory);
      try { for (let i = 0; i < storage.length; i++) { const key = storage.key(i); if (key?.startsWith(prefix)) { try { const event = JSON.parse(storage.getItem(key)); if (event?.id) events.set(event.id, event); } catch { /* Skip a damaged entry; never delete unrelated browser data. */ } } } } catch { storageError = true; }
      return [...events.values()].sort((a, b) => a.at.localeCompare(b.at) || a.sequence - b.sequence);
    }
    function emit(type, data) {
      if (config.enabled === false) return;
      const payload = capturedState && ['session_start','selection','surprise','field_change'].includes(type) ? { ...data, snapshot: clone(capturedState) } : data;
      const event = { schemaVersion: 1, id: uid(), sessionId, sequence: ++sequence, at: now(), mode, type, data: payload };
      memory.set(event.id, event);
      try { storage.setItem(prefix + event.id, JSON.stringify(event)); memory.delete(event.id); sessionStorage.setItem('pipo.sequence.v1', String(sequence)); } catch { storageError = true; }
      // Send after this interaction's synchronous changes, without a debounce
      // or waiting for blur, navigation, summary, or confirmation.
      if (!sendQueued) { sendQueued = true; Promise.resolve().then(() => { sendQueued = false; return flush(); }); }
      return event;
    }
    function acknowledge(ids) { for (const id of ids) { memory.delete(id); try { storage.removeItem(prefix + id); } catch { storageError = true; } } }
    async function flush(keepalive = false) {
      if (!config.endpoint || config.enabled === false || (busy && !keepalive)) return;
      // HTTPS only, with localhost HTTP allowed for development.
      let endpoint; try { endpoint = new URL(config.endpoint); } catch { return; }
      if (endpoint.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(endpoint.hostname)) return;
      const batch = [];
      for (const event of pending().filter(e => !inFlight.has(e.id))) { const candidate = [...batch,event]; if (candidate.length > 25 || new TextEncoder().encode(JSON.stringify({schemaVersion:1,events:candidate})).length > 58000) break; batch.push(event); }
      if (!batch.length) return;
      const ownsLock = !busy; if (ownsLock) busy = true;
      cancel(retryTimer); batch.forEach(e => inFlight.add(e.id));
      try {
        const response = await send(endpoint.href, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ schemaVersion: 1, events: batch }), credentials: 'omit', keepalive: true });
        if (!response.ok) throw new Error('Collector unavailable');
        const result = await response.json();
        const sent = new Set(batch.map(e => e.id));
        if (!Array.isArray(result.acceptedIds)) throw new Error('Missing acknowledgements');
        const accepted = result.acceptedIds.filter(id => sent.has(id));
        if (!accepted.length) throw new Error('No events acknowledged');
        acknowledge(accepted); failures = 0;
        if (pending().length) { cancel(retryTimer); retryTimer = later(() => flush(), 0); }
      } catch {
        failures++;
        cancel(retryTimer); retryTimer = later(() => flush(), Math.min(60000, 1000 * 2 ** Math.min(failures, 6)));
      } finally { batch.forEach(e => inFlight.delete(e.id)); if (ownsLock) busy = false; }
    }
    let previous;
    const clone = state => JSON.parse(JSON.stringify(state));
    function capture(state, catalog, reason = 'interaction') {
      if (config.enabled === false) return;
      const current = clone(state), labels = Object.fromEntries(catalog.map(g => [g.id, g.name]));
      capturedState = current;
      if (!previous || JSON.stringify(previous) !== JSON.stringify(current)) {
        try { storage.setItem('pipo.draft.v1.' + sessionId, JSON.stringify({sessionId,mode,at:now(),snapshot:current})); } catch { storageError = true; }
      }
      if (!previous) { previous = current; emit('session_start', { flowVersion: config.flowVersion || 'v1', city: 'Cajamarca' }); return; }
      for (const groupId of new Set([...Object.keys(previous.cravings), ...Object.keys(current.cravings)])) {
        const before = previous.cravings[groupId], after = current.cravings[groupId], base = { groupId, groupName: labels[groupId] || groupId };
        if (!before && after) emit('selection', { ...base, option: null, action: 'add', reason });
        for (const option of before || []) if (!(after || []).includes(option)) emit('selection', { ...base, option, action: 'remove', reason: after ? reason : 'parent_removed' });
        for (const option of after || []) if (!(before || []).includes(option)) emit('selection', { ...base, option, action: 'add', reason });
        if (before && !after) emit('selection', { ...base, option: null, action: 'remove', reason });
      }
      if (previous.surprise !== current.surprise) emit('surprise', { action: current.surprise ? 'add' : 'remove', preservesCravings: true });
      for (const option of previous.moods || []) if (!(current.moods || []).includes(option)) emit('selection', { groupId: 'ambience', groupName: 'Ambiente', option, action: 'remove', reason });
      for (const option of current.moods || []) if (!(previous.moods || []).includes(option)) emit('selection', { groupId: 'ambience', groupName: 'Ambiente', option, action: 'add', reason });
      for (const field of ['custom', 'date', 'time', 'note']) if (previous[field] !== current[field]) emit('field_change', { field, before: previous[field], after: current[field], reason });
      previous = current;
    }
    function complete(state) { emit('completion', { snapshot: clone(state), city: 'Cajamarca' }); }
    let lastConfirmation;
    function confirm(state, invitation) {
      const signature = JSON.stringify({ state, invitation });
      if (!lastConfirmation) { try { const id = sessionStorage.getItem('pipo.lastPlan.v1'); if (id) lastConfirmation = JSON.parse(storage.getItem('pipo.plan.v1.' + id)); } catch { /* Fall back to this visit. */ } }
      if (lastConfirmation?.signature === signature) return lastConfirmation;
      const plan = { schemaVersion: 1, planId: uid(), sessionId, mode, city: 'Cajamarca', confirmedAt: now(), snapshot: clone(state), invitation: clone(invitation) };
      const event = emit('plan_confirmed', { plan });
      const result = { signature, plan, eventId: event?.id || null, persisted: false };
      try { storage.setItem('pipo.plan.v1.' + plan.planId, JSON.stringify({ ...result, persisted: true })); sessionStorage.setItem('pipo.lastPlan.v1', plan.planId); result.persisted = true; } catch { storageError = true; }
      lastConfirmation = result;
      return result;
    }
    return { capture, complete, confirm, emit, flush, pending, status: () => ({ connected: Boolean(config.endpoint), pending: pending().length, mode, storageError, sessionId }) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { createTracker };
  if (root.document) {
    const config = { ...root.PIPO_TRACKING_CONFIG };
    if (new URLSearchParams(root.location.search).get('pipo-test') === '1') config.mode = 'test';
    let local, session; try { local = root.localStorage; session = root.sessionStorage; } catch { /* The tracker falls back to memory if browser storage is unavailable. */ }
    root.PipoAnalytics = createTracker({ config, storage: local, sessionStorage: session, crypto: root.crypto, fetch: root.fetch.bind(root), hostname: root.location.hostname, setTimeout: root.setTimeout.bind(root), clearTimeout: root.clearTimeout.bind(root) });
    root.addEventListener('online', () => root.PipoAnalytics.flush());
    root.document.addEventListener('visibilitychange', () => { if (root.document.hidden) root.PipoAnalytics.flush(true); });
    root.PipoAnalytics.flush();
  }
})(typeof window !== 'undefined' ? window : globalThis);
