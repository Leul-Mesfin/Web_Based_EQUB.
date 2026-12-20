/**
 * Toasts and dialogs. toast(), openModal() and confirmDialog() can be called from any event
 * handler; <FeedbackHost/> (mounted once inside the router) renders them.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icon, I } from './icons.jsx';

function store(initial) {
  let value = initial;
  const subs = new Set();
  return {
    get: () => value,
    set: (fn) => { value = fn(value); subs.forEach((s) => s()); },
    subscribe: (s) => { subs.add(s); return () => subs.delete(s); },
  };
}

let seq = 0;
const toasts = store([]);
const modals = store([]);

export function toast(message, kind = 'info', ms = 4500) {
  const id = ++seq;
  toasts.set((list) => [...list, { id, message, kind }]);
  setTimeout(() => toasts.set((list) => list.filter((t) => t.id !== id)), ms);
}

/**
 * Opens a dialog. render({ close }) returns the dialog content, normally a <ModalFrame>.
 * Returns close().
 */
export function openModal(render, { onClose } = {}) {
  const id = ++seq;
  const close = () => {
    if (!modals.get().some((m) => m.id === id)) return;
    modals.set((list) => list.filter((m) => m.id !== id));
    if (onClose) onClose();
  };
  modals.set((list) => [...list, { id, render, close }]);
  return close;
}

/** Confirmation dialog; resolves true or false. */
export function confirmDialog(title, message, { confirmLabel = 'Confirm', kind = 'primary' } = {}) {
  return new Promise((resolve) => {
    let decided = false;
    openModal(({ close }) => (
      <ModalFrame title={title} close={close} actions={[
        { label: 'Cancel', onClick: () => { decided = true; resolve(false); } },
        { label: confirmLabel, kind, onClick: () => { decided = true; resolve(true); } },
      ]}>
        {typeof message === 'string' ? <p>{message}</p> : message}
      </ModalFrame>
    ), { onClose: () => { if (!decided) resolve(false); } });
  });
}

/** Shows an image large in a dialog. */
export function zoomImage(src, title) {
  openModal(({ close }) => (
    <ModalFrame title={title} close={close} wide>
      <div className="img-zoom"><img src={src} alt={title} /></div>
    </ModalFrame>
  ));
}

function ActionButton({ action, close }) {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (!action.onClick) { close(); return; }
    setBusy(true);
    let keep = false;
    try {
      keep = (await action.onClick(close)) === true;
    } catch (e) {
      keep = true;
      if (!e.handled) toast(e.message || 'Something went wrong.', 'error');
    }
    setBusy(false);
    if (!keep && action.closes !== false) close();
  };
  return (
    <button type="button" className={`btn ${action.kind || ''}`.trim()} disabled={busy || action.disabled} onClick={click}>
      {busy ? <><span className="spinner" /> Working...</> : action.label}
    </button>
  );
}

/**
 * Dialog frame. actions: [{ label, kind, onClick(close) }]. An action without onClick closes the
 * dialog; onClick may return true to keep the dialog open (for example after a validation error).
 */
export function ModalFrame({ title, close, wide, actions = [], children }) {
  const box = useRef(null);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    const first = box.current && box.current.querySelector('.modal-body input:not([type=hidden]):not([disabled]), .modal-body select, .modal-body textarea');
    const t = first ? setTimeout(() => first.focus(), 30) : null;
    return () => { document.removeEventListener('keydown', esc); clearTimeout(t); };
  }, [close]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={box} className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}><Icon paths={I.close} /></button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-foot">
          {actions.length
            ? actions.filter(Boolean).map((a) => <ActionButton key={a.label} action={a} close={close} />)
            : <button type="button" className="btn" onClick={close}>Close</button>}
        </div>
      </div>
    </div>
  );
}

export function FeedbackHost() {
  const t = useSyncExternalStore(toasts.subscribe, toasts.get);
  const m = useSyncExternalStore(modals.subscribe, modals.get);
  return (
    <>
      {m.map((x) => <x.render key={x.id} close={x.close} />)}
      <div className="toasts" role="status" aria-live="polite">
        {t.map((x) => <div key={x.id} className={`toast ${x.kind}`}>{x.message}</div>)}
      </div>
    </>
  );
}
