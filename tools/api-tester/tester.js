/* Equb API Tester: runs the Postman collection's requests and test scripts in the browser. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const VARS_KEY = 'equb-api-tester-vars';
  const PW_KEY = 'equb-api-tester-pw';
  const store = {
    get(k, area) { try { return (area || localStorage).getItem(k); } catch (_) { return null; } },
    set(k, v, area) { try { (area || localStorage).setItem(k, v); } catch (_) { /* storage blocked */ } },
    del(k) { try { localStorage.removeItem(k); } catch (_) { /* ignore */ } },
  };

  let collection; let env = {}; let initialVars = {}; let vars = {};
  const flat = []; // { id, folder, item }
  const edits = {}; // id -> { url, body, auth }
  const results = {}; // id -> { state, tests, response }
  let currentId = null; let running = false; let stopRequested = false;

  // ---------- variables ----------
  function lookup(name) {
    if (name === 'baseUrl') return '/api/v1';
    if (name === 'adminPassword') return $('admin-password').value;
    if (Object.prototype.hasOwnProperty.call(vars, name) && vars[name] !== '') return vars[name];
    if (Object.prototype.hasOwnProperty.call(env, name)) return env[name];
    return undefined;
  }
  function resolve(s) {
    return String(s == null ? '' : s).replace(/\{\{(\w+)\}\}/g, (m, k) => { const v = lookup(k); return v === undefined ? m : String(v); });
  }
  function saveVars() { store.set(VARS_KEY, JSON.stringify(vars)); renderVars(); }

  // ---------- Postman "pm" stand-in ----------
  function makePm(ctx) {
    const pm = {
      test(name, fn) {
        try { fn(); ctx.tests.push({ name, pass: true }); } catch (e) { ctx.tests.push({ name, pass: false, err: e && e.message ? e.message : String(e) }); }
      },
      expect: chai.expect,
      collectionVariables: { get: (k) => vars[k], set: (k, v) => { vars[k] = v; } },
      variables: { get: (k) => lookup(k), replaceIn: (s) => resolve(s) },
      execution: { skipRequest() { ctx.skip = true; } },
      sendRequest(opts, cb) {
        const p = (async () => {
          try {
            const headers = Array.isArray(opts.header) ? Object.fromEntries(opts.header.map((h) => [h.key, h.value])) : (opts.header || {});
            const r = await fetch(resolve(opts.url), { method: opts.method || 'GET', headers, body: opts.body && opts.body.raw });
            const text = await r.text();
            cb && cb(null, { code: r.status, text: () => text, json: () => JSON.parse(text) });
          } catch (e) { cb && cb(e); }
        })();
        ctx.pending.push(p);
      },
    };
    if (ctx.res) {
      const r = ctx.res;
      pm.response = {
        code: r.status, status: r.statusText, responseTime: r.ms,
        headers: { get: (n) => r.headers.get(n), has: (n) => r.headers.has(n) },
        text: () => r.text,
        json: () => JSON.parse(r.text),
        to: { have: { header(n) { if (!r.headers.has(n)) throw new chai.AssertionError(`expected response to have header ${n}`); } } },
      };
    }
    return pm;
  }
  function runScript(code, ctx, label) {
    if (!code) return;
    try {
      // eslint-disable-next-line no-new-func
      new Function('pm', 'console', code)(makePm(ctx), console);
    } catch (e) {
      ctx.tests.push({ name: `${label} script error`, pass: false, err: e.message });
    }
  }
  const scriptOf = (events, listen) => (events || []).filter((e) => e.listen === listen).map((e) => [].concat(e.script.exec).join('\n')).join('\n');

  // ---------- request building ----------
  function authRoleOf(item) {
    const a = item.request.auth;
    if (!a || a.type !== 'bearer') return '';
    const tok = (a.bearer.find((b) => b.key === 'token') || {}).value || '';
    const m = /^\{\{(\w+)Token\}\}/.exec(tok);
    return m ? m[1] : '';
  }
  function originalToken(item) {
    const a = item.request.auth;
    if (!a || a.type !== 'bearer') return '';
    return (a.bearer.find((b) => b.key === 'token') || {}).value || '';
  }
  function current(id) {
    const { item } = flat.find((f) => f.id === id);
    const e = edits[id] || {};
    return {
      url: e.url !== undefined ? e.url : item.request.url.raw,
      body: e.body !== undefined ? e.body : (item.request.body ? item.request.body.raw : ''),
      auth: e.auth !== undefined ? e.auth : authRoleOf(item),
    };
  }

  async function send(id) {
    const { item } = flat.find((f) => f.id === id);
    const cur = current(id);
    const pre = { tests: [], pending: [], skip: false };
    runScript(scriptOf(collection.event, 'prerequest'), pre, 'Collection pre-request');
    runScript(scriptOf(item.event, 'prerequest'), pre, 'Pre-request');
    await Promise.all(pre.pending);
    if (pre.skip) {
      results[id] = { state: 'skip', tests: [{ name: 'Skipped by its pre-request script (not needed in this setup)', pass: true }], response: null };
      saveVars(); return results[id];
    }

    const headers = {};
    for (const h of item.request.header || []) if (!h.disabled) headers[h.key] = resolve(h.value);
    const role = cur.auth;
    if (role) {
      const orig = originalToken(item);
      const tokenTpl = role === authRoleOf(item) && orig ? orig : `{{${role}Token}}`;
      headers.Authorization = `Bearer ${resolve(tokenTpl)}`;
    }
    const method = item.request.method;
    const hasBody = method !== 'GET' && method !== 'HEAD' && cur.body && cur.body.trim();
    if (hasBody && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

    const url = resolve(cur.url);
    const t0 = performance.now();
    let res;
    try {
      const r = await fetch(url, { method, headers, body: hasBody ? resolve(cur.body) : undefined, cache: 'no-store' });
      const buf = await r.arrayBuffer();
      const type = r.headers.get('Content-Type') || '';
      const textual = /json|text|csv|html|xml|javascript/.test(type) || buf.byteLength === 0;
      res = { status: r.status, statusText: r.statusText, headers: r.headers, ms: Math.round(performance.now() - t0), type, buf, text: textual ? new TextDecoder().decode(buf) : '' };
    } catch (e) {
      results[id] = { state: 'fail', tests: [{ name: 'Request could not be sent', pass: false, err: e.message }], response: null };
      return results[id];
    }

    const ctx = { tests: [], pending: [], skip: false, res };
    runScript(scriptOf(item.event, 'test'), ctx, 'Test');
    runScript(scriptOf(collection.event, 'test'), ctx, 'Global test');
    await Promise.all(ctx.pending);
    const state = ctx.tests.every((t) => t.pass) ? 'pass' : 'fail';
    results[id] = { state, tests: [...pre.tests, ...ctx.tests], response: res, sentUrl: url };
    saveVars();
    return results[id];
  }

  // ---------- rendering ----------
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
    }
    for (const kid of kids) if (kid != null) n.append(kid);
    return n;
  }

  function renderSidebar() {
    const nav = $('sidebar');
    nav.replaceChildren();
    collection.item.forEach((folder, fi) => {
      const ids = folder.item.map((_, ii) => `${fi}-${ii}`);
      const pass = ids.filter((i) => results[i] && results[i].state === 'pass').length;
      const done = ids.filter((i) => results[i]).length;
      const wrap = el('div', { class: 'folder' + (ids.includes(currentId) || fi === 0 ? '' : ' closed') });
      const head = el('button', { type: 'button', onclick: () => wrap.classList.toggle('closed') },
        el('span', {}, folder.name), el('span', { class: 'muted small' }, done ? `${pass}/${ids.length}` : `${ids.length}`));
      const ul = el('ul');
      folder.item.forEach((item, ii) => {
        const id = `${fi}-${ii}`;
        const r = results[id];
        ul.append(el('li', { class: 'item' + (id === currentId ? ' active' : ''), onclick: () => select(id), title: item.name },
          el('span', { class: `m ${item.request.method}` }, item.request.method),
          el('span', { class: 'n' }, item.name),
          el('span', { class: 'dot' + (r ? ' ' + r.state : '') })));
      });
      wrap.append(head, ul);
      nav.append(wrap);
    });
  }

  function renderVars() {
    const tb = $('vars');
    tb.replaceChildren();
    const keys = Object.keys(vars).filter((k) => vars[k] !== '' && vars[k] != null);
    if (!keys.length) { tb.append(el('tr', {}, el('td', { colspan: '2', class: 'muted' }, 'Nothing saved yet.'))); return; }
    for (const k of keys) {
      let v = String(vars[k]);
      if (v.length > 60) v = v.slice(0, 40) + `… (${v.length} chars)`;
      tb.append(el('tr', {}, el('td', {}, k), el('td', {}, v)));
    }
  }

  function updateResolved() {
    if (!currentId) return;
    $('req-resolved').textContent = resolve($('req-url').value);
  }

  function shorten(value) {
    if (typeof value === 'string' && value.length > 300) return value.slice(0, 120) + `… [${value.length} characters]`;
    if (Array.isArray(value)) return value.map(shorten);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shorten(v)]));
    return value;
  }

  function renderResult(id) {
    const r = results[id];
    if (!r) { $('response').hidden = true; return; }
    $('response').hidden = false;
    const res = r.response;
    const status = $('res-status');
    status.textContent = res ? `${res.status} ${res.statusText || ''}` : (r.state === 'skip' ? 'Skipped' : 'No response');
    status.className = 'status ' + (res && res.status < 400 ? 'ok' : 'err');
    $('res-time').textContent = res ? `${res.ms} ms` : '';
    $('res-type').textContent = res ? (res.type || '') : '';

    const ul = $('res-tests');
    ul.replaceChildren();
    const ordered = [...r.tests.filter((t) => !t.name.startsWith('[global]')), ...r.tests.filter((t) => t.name.startsWith('[global]'))];
    for (const t of ordered) {
      ul.append(el('li', { class: (t.pass ? 'pass' : 'fail') + (t.name.startsWith('[global]') ? ' global' : '') }, t.name,
        t.pass ? null : el('span', { class: 'err' }, t.err || '')));
    }
    if (!ordered.length) ul.append(el('li', { class: 'muted' }, 'No checks for this request.'));

    const box = $('res-body');
    box.replaceChildren();
    if (!res) return;
    if (res.type.includes('image/')) {
      box.append(el('img', { src: URL.createObjectURL(new Blob([res.buf], { type: res.type })), alt: 'Image returned by the API' }));
    } else if (res.type.includes('pdf')) {
      const a = el('a', { href: URL.createObjectURL(new Blob([res.buf], { type: 'application/pdf' })), target: '_blank', rel: 'noopener' }, `Open the PDF (${res.buf.byteLength} bytes)`);
      box.append(a);
    } else if (res.text) {
      let shown = res.text;
      try { shown = JSON.stringify(shorten(JSON.parse(res.text)), null, 2); } catch (_) { /* not JSON */ }
      box.append(el('pre', {}, shown));
    } else {
      box.append(el('p', { class: 'muted' }, res.buf.byteLength ? `Binary response, ${res.buf.byteLength} bytes.` : 'Empty body.'));
    }
  }

  function select(id) {
    currentId = id;
    try { history.replaceState(null, '', '#' + id); } catch (_) { /* ignore */ }
    const { folder, item } = flat.find((f) => f.id === id);
    const cur = current(id);
    $('empty').hidden = true;
    $('request').hidden = false;
    $('req-folder').textContent = folder.name;
    $('req-name').textContent = item.name;
    $('req-desc').textContent = item.request.description || folder.description || '';
    $('req-method').textContent = item.request.method;
    $('req-method').className = `method m ${item.request.method}`;
    $('req-url').value = cur.url;
    $('req-auth').value = cur.auth;
    const showBody = item.request.method !== 'GET';
    $('body-wrap').hidden = !showBody;
    $('req-body').value = cur.body || '';
    updateResolved();
    renderResult(id);
    renderSidebar();
  }

  function summary() {
    const all = Object.values(results);
    const tests = all.flatMap((r) => r.tests);
    const failedReq = flat.filter((f) => results[f.id] && results[f.id].state === 'fail');
    const s = $('summary');
    s.hidden = false;
    s.className = 'summary' + (failedReq.length ? ' bad' : '');
    s.textContent = `${all.length} of ${flat.length} requests sent · ${tests.filter((t) => t.pass).length}/${tests.length} checks passed`
      + (failedReq.length ? ` · failing: ${failedReq.map((f) => f.item.name).join(', ')}` : '');
  }

  // ---------- actions ----------
  async function sendCurrent() {
    if (!currentId || running) return;
    if (!$('admin-password').value) { $('admin-password').focus(); }
    const btn = $('send');
    btn.disabled = true; btn.textContent = 'Sending…';
    try { await send(currentId); } finally { btn.disabled = false; btn.textContent = 'Send'; }
    select(currentId);
    summary();
  }

  async function runAll() {
    if (running) return;
    if (!$('admin-password').value) { alert('Enter the admin password first.'); $('admin-password').focus(); return; }
    running = true; stopRequested = false;
    $('run-all').disabled = true; $('stop-run').hidden = false;
    for (const k of Object.keys(results)) delete results[k];
    for (const f of flat) {
      if (stopRequested) break;
      currentId = f.id;
      $('run-all').textContent = `Running ${flat.indexOf(f) + 1}/${flat.length}…`;
      await send(f.id);
      renderSidebar();
      summary();
    }
    running = false;
    $('run-all').disabled = false; $('run-all').textContent = 'Run all'; $('stop-run').hidden = true;
    const firstFail = flat.find((f) => results[f.id] && results[f.id].state === 'fail');
    select(firstFail ? firstFail.id : flat[0].id);
  }

  function resetVars() {
    if (!confirm('Clear all saved variables and results? (Your test data in the database stays.)')) return;
    vars = { ...initialVars };
    store.del(VARS_KEY);
    for (const k of Object.keys(results)) delete results[k];
    $('summary').hidden = true;
    renderVars(); renderSidebar();
    if (currentId) select(currentId);
  }

  // ---------- start ----------
  async function init() {
    const [c, e] = await Promise.all([fetch('/collection.json').then((r) => r.json()), fetch('/environment.json').then((r) => r.json()).catch(() => ({ values: [] }))]);
    collection = c;
    for (const v of e.values || []) if (v.enabled !== false) env[v.key] = v.value;
    for (const v of c.variable || []) initialVars[v.key] = v.value;
    let saved = {};
    try { saved = JSON.parse(store.get(VARS_KEY) || '{}'); } catch (_) { saved = {}; }
    vars = { ...initialVars, ...saved };
    c.item.forEach((folder, fi) => folder.item.forEach((item, ii) => flat.push({ id: `${fi}-${ii}`, folder, item })));

    const pw = $('admin-password');
    pw.value = store.get(PW_KEY, sessionStorage) || '';
    pw.addEventListener('input', () => { store.set(PW_KEY, pw.value, sessionStorage); });

    $('req-url').addEventListener('input', () => { (edits[currentId] = edits[currentId] || {}).url = $('req-url').value; updateResolved(); });
    $('req-body').addEventListener('input', () => { (edits[currentId] = edits[currentId] || {}).body = $('req-body').value; });
    $('req-auth').addEventListener('change', () => { (edits[currentId] = edits[currentId] || {}).auth = $('req-auth').value; });
    $('reset-req').addEventListener('click', () => { delete edits[currentId]; select(currentId); });
    $('send').addEventListener('click', sendCurrent);
    $('req-url').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') sendCurrent(); });
    $('run-all').addEventListener('click', runAll);
    $('stop-run').addEventListener('click', () => { stopRequested = true; });
    $('reset').addEventListener('click', resetVars);

    renderVars();
    renderSidebar();
    const fromHash = location.hash.slice(1);
    if (flat.some((f) => f.id === fromHash)) select(fromHash);

    fetch('/api/v1/health').then((r) => r.json()).then((j) => {
      $('server-status').textContent = j.status === 'ok' ? 'Equb server online' : 'Equb server not reachable';
    }).catch(() => { $('server-status').textContent = 'Equb server not reachable: start it with npm start'; });
  }

  init().catch((e) => {
    document.body.prepend(el('p', { class: 'summary bad' }, 'Could not load the collection: ' + e.message));
  });
}());
