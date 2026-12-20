/** Shared React hooks: data loading, form state with server-side field errors, query string. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, imageUrl } from './api.js';

/**
 * Runs an async loader and tracks { data, error, loading }. It runs again when deps change.
 * reload() runs it again and keeps the current data on screen while it reloads.
 */
export function useLoader(fn, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const seq = useRef(0);
  const run = useCallback(async ({ quiet = false } = {}) => {
    const n = ++seq.current;
    setState((s) => ({ data: quiet ? s.data : undefined, error: null, loading: true }));
    try {
      const data = await fn();
      if (n === seq.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (n === seq.current) setState({ data: undefined, error, loading: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { run(); }, [run]);
  const reload = useCallback((o) => run({ quiet: true, ...o }), [run]);
  return { ...state, reload };
}

/** Shorthand for useLoader(() => api(path, opts)). */
export function useApi(path, opts, deps = []) {
  return useLoader(() => api(path, opts), [path, JSON.stringify(opts || {}), ...deps]);
}

/** Maps API error details ({ fields: { "account.accountNumber": msg } }) to { accountNumber: msg, "account.accountNumber": msg }. */
export function fieldErrors(err) {
  const fields = (err && err.details && err.details.fields) || {};
  const out = {};
  for (const [name, msg] of Object.entries(fields)) { out[name] = msg; out[name.split('.').pop()] = msg; }
  return out;
}

/**
 * Form state. bind(name) gives value/onChange props for an input; fail(err) shows the
 * server's field-level errors (NFR-USE-02) and returns true when at least one matched a known field.
 */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const known = useRef(new Set(Object.keys(initial)));
  const set = useCallback((name, value) => {
    setValues((s) => ({ ...s, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }, []);
  const bind = (name) => {
    known.current.add(name);
    return {
      name,
      value: values[name] ?? '',
      onChange: (e) => set(name, e.target.type === 'checkbox' ? e.target.checked : e.target.value),
    };
  };
  const fail = (err, extraKnown = []) => {
    const f = fieldErrors(err);
    setErrors(f);
    const matched = Object.keys(f).some((k) => known.current.has(k) || extraKnown.includes(k));
    if (matched) setTimeout(() => { const el = document.querySelector('.field.invalid .input'); if (el) el.focus(); }, 0);
    return matched;
  };
  const reset = () => { setValues(initial); setErrors({}); };
  return { values, set, setValues, bind, errors, setErrors, fail, clearErrors: () => setErrors({}), reset };
}

/** A single query-string parameter (e.g. ?id=5). */
export function useQueryParam(name) {
  const [params] = useSearchParams();
  return params.get(name);
}

/** Object URL of a protected image, revoked when the component unmounts. Returns { src, failed }. */
export function useProtectedImage(path) {
  const [state, setState] = useState({ src: null, failed: false });
  useEffect(() => {
    if (!path) return undefined;
    let url = null;
    let alive = true;
    imageUrl(path).then((u) => { url = u; if (alive) setState({ src: u, failed: false }); else URL.revokeObjectURL(u); })
      .catch(() => { if (alive) setState({ src: null, failed: true }); });
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [path]);
  return state;
}

/** Calls fn once after `ms` without further changes to `value` (search boxes). */
export function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
