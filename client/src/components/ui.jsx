/**
 * Presentational building blocks shared by every page. React escapes all text it renders,
 * so user-provided data never becomes HTML (Section 3.5.5.5 XSS prevention).
 */
import { Children, cloneElement, forwardRef, isValidElement, useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmt } from '../lib/format.js';
import { Icon, I } from './icons.jsx';
import { toast } from './feedback.jsx';

// ---------- status badges ----------
const BADGE = {
  green: ['APPLIED', 'YES', 'ACTIVE', 'ON_TIME', 'SUCCESS', 'SIGNED', 'DISBURSED', 'CONFIRMED', 'PAID', 'PAID_OUT', 'ELIGIBLE', 'OPEN', 'WON', 'SENT', 'VERIFIED'],
  amber: ['LATE', 'AT_RISK', 'PENDING', 'PENDING_PAYMENT', 'PENDING_APPROVAL', 'AWAITING_PAYOUT', 'READY_FOR_DRAW', 'PAYMENT_IN_PROGRESS', 'APPROVED', 'PAID_LATE', 'UNPAID', 'COLLECTING', 'INFO', 'RUNNING', 'LOCKED'],
  red: ['NO', 'OVERDUE', 'BLACKLISTED', 'FAILED', 'DISBURSEMENT_FAILED', 'FLAGGED', 'CONTESTED', 'SUSPENDED', 'INELIGIBLE_OVERDUE', 'REJECTED'],
  blue: ['AWARDED', 'DRAWN', 'SCHEDULED', 'FROZEN', 'CHAPA', 'ADMIN', 'MEMBER'],
  violet: ['RECORD_OFFICER', 'AUDITOR', 'SCHEDULER', 'EARLY', 'VOTE'],
  gray: ['EXPIRED', 'REVOKED', 'USED', 'CLOSED', 'EXITED', 'VOIDED', 'ABANDONED', 'CANCELLED', 'MANUAL', 'CASH', 'SYSTEM', 'CYCLE_COMPLETE'],
};
const LABELS = { INELIGIBLE_OVERDUE: 'Ineligible (overdue)', RECORD_OFFICER: 'Record Officer', MANUAL: 'Cash', PAYMENT_IN_PROGRESS: 'In progress', CYCLE_COMPLETE: 'Cycle complete', PENDING_APPROVAL: 'Pending approval' };

export function Badge({ status, text }) {
  const s = String(status || '').toUpperCase();
  const color = Object.keys(BADGE).find((k) => BADGE[k].includes(s)) || 'gray';
  return <span className={`badge ${color}`}>{text || LABELS[s] || fmt.label(s)}</span>;
}

// ---------- feedback ----------
export function AlertBox({ kind = 'info', title, children }) {
  return (
    <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      <div>{title ? <strong>{title}</strong> : null}{title && children ? ' ' : null}{children || null}</div>
    </div>
  );
}

export function Loading({ text = 'Loading...' }) {
  return <div className="loading">{text}</div>;
}

/** Renders loading / error / content for a useLoader() result. */
export function Async({ state, errorTitle, children }) {
  if (state.error) return <AlertBox kind="error" title={errorTitle}>{state.error.message}</AlertBox>;
  if (state.data === undefined) return <Loading />;
  return children(state.data);
}

export function Mono({ children, title }) {
  return <span className="mono" title={title}>{children}</span>;
}

// ---------- layout ----------
export function PageHead({ title, subtitle, actions, children }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}{children}</div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </div>
  );
}

