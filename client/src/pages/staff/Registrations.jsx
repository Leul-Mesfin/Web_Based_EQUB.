/**
 * Self-Registration (Admin, Record Officer) - change request 2026-12.
 * Create one-time registration links / QR codes, and review the applications members submit:
 * check the photo and ID photo, then approve (creates the member) or reject.
 */
import { Link, useSearchParams } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useForm, useLoader, useProtectedImage } from '../../lib/hooks.js';
import { ModalFrame, openModal, toast } from '../../components/feedback.jsx';
import { PhotoTile } from '../../components/ProtectedImage.jsx';
import { useUser } from '../../components/Shell.jsx';
import { openTextDialog } from '../../components/TextDialog.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Dl, Field, Input, Loading, PageHead, Select } from '../../components/ui.jsx';

function InviteReady({ close, r, groupName }) {
  const copy = async (e) => {
    try { await navigator.clipboard.writeText(r.link); toast('Link copied.', 'success'); } catch (_) { e.currentTarget.previousSibling.select(); }
  };
  return (
    <ModalFrame title="Registration link ready" close={close} wide>
      <div className="stack">
        <AlertBox kind="info" title="This link works once.">Give it to one person only. Only the QR code and link shown now can be used; they are not shown again. If it is lost, revoke it and create a new one.</AlertBox>
        <div className="qr-box">
          <img src={r.qr} alt="QR code for the registration link" />
          <div className="link stack">
            <Dl items={[['Group', groupName || 'None - the office assigns a group later'], ['Valid until', fmt.datetime(r.expiresAt)]]} />
            <div className="link-field"><Input value={r.link} readOnly /><button className="btn" type="button" onClick={copy}>Copy</button></div>
            <div className="page-actions">
              {navigator.share ? <button className="btn" type="button" onClick={() => navigator.share({ title: 'Join Addis Digital Ekub', text: 'Register as an Ekub member with this link:', url: r.link }).catch(() => {})}>Share</button> : null}
              <button className="btn" type="button" onClick={() => window.print()}>Print QR code</button>
            </div>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}

function CreateInvite({ close, groups, onCreated }) {
  const form = useForm({ groupId: '', note: '', days: '7' });
  const submit = async () => {
    try {
      const v = form.values;
      const r = await api('/registrations/invites', { method: 'POST', body: { groupId: v.groupId || null, note: v.note.trim(), days: v.days.trim() } });
      const g = groups.find((x) => String(x.group_id) === String(v.groupId));
      openModal(({ close: c }) => <InviteReady close={c} r={r} groupName={g && g.name} />);
      onCreated();
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title="Create registration link" close={close} actions={[{ label: 'Cancel' }, { label: 'Create link', kind: 'primary', onClick: submit }]}>
      <form noValidate className="form-grid" onSubmit={(e) => e.preventDefault()}>
        <Field label="Group" full hint="The member joins this group when you approve the registration." error={form.errors.groupId}>
          <Select {...form.bind('groupId')} options={[{ value: '', label: 'No group - assign later' }, ...groups.map((g) => ({ value: g.group_id, label: `${g.name} (${fmt.etb(g.contribution_amount)} ${g.cycle_interval.toLowerCase()}, ${g.member_count}/${g.max_members})` }))]} />
        </Field>
        <Field label="For whom" optional hint="A note for staff. The applicant does not see it." error={form.errors.note}><Input {...form.bind('note')} placeholder="For example: Almaz, shop 12" /></Field>
        <Field label="Valid for (days)" error={form.errors.days}><Input type="number" min={1} max={30} {...form.bind('days')} /></Field>
      </form>
    </ModalFrame>
  );
}

function ReviewDialog({ close, a, base, onChanged }) {
  const file = (kind) => `/registrations/applications/${a.application_id}/files/${kind}`;
  // Loaded here so the three images are fetched once and can be zoomed.
  const photo = useProtectedImage(file('photo'));
  const idPhoto = useProtectedImage(file('idphoto'));
  const sig = useProtectedImage(file('signature'));
  const ready = [photo, idPhoto, sig].every((x) => x.src || x.failed);
  const acct = a.payout_account;

  const approve = async () => {
    try {
      const r = await api(`/registrations/applications/${a.application_id}/approve`, { method: 'POST' });
      toast(`${a.full_name} is now member ${r.memberCode}${r.groupJoined ? ` in ${r.groupJoined}` : ''}. An approval email was sent to ${r.username}.`, 'success', 9000);
      onChanged();
      return false;
    } catch (e) { toast(e.message, 'error', 9000); return true; }
  };
  const reject = () => openTextDialog({
    title: `Reject ${a.full_name}`, label: 'Reason (emailed to the applicant)', name: 'reason', submitLabel: 'Reject application', kind: 'danger',
    placeholder: 'For example: the ID photo is not readable. Please come to the office.',
    send: (body) => api(`/registrations/applications/${a.application_id}/reject`, { method: 'POST', body }),
    done: 'Application rejected and the applicant was emailed.', onDone: onChanged,
  });

  return (
    <ModalFrame title={`Registration: ${a.full_name}`} close={close} wide actions={a.status === 'PENDING' ? [
      { label: 'Close' },
      { label: 'Reject', kind: 'danger', onClick: reject },
      { label: 'Approve', kind: 'success', onClick: approve },
    ] : []}>
      {!ready ? <Loading /> : (
        <div className="stack">
          {a.status !== 'PENDING'
            ? <AlertBox kind={a.status === 'APPROVED' ? 'success' : 'warning'} title={`Application ${a.status.toLowerCase()}.`}>{`${a.reviewed_by_username ? `By ${a.reviewed_by_username}` : ''} ${fmt.datetime(a.reviewed_at)}${a.review_note ? ` - ${a.review_note}` : ''}`}</AlertBox>
            : <AlertBox kind="info" title="Check before approving:">the face in the photo matches the ID card, the name and ID number match the ID card, and the person is at least 18.</AlertBox>}
          <div className="photo-grid">
            <PhotoTile src={photo.src} caption="Photo" />
            <PhotoTile src={idPhoto.src} caption="ID card" />
            <PhotoTile src={sig.src} caption="Signature" />
          </div>
          <Dl items={[
            ['Full name', a.full_name], ['National ID', a.national_id], ['Date of birth', fmt.date(a.date_of_birth)], ['Phone', a.phone],
            ['Email (username)', a.email], ['Address', a.address], ['Group', a.group_name || 'None - assign after approval'],
            ['Payout account', acct ? `${acct.accountName} - ${acct.accountNumberMasked} (bank ${acct.bankCode}), verified with Chapa` : '-'],
            ['Agreement', `${a.template_version}, signed ${fmt.datetime(a.signed_at)} from ${a.ip_address || '-'}`],
            ['Submitted', fmt.datetime(a.submitted_at)], ['Link note', a.invite_note],
            a.member_id ? ['Member', <Link to={`${base}/members/${a.member_id}`} onClick={close}>{fmt.memberCode(a.member_id)}</Link>] : null,
          ]} />
        </div>
      )}
    </ModalFrame>
  );
}

const TABS = [['review', 'Waiting for review'], ['all', 'All applications'], ['links', 'Registration links']];

export default function Registrations() {
  const user = useUser();
  const base = roleBase(user.role);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'review';
  const state = useLoader(() => Promise.all([api('/registrations/applications'), api('/registrations/invites')]), []);
  const reload = state.reload;

  const createInvite = async () => {
    let groups;
    try { groups = await api('/groups', { query: { status: 'OPEN' } }); } catch (e) { toast(e.message, 'error'); return; }
    openModal(({ close }) => <CreateInvite close={close} groups={groups} onCreated={reload} />);
  };
  const review = (a) => openModal(({ close }) => <ReviewDialog close={close} a={a} base={base} onChanged={reload} />);
  const revoke = async (i) => {
    try { await api(`/registrations/invites/${i.invite_id}/revoke`, { method: 'POST' }); toast('Link revoked. It can no longer be used.', 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageHead title="Self-Registration" subtitle="New members register themselves with a one-time link or QR code. You check their photo and ID before they become members."
        actions={<button className="btn primary" type="button" onClick={createInvite}>Create registration link</button>} />
      <Async state={state} errorTitle="Could not load registrations.">
        {([apps, invites]) => {
          const pending = apps.filter((a) => a.status === 'PENDING');
          return (
            <>
              <div className="tabs" role="tablist">
                {TABS.map(([k, label]) => (
                  <button key={k} type="button" role="tab" className={tab === k ? 'active' : ''} aria-selected={String(tab === k)}
                    onClick={() => setParams({ tab: k }, { replace: true })}>
                    {k === 'review' ? `${label} (${pending.length})` : label}
                  </button>
                ))}
              </div>
              {tab === 'links' ? (
                <Card>
                  <DataTable rows={invites} empty="No registration links yet. Create one and give it to the new member." columns={[
                    { label: 'Created (EAT)', render: (i) => fmt.datetime(i.created_at) },
                    { label: 'Group', render: (i) => i.group_name || '-' },
                    { label: 'Note', render: (i) => i.note || '-' },
                    { label: 'Created by', key: 'created_by_username' },
                    { label: 'Valid until', render: (i) => fmt.datetime(i.expires_at) },
                    { label: 'Status', render: (i) => <Badge status={i.status === 'ACTIVE' ? 'OPEN' : i.status === 'USED' ? 'CLOSED' : 'CANCELLED'} text={fmt.label(i.status)} /> },
                    { label: 'Applicant', render: (i) => (i.applicant_name ? <span>{i.applicant_name} <Badge status={i.application_status} /></span> : '-') },
                    { label: '', cls: 'actions', render: (i) => (i.status === 'ACTIVE' ? <button className="btn sm" type="button" onClick={() => revoke(i)}>Revoke</button> : null) },
                  ]} />
                </Card>
              ) : (
                <Card>
                  <DataTable rows={tab === 'review' ? pending : apps} onRow={review} empty={tab === 'review' ? 'No registrations are waiting for review.' : 'No applications yet.'} columns={[
                    { label: 'Applicant', render: (a) => <div><strong>{a.full_name}</strong><div className="small muted">{a.email}</div></div> },
                    { label: 'Phone', key: 'phone' },
                    { label: 'Group', render: (a) => a.group_name || <span className="muted">Not set</span> },
                    { label: 'Submitted (EAT)', render: (a) => fmt.datetime(a.submitted_at) },
                    { label: 'Status', render: (a) => <Badge status={a.status} /> },
                    { label: '', cls: 'actions', render: (a) => <button className={`btn sm${a.status === 'PENDING' ? ' primary' : ''}`} type="button" onClick={(e) => { e.stopPropagation(); review(a); }}>{a.status === 'PENDING' ? 'Review' : 'View'}</button> },
                  ]} />
                </Card>
              )}
            </>
          );
        }}
      </Async>
    </>
  );
}
