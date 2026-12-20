/** Change password (every role). Passwords are stored only as bcrypt hashes. */
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useForm } from '../../lib/hooks.js';
import { AlertBox, BusyButton, Card, Field, PageHead, PasswordInput } from '../../components/ui.jsx';

export default function ChangePassword() {
  const form = useForm({ currentPassword: '', newPassword: '', confirm: '' });
  const [msg, setMsg] = useState(null);
  const submit = async () => {
    form.clearErrors(); setMsg(null);
    const d = form.values;
    if (d.newPassword !== d.confirm) { form.setErrors({ confirm: 'The passwords do not match.' }); return; }
    try {
      const r = await api('/auth/password/change', { method: 'POST', body: { currentPassword: d.currentPassword, newPassword: d.newPassword } });
      form.reset();
      setMsg({ kind: 'success', text: r.message });
    } catch (err) { if (!form.fail(err)) setMsg({ kind: 'error', text: err.message }); }
  };
  return (
    <>
      <PageHead title="Change Password" subtitle="Passwords are stored only as bcrypt hashes." />
      <Card style={{ maxWidth: 520 }}>
        <div className="card-body">
          <form noValidate className="stack" onSubmit={(e) => e.preventDefault()}>
            <Field label="Current password" error={form.errors.currentPassword}><PasswordInput {...form.bind('currentPassword')} autoComplete="current-password" /></Field>
            <Field label="New password" hint="At least 8 characters with letters and numbers." error={form.errors.newPassword}><PasswordInput {...form.bind('newPassword')} autoComplete="new-password" /></Field>
            <Field label="Confirm new password" error={form.errors.confirm}><PasswordInput {...form.bind('confirm')} autoComplete="new-password" /></Field>
            {msg ? <AlertBox kind={msg.kind}>{msg.text}</AlertBox> : null}
            <div><BusyButton type="submit" className="btn primary" onClick={submit}>Change password</BusyButton></div>
          </form>
        </div>
      </Card>
    </>
  );
}
