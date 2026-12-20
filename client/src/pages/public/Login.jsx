/** Sign in (FR-1.1). Staff sign in with a username, members with their email address. */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, homeFor, session } from '../../lib/api.js';
import { useForm } from '../../lib/hooks.js';
import { AlertBox, BusyButton, Field, Input, PasswordInput, ThemeToggle } from '../../components/ui.jsx';

const NOTICES = {
  idle: ['info', 'Your session ended after 30 minutes of inactivity. Please sign in again.'],
  expired: ['info', 'Your session has expired. Please sign in again.'],
  logout: ['success', 'You have been signed out.'],
  reset: ['success', 'Your password has been changed. Sign in with your new password.'],
};

export function AuthFrame({ title, sub, children, foot, logo = 'E', logoStyle, themeToggle = true }) {
  return (
    <>
      {themeToggle ? <div className="auth-theme"><ThemeToggle /></div> : null}
      <div className="auth-page">
        <div>
          <div className="auth-card">
            <div className="auth-logo" style={logoStyle}>{logo}</div>
            <h1>{title}</h1>
            <p className="sub">{sub}</p>
            {children}
            {foot ? <div className="auth-foot">{foot}</div> : null}
          </div>
          {title === 'Addis Digital Ekub' ? <p className="auth-org">Web-Based Ekub Management System - Addis Digital Ekub Association, Merkato</p> : null}
        </div>
      </div>
    </>
  );
}

export default function Login() {
  const [params] = useSearchParams();
  const reason = params.get('reason');
  const navigate = useNavigate();
  const form = useForm({ username: '', password: '' });
  const [msg, setMsg] = useState(NOTICES[reason] ? { kind: NOTICES[reason][0], text: NOTICES[reason][1] } : null);

  // Already signed in: go straight to the portal.
  useEffect(() => {
    if (session.token && !reason) api('/auth/me').then((u) => navigate(homeFor(u.role), { replace: true })).catch(() => session.clear());
  }, [reason, navigate]);

  const submit = async () => {
    setMsg(null);
    const { username, password } = form.values;
    const errs = {};
    if (!username.trim()) errs.username = 'Enter your email address or username.';
    if (!password) errs.password = 'Enter your password.';
    if (Object.keys(errs).length) { form.setErrors(errs); return; }
    form.clearErrors();
    try {
      const res = await api('/auth/login', { method: 'POST', body: { username: username.trim(), password } });
      session.set(res.token, res.expiresAt);
      navigate(homeFor(res.user.role), { replace: true });
    } catch (err) {
      err.handled = true;
      if (!form.fail(err)) {
        const d = err.details || {};
        const extra = d.attemptsRemaining !== undefined ? ` ${d.attemptsRemaining} attempt(s) remaining before the account is locked for 15 minutes.` : '';
        setMsg({ kind: d.lockedMinutesRemaining ? 'warning' : 'error', text: err.message + extra });
      }
      form.set('password', '');
      document.getElementById('login-password')?.focus();
    }
  };

  return (
    <AuthFrame title="Addis Digital Ekub" sub="Sign in to your account" foot={<Link to="/forgot-password">Forgot Password?</Link>}>
      <div style={{ marginBottom: 14 }}>{msg ? <AlertBox kind={msg.kind}>{msg.text}</AlertBox> : null}</div>
      <form noValidate onSubmit={(e) => e.preventDefault()}>
        <Field label="Email or username" hint="Members sign in with their email address." error={form.errors.username}>
          <Input {...form.bind('username')} placeholder="Your email address or username" autoComplete="username" autoFocus />
        </Field>
        <Field label="Password" error={form.errors.password}>
          <PasswordInput id="login-password" {...form.bind('password')} placeholder="Enter your password" autoComplete="current-password" />
        </Field>
        <BusyButton type="submit" className="btn primary block" style={{ marginTop: 22 }} onClick={submit}>Login</BusyButton>
      </form>
    </AuthFrame>
  );
}
