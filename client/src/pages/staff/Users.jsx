/** Manage Users (Admin): staff accounts, suspension, unlock, password set. Every account has exactly one role (BR-A-01). */
import { api } from '../../lib/api.js';
import { fmt, trimmed } from '../../lib/format.js';
import { useApi, useForm } from '../../lib/hooks.js';
import { ModalFrame, confirmDialog, openModal, toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Field, Input, PageHead, PasswordInput, Select } from '../../components/ui.jsx';

/** Email is not configured: show the set-password link so the Admin can pass it on. */
function showLink(title, email, link) {
  const copy = async (e) => {
    const box = e.currentTarget.previousSibling;
    try { await navigator.clipboard.writeText(link); toast('Link copied.', 'success'); } catch (_) { box.select(); }
  };
  openModal(({ close }) => (
    <ModalFrame title={title} close={close}>
      <div className="stack">
        <AlertBox kind="warning" title="Email is not set up yet.">{`Send this link to ${email} yourself (it works once, for 72 hours). Set SMTP_USER and SMTP_PASS in .env to email it automatically.`}</AlertBox>
        <div className="link-field"><Input value={link} readOnly /><button className="btn" type="button" onClick={copy}>Copy</button></div>
      </div>
    </ModalFrame>
  ));
}

function CreateUser({ close, onDone }) {
  const form = useForm({ username: '', email: '', role: 'RECORD_OFFICER' });
  const submit = async () => {
    try {
      const d = trimmed(form.values);
      const r = await api('/users', { method: 'POST', body: d });
      onDone();
      if (r.emailed) toast(`Account created. A link to set the password was emailed to ${d.email}.`, 'success', 8000);
      else showLink('Account created', d.email, r.setupLink);
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title="Create staff account" close={close} actions={[{ label: 'Cancel' }, { label: 'Create account', kind: 'primary', onClick: submit }]}>
      <form className="form-grid" noValidate onSubmit={(e) => e.preventDefault()}>
        <Field label="Username" error={form.errors.username}><Input {...form.bind('username')} /></Field>
        <Field label="Email" error={form.errors.email}><Input type="email" {...form.bind('email')} /></Field>
        <Field label="Role" error={form.errors.role}>
          <Select {...form.bind('role')} options={[{ value: 'RECORD_OFFICER', label: 'Record Officer' }, { value: 'AUDITOR', label: 'Auditor' }, { value: 'ADMIN', label: 'Admin (Equb Manager)' }]} />
        </Field>
        <div className="full"><AlertBox kind="info">You do not choose a password. The new staff member receives an email with a link to set their own password (valid for 72 hours). Member accounts are created through member registration.</AlertBox></div>
      </form>
    </ModalFrame>
  );
}

function SetPassword({ close, u, onDone }) {
  const form = useForm({ password: '' });
  const submit = async () => {
    try { await api(`/users/${u.user_id}/password`, { method: 'POST', body: form.values }); toast('Password updated.', 'success'); onDone(); return false; } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title={`Set password for ${u.username}`} close={close} actions={[{ label: 'Cancel' }, { label: 'Set password', kind: 'primary', onClick: submit }]}>
      <form noValidate onSubmit={(e) => e.preventDefault()}>
        <Field label="New password" hint={'Also unlocks the account. Prefer "Send link" so only the user knows the password.'} error={form.errors.password}>
          <PasswordInput {...form.bind('password')} autoComplete="new-password" />
        </Field>
      </form>
    </ModalFrame>
  );
}

export default function Users() {
  const user = useUser();
  const state = useApi('/users');
  const reload = state.reload;

  const sendLink = async (u) => {
    if (!(await confirmDialog('Send password link', `Email ${u.email} a link to set a new password? The current password keeps working until the link is used.`, { confirmLabel: 'Send link' }))) return;
    try {
      const r = await api(`/users/${u.user_id}/password-link`, { method: 'POST' });
      if (r.emailed) toast(`Password link sent to ${r.to}.`, 'success'); else showLink('Password link', r.to, r.setupLink);
    } catch (e) { toast(e.message, 'error'); }
  };

  const setStatus = async (u, status) => {
    const verb = status === 'SUSPENDED' ? 'Suspend' : u.status === 'LOCKED' ? 'Unlock' : 'Reactivate';
    if (!(await confirmDialog(`${verb} account`, `${verb} ${u.username}?`, { confirmLabel: verb, kind: status === 'SUSPENDED' ? 'danger' : 'primary' }))) return;
    try { await api(`/users/${u.user_id}/status`, { method: 'PATCH', body: { status } }); toast(`Account ${verb.toLowerCase()}ed.`, 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  const isLocked = (u) => u.status === 'LOCKED' || (u.locked_until && new Date(u.locked_until) > new Date());

  return (
    <>
      <PageHead title="Manage Users" subtitle="Staff accounts and member portal accounts."
        actions={<button className="btn primary" type="button" onClick={() => openModal(({ close }) => <CreateUser close={close} onDone={reload} />)}>Create staff account</button>} />
      <Async state={state} errorTitle="Could not load users.">
        {(users) => (
          <Card>
            <DataTable rows={users} columns={[
              { label: 'Username', key: 'username' },
              { label: 'Name', render: (u) => u.full_name || '-' },
              { label: 'Email', key: 'email' },
              { label: 'Role', render: (u) => <Badge status={u.role} text={fmt.label(u.role)} /> },
              { label: 'Status', render: (u) => (isLocked(u) ? <Badge status="LOCKED" /> : <Badge status={u.status} />) },
              { label: 'Last sign-in (EAT)', render: (u) => fmt.datetime(u.last_login_at) },
              { label: '', cls: 'actions', render: (u) => [
                <button key="l" className="btn sm" type="button" title="Email a link to set a new password" onClick={() => sendLink(u)}>Send link</button>,
                <button key="p" className="btn sm" type="button" onClick={() => openModal(({ close }) => <SetPassword close={close} u={u} onDone={reload} />)}>Set password</button>,
                isLocked(u) ? <button key="u" className="btn sm" type="button" onClick={() => setStatus(u, 'ACTIVE')}>Unlock</button> : null,
                u.user_id !== user.id ? (u.status === 'SUSPENDED'
                  ? <button key="r" className="btn sm" type="button" onClick={() => setStatus(u, 'ACTIVE')}>Reactivate</button>
                  : <button key="s" className="btn sm" type="button" onClick={() => setStatus(u, 'SUSPENDED')}>Suspend</button>) : null,
              ] },
            ]} />
          </Card>
        )}
      </Async>
    </>
  );
}