export function Card({ title, subtitle, actions, children, className = '', style }) {
  return (
    <section className={`card ${className}`.trim()} style={style}>
      {title ? (
        <div className="card-head">
          <div><h2>{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div>
          {actions ? <div className="page-actions">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Kpi({ label, value, tone, hint, to, prefix, children }) {
  const body = (
    <>
      <div className="label">{label}</div>
      <div className="value">{prefix ? <small>{prefix}</small> : null}{value}</div>
      {hint ? <div className="hint">{hint}</div> : null}
      {children}
    </>
  );
  const cls = `card kpi ${tone || ''}`.trim();
  return to ? <Link className={cls} to={to}>{body}</Link> : <div className={cls}>{body}</div>;
}

const isBlank = (v) => v === undefined || v === null || v === '';

/** Definition list from [label, value] pairs. */
export function Dl({ items }) {
  return (
    <dl className="dl">
      {items.filter(Boolean).map(([k, v]) => [
        <dt key={`t-${k}`}>{k}</dt>,
        <dd key={`d-${k}`}>{isBlank(v) ? '-' : v}</dd>,
      ])}
    </dl>
  );
}

/** Label/value row inside a .receipt box. */
export function Row({ label, children }) {
  return <div className="row"><span>{label}</span>{typeof children === 'string' ? <span>{children}</span> : children}</div>;
}

/**
 * Data table. columns: [{ label, key | render(row), num, cls }]; onRow makes rows clickable.
 */
export function DataTable({ columns, rows, empty = 'No records found.', onRow, rowKey }) {
  const cols = columns.filter(Boolean);
  if (!rows || !rows.length) return <div className="empty">{empty}</div>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr>{cols.map((c, i) => <th key={i} className={c.num ? 'num' : c.cls || ''}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={rowKey ? rowKey(r) : ri} onClick={onRow ? () => onRow(r) : undefined} style={onRow ? { cursor: 'pointer' } : undefined}>
              {cols.map((c, ci) => {
                const v = c.render ? c.render(r) : r[c.key];
                const blank = isBlank(v) || v === false || (Array.isArray(v) && !v.filter(Boolean).length);
                return <td key={ci} className={c.num ? 'num' : c.cls || ''}>{blank ? (c.cls === 'actions' ? '' : '-') : v}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- forms ----------
/**
 * Labelled form field with hint and inline error (NFR-USE-02). The first child element
 * receives the generated id so the label points at it.
 */
export function Field({ label, hint, optional, full, error, hidden, className = '', children }) {
  const autoId = useId();
  let id = autoId;
  const kids = Children.map(children, (child, i) => {
    if (i === 0 && isValidElement(child) && typeof child.type !== 'symbol') {
      id = child.props.id || autoId;
      return cloneElement(child, { id });
    }
    return child;
  });
  const cls = ['field', full ? 'full' : '', error ? 'invalid' : '', hidden ? 'hidden' : '', className].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      {label !== undefined ? <label htmlFor={id}>{label}{optional ? <span className="opt"> (optional)</span> : null}</label> : null}
      {kids}
      {hint ? <div className="field-hint">{hint}</div> : null}
      {error ? <div className="field-error">{error}</div> : null}
    </div>
  );
}

export const Input = forwardRef(function Input(props, ref) {
  return <input ref={ref} className="input" type="text" autoComplete="off" {...props} />;
});

export function Textarea(props) {
  return <textarea className="input" {...props} />;
}

/** options: [{ value, label, disabled }] */
export function Select({ options, ...props }) {
  return (
    <select className="input" {...props}>
      {options.map((o) => <option key={String(o.value)} value={o.value} disabled={o.disabled}>{o.label}</option>)}
    </select>
  );
}

/** Password input with an eye button to show or hide the password. */
export function PasswordInput({ id, ...props }) {
  const [show, setShow] = useState(false);
  const label = show ? 'Hide password' : 'Show password';
  return (
    <div className="pw-wrap">
      <input id={id} className="input" autoComplete="off" {...props} type={show ? 'text' : 'password'} />
      <button type="button" className="pw-toggle" aria-label={label} title={label} aria-pressed={String(show)}
        onClick={(e) => { setShow(!show); e.currentTarget.previousSibling.focus(); }}>
        <Icon paths={show ? I.eyeOff : I.eye} />
      </button>
    </div>
  );
}

export function Checkbox({ label, children, ...props }) {
  return <label className="check"><input type="checkbox" {...props} /><span>{label}{children}</span></label>;
}

/**
 * Button that disables itself and shows a spinner while its async onClick runs.
 * Errors are shown as a toast unless the handler marks them handled (e.handled = true).
 */
export function BusyButton({ onClick, children, className = 'btn', type = 'button', disabled, ...props }) {
  const [busy, setBusy] = useState(false);
  const click = async (e) => {
    // Enter in a form "clicks" its submit button, so submit buttons run here too (no page reload).
    if (type === 'submit') e.preventDefault();
    if (busy) return;
    setBusy(true);
    try { await onClick(e); } catch (err) { if (!err.handled) toast(err.message || 'Something went wrong.', 'error'); } finally { setBusy(false); }
  };
  return (
    <button type={type} className={className} disabled={disabled || busy} onClick={click} {...props}>
      {busy ? <><span className="spinner" /> Working...</> : children}
    </button>
  );
}

/** Light/dark theme switch (public/theme.js keeps the choice). */
export function ThemeToggle({ className = 'icon-btn' }) {
  const current = () => (window.ekubTheme && window.ekubTheme.current() === 'dark' ? 'dark' : 'light');
  const [theme, setTheme] = useState(current);
  useEffect(() => {
    const on = () => setTheme(current());
    window.addEventListener('ekub-theme', on);
    return () => window.removeEventListener('ekub-theme', on);
  }, []);
  const dark = theme === 'dark';
  return (
    <button type="button" className={`${className} theme-toggle`} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}
      onClick={() => { if (window.ekubTheme) window.ekubTheme.toggle(); }}>
      <Icon paths={dark ? I.sun : I.moon} />
    </button>
  );
}

/** Multi-step wizard header. */
export function Stepper({ steps, step }) {
  return (
    <div className="stepper">
      {steps.map((s, i) => <div key={s} className={`step${i + 1 === step ? ' active' : i + 1 < step ? ' done' : ''}`}>{s}</div>)}
    </div>
  );
}

/** Scrollable agreement text; calls onEnd once the reader has scrolled to the bottom. */
export function ContractBox({ text, onEnd, label = 'Contract text', style }) {
  return (
    <div className="contract-text" tabIndex={0} aria-label={label} style={style}
      onScroll={(e) => { const el = e.currentTarget; if (onEnd && el.scrollTop + el.clientHeight >= el.scrollHeight - 8) onEnd(); }}>
      {text}
    </div>
  );
}

/** Link that downloads a protected file (receipt PDF etc.). */
export function DownloadLink({ onDownload, children }) {
  return <a href="#" onClick={(e) => { e.preventDefault(); e.stopPropagation(); Promise.resolve(onDownload()).catch((err) => toast(err.message, 'error')); }}>{children}</a>;
}

/** YES / NO progress bar for group votes. */
export function VoteBar({ yes, no, total, title }) {
  const pct = (n) => `${total ? (n / total) * 100 : 0}%`;
  return (
    <div className="vote-bar" title={title}>
      <div className="yes" style={{ width: pct(yes) }} />
      <div className="no" style={{ width: pct(no) }} />
    </div>
  );
}
