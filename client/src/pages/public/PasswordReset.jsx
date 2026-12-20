/** Forgot password (request link) and reset password (set new) pages - FR-1.5. */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useForm } from '../../lib/hooks.js';
import { AlertBox, BusyButton, Field, Input, PasswordInput } from '../../components/ui.jsx';
import { AuthFrame } from './Login.jsx';

const back = <Link to="/login">Back to sign in</Link>;

export function ForgotPassword() {
  const form = useForm({ email: '' });
  const [msg, setMsg] = useState(null);
  const submit = async () => {
    form.clearErrors(); setMsg(null);
    try {
      const r = await api('/auth/password/forgot', { method: 'POST', body: { email: form.values.email.trim() } });
      setMsg({ kind: 'success', text: `${r.message} The link is valid for 30 minutes.` });
      form.reset();
    } catch (err) { err.handled = true; if (!form.fail(err)) setMsg({ kind: 'error', text: err.message }); }
  };
  return (
    <AuthFrame title="Reset your password" sub="Enter the email address registered to your account." foot={back}>
      <div style={{ marginBottom: 14 }}>{msg ? <AlertBox kind={msg.kind}>{msg.text}</AlertBox> : null}</div>
      <form noValidate onSubmit={(e) => e.preventDefault()}>
        <Field label="Registered email address" error={form.errors.email}>
          <Input type="email" {...form.bind('email')} placeholder="you@example.com" autoComplete="email" />
        </Field>
        <BusyButton type="submit" className="btn primary block" style={{ marginTop: 20 }} onClick={submit}>Send reset link</BusyButton>
      </form>
    </AuthFrame>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const isSetup = params.get('setup') === '1'; // first password for a new staff account
  const navigate = useNavigate();
  const form = useForm({ password: '', confirm: '' });
  const [msg, setMsg] = useState(token ? null : 'This reset link is incomplete. Request a new one.');
  const submit = async () => {
    form.clearErrors(); setMsg(null);
    if (form.values.password !== form.values.confirm) { form.setErrors({ confirm: 'The passwords do not match.' }); return; }
    try {
      await api('/auth/password/reset', { method: 'POST', body: { token, password: form.values.password } });
      navigate('/login?reason=reset', { replace: true });
    } catch (err) { err.handled = true; if (!form.fail(err)) setMsg(err.message); }
  };
  return (
    <AuthFrame
      title={isSetup ? 'Welcome - choose your password' : 'Choose a new password'}
      sub={isSetup ? 'Set the password for your new staff account. You will use it to sign in.' : 'Your new password replaces the old one immediately.'}
      foot={back}>
      <div style={{ marginBottom: 14 }}>{msg ? <AlertBox kind="error">{msg}</AlertBox> : null}</div>
      <form noValidate onSubmit={(e) => e.preventDefault()}>
        <Field label={isSetup ? 'Password' : 'New password'} hint="At least 8 characters with letters and numbers." error={form.errors.password}>
          <PasswordInput {...form.bind('password')} autoComplete="new-password" />
        </Field>
        <Field label={isSetup ? 'Confirm password' : 'Confirm new password'} error={form.errors.confirm}>
          <PasswordInput {...form.bind('confirm')} autoComplete="new-password" />
        </Field>
        <BusyButton type="submit" className="btn primary block" style={{ marginTop: 20 }} onClick={submit}>{isSetup ? 'Save password' : 'Set new password'}</BusyButton>
      </form>
    </AuthFrame>
  );
}
