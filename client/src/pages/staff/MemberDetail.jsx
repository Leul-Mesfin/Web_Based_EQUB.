/** Member detail: profile, payout account, photos, contracts and signatures, groups, contributions, payouts. */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, download, roleBase } from '../../lib/api.js';
import { fmt, trimmed } from '../../lib/format.js';
import { useForm, useLoader } from '../../lib/hooks.js';
import { ModalFrame, openModal, toast } from '../../components/feedback.jsx';
import PhotoPicker from '../../components/PhotoPicker.jsx';
import { PhotoTile, SignatureImage } from '../../components/ProtectedImage.jsx';
import { useUser } from '../../components/Shell.jsx';
import { openTextDialog } from '../../components/TextDialog.jsx';
import { AlertBox, Async, Badge, Card, DataTable, DownloadLink, Dl, Field, Input, Mono, PageHead, Select } from '../../components/ui.jsx';

/** Generic form dialog: fields = [{ name, label, full, input: (bind) => element }]. */
function FormDialog({ close, title, submitLabel, initial, fields, send, done = 'Saved.', onDone, grid = true }) {
  const form = useForm(initial);
  const submit = async () => {
    try { await send(trimmed(form.values)); toast(done, 'success'); onDone(); return false; } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title={title} close={close} actions={[{ label: 'Cancel' }, { label: submitLabel, kind: 'primary', onClick: submit }]}>
      <form noValidate className={grid ? 'form-grid' : ''} onSubmit={(e) => e.preventDefault()}>
        {fields.map((f) => <Field key={f.name} label={f.label} hint={f.hint} full={f.full} error={form.errors[f.name]}>{f.input(form.bind(f.name))}</Field>)}
      </form>
    </ModalFrame>
  );
}

function PhotosDialog({ close, id, onDone }) {
  const [photo, setPhoto] = useState('');
  const [idPhoto, setIdPhoto] = useState('');
  const form = useForm({});
  const submit = async () => {
    try {
      await api(`/members/${id}/photos`, { method: 'POST', body: { photoDataUrl: photo || undefined, idPhotoDataUrl: idPhoto || undefined } });
      toast('Photos saved.', 'success'); onDone(); return false;
    } catch (e) { e.handled = true; if (!form.fail(e, ['photo', 'idPhoto', 'photoDataUrl', 'idPhotoDataUrl'])) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title="Member photos" close={close} actions={[{ label: 'Cancel' }, { label: 'Save photos', kind: 'primary', onClick: submit }]}>
      <div className="form-grid">
        <Field label="Member photo" error={form.errors.photo || form.errors.photoDataUrl}><PhotoPicker value={photo} onChange={setPhoto} buttonText="Choose photo" placeholder="Photo" capture="user" /></Field>
        <Field label="ID card" error={form.errors.idPhoto || form.errors.idPhotoDataUrl}><PhotoPicker value={idPhoto} onChange={setIdPhoto} buttonText="Choose ID photo" placeholder="ID card" capture="environment" /></Field>
      </div>
    </ModalFrame>
  );
}

function ContractCard({ c }) {
  return (
    <div className="card"><div className="card-body"><div className="grid grid-2">
      <div>
        <Dl items={[
          ['Contract', `#${c.contract_id} (${c.template_version})`], ['Status', <Badge status={c.status} />], ['Signed', fmt.datetime(c.signed_at)],
          ['Text hash (SHA-256)', <Mono>{c.contract_text_hash}</Mono>], ['Signer IP', c.ip_address], ['Device', <span className="small">{c.user_agent || '-'}</span>],
        ]} />
        <SignatureImage signatureRef={c.signature_image_ref} />
      </div>
      <div>
        {c.guarantor_member_id ? (
          <div>
            <Dl items={[
              ['Guarantor', `${c.guarantor_name} (${c.guarantor_national_id})`], ['Guarantor phone', c.guarantor_phone], ['Co-signed', fmt.datetime(c.guarantor_signed_at)],
              ['Joint liability', c.joint_liability_active ? <Badge status="FAILED" text="Activated" /> : <Badge status="PENDING" text="Not activated" />],
              ['Agreement hash', <Mono>{c.guarantor_text_hash || '-'}</Mono>],
            ]} />
            <SignatureImage signatureRef={c.guarantor_sig_ref} />
          </div>
        ) : <p className="muted">No guarantor recorded.</p>}
      </div>
    </div></div></div>
  );
}

export default function MemberDetail() {
  const user = useUser();
  const base = roleBase(user.role);
  const id = Number(useParams().id);
  const canEdit = ['ADMIN', 'RECORD_OFFICER'].includes(user.role);
  const state = useLoader(() => Promise.all([
    api(`/members/${id}`),
    api('/contributions', { query: { memberId: id, includeTransient: '1' } }),
    api('/payouts', { query: { memberId: id } }),
  ]), [id]);
  const reload = state.reload;

  const assignGroup = async () => {
    let open;
    try { open = await api('/groups', { query: { status: 'OPEN' } }); } catch (e) { toast(e.message, 'error'); return; }
    openModal(({ close }) => <FormDialog close={close} title="Assign to group" submitLabel="Assign" grid={false} initial={{ groupId: '' }} onDone={reload}
      done="Member assigned to group."
      send={(d) => api(`/members/${id}/groups`, { method: 'POST', body: { groupId: Number(d.groupId) } })}
      fields={[{ name: 'groupId', label: 'Group', hint: 'Blacklist, contract and payout account rules are enforced (BR-M-02, BR-M-03).',
        input: (b) => <Select {...b} options={[{ value: '', label: 'Select an open group' }, ...open.map((g) => ({ value: g.group_id, label: `${g.name} (${g.member_count}/${g.max_members})` }))]} /> }]} />);
  };

  const editAccount = async () => {
    let banks;
    try { banks = await api('/chapa/banks'); } catch (e) { toast(e.message, 'error'); return; }
    openModal(({ close }) => <FormDialog close={close} title="Update payout account" submitLabel="Verify and save" onDone={reload}
      done="Account verified and saved." initial={{ bankCode: banks[0] ? String(banks[0].id) : '', accountNumber: '', accountName: '' }}
      send={(d) => api(`/members/${id}/payout-account`, { method: 'PUT', body: d })}
      fields={[
        { name: 'bankCode', label: 'Bank or wallet', full: true, input: (b) => <Select {...b} options={banks.map((x) => ({ value: x.id, label: x.name }))} /> },
        { name: 'accountNumber', label: 'Account number', input: (b) => <Input {...b} inputMode="numeric" /> },
        { name: 'accountName', label: 'Account holder name', input: (b) => <Input {...b} /> },
      ]} />);
  };

  const editContact = (m) => openModal(({ close }) => <FormDialog close={close} title="Update contact details" submitLabel="Save" onDone={reload}
    initial={{ phone: m.phone || '', address: m.address || '' }}
    send={(d) => api(`/members/${id}/contact`, { method: 'PUT', body: d })}
    fields={[{ name: 'phone', label: 'Phone', input: (b) => <Input {...b} /> }, { name: 'address', label: 'Address', input: (b) => <Input {...b} /> }]} />);

  const blacklist = () => openTextDialog({
    title: 'Add to blacklist', label: 'Audit comment', submitLabel: 'Blacklist member', hint: 'Required. Recorded in the immutable audit log.',
    send: (body) => api(`/blacklist/members/${id}`, { method: 'POST', body }), done: 'Member blacklisted.', onDone: reload,
  });

  const exitGroup = (g) => openTextDialog({
    title: `Exit ${g.name}`, label: 'Reason', name: 'reason', submitLabel: 'Confirm exit', kind: 'danger',
    warning: g.has_won
      ? <AlertBox kind="error" title="This member has already received the pool.">Exiting triggers immediate blacklisting and activates the guarantor&apos;s joint liability (BR-P-03).</AlertBox>
      : <AlertBox kind="warning" title="The member has not yet won.">Exiting forfeits all contributions paid to this group (BR-M-04).</AlertBox>,
    send: (body) => api(`/members/${id}/groups/${g.group_id}/exit`, { method: 'POST', body: { ...body, confirm: true } }), done: 'Member exited the group.', onDone: reload,
  });

  const receipt = (n) => (n ? <DownloadLink onDownload={() => download(`/contributions/receipts/${n}/pdf`, `${n}.pdf`)}>{n}</DownloadLink> : '-');

  return (
    <Async state={state} errorTitle="Could not load this member.">
      {([m, contributions, payouts]) => {
        const isMember = m.person_type === 'MEMBER';
        const actions = [];
        if (canEdit && isMember) {
          actions.push(<button key="c" className="btn" type="button" onClick={() => editContact(m)}>Edit contact</button>);
          actions.push(<button key="a" className="btn" type="button" onClick={editAccount}>Payout account</button>);
          actions.push(<button key="g" className="btn primary" type="button" onClick={assignGroup}>Assign to group</button>);
        }
        if (user.role === 'ADMIN' && !m.blacklisted && isMember) actions.push(<button key="b" className="btn danger" type="button" onClick={blacklist}>Blacklist</button>);
        actions.push(<button key="r" className="btn" type="button" onClick={() => download('/reports/member-status', `member-${m.member_code}.pdf`, { memberId: id, format: 'pdf' }).catch((e) => toast(e.message, 'error'))}>Status report (PDF)</button>);
        const needsGuarantor = payouts.some((p) => p.is_early_winner && ['PENDING_APPROVAL', 'CANCELLED', 'DISBURSEMENT_FAILED'].includes(p.status)) && !m.contracts.some((c) => c.guarantor_signed_at);

        return (
          <>
            <PageHead title={m.full_name} subtitle={`${m.member_code} - ${m.person_type === 'GUARANTOR' ? 'Guarantor record' : 'Member'}`} actions={actions} />
            {m.blacklisted ? <AlertBox kind="error" title="This member is on the platform blacklist.">Registration in new groups is blocked until an Admin clears the entry (BR-B-03).</AlertBox> : null}
            {needsGuarantor && canEdit ? (
              <AlertBox kind="warning" title="Early winner without a guarantor.">
                <span>The payout is blocked until a guarantor co-signs. <Link to={`${base}/guarantor?memberId=${id}`}>Capture guarantor co-signature</Link></span>
              </AlertBox>
            ) : null}
            <div className="grid grid-2">
              <Card title="Profile"><div className="card-body"><Dl items={[
                ['State', <Badge status={m.state} />], ['National ID', m.national_id], ['Date of birth', fmt.date(m.date_of_birth)], ['Phone', m.phone], ['Email', m.email || '-'],
                ['Address', m.address || '-'], ['Portal username (sign-in)', m.username || '-'], ['Joined', fmt.datetime(m.joined_at)],
              ]} /></div></Card>
              <Card title="Payout account (Chapa)"><div className="card-body">
                {m.payout_account ? <Dl items={[
                  ['Provider', m.payout_account.bankCode], ['Account holder', m.payout_account.accountName], ['Account number', m.payout_account.accountNumberMasked],
                  ['Verification', m.chapa_account_verified ? <Badge status="VERIFIED" /> : <Badge status="PENDING" text="Not verified" />],
                ]} /> : <p className="muted">No payout account recorded.</p>}
              </div></Card>
            </div>
            {isMember ? (
              <Card title="Photos" actions={canEdit ? <button className="btn sm" type="button" onClick={() => openModal(({ close }) => <PhotosDialog close={close} id={id} onDone={reload} />)}>Add / replace photos</button> : null}>
                <div className="card-body"><div className="photo-grid">
                  <PhotoTile key={`p-${m.photo_ref}`} path={m.photo_ref ? `/members/${id}/photo/photo` : null} caption="Photo" zoomTitle={`${m.full_name} - Photo`} emptyText="No photo on file" />
                  <PhotoTile key={`i-${m.id_photo_ref}`} path={m.id_photo_ref ? `/members/${id}/photo/id` : null} caption="ID card" zoomTitle={`${m.full_name} - ID card`} emptyText="No id card on file" />
                </div></div>
              </Card>
            ) : null}
            <Card title="Group memberships">
              <DataTable rows={m.groups} empty="Not assigned to any group." columns={[
                { label: 'Group', render: (g) => <Link to={`${base}/groups/${g.group_id}`}>{g.name}</Link> },
                { label: 'Contribution', num: true, render: (g) => fmt.etb(g.contribution_amount) },
                { label: 'Joined', render: (g) => fmt.date(g.joined_at) },
                { label: 'Won', render: (g) => (g.has_won ? <Badge status="WON" text="Won" /> : '-') },
                { label: 'Membership', render: (g) => <Badge status={g.membership_status} /> },
                { label: 'Group status', render: (g) => <Badge status={g.status} /> },
                { label: '', cls: 'actions', render: (g) => (canEdit && g.membership_status === 'ACTIVE' && g.status !== 'CLOSED' ? <button className="btn sm" type="button" onClick={() => exitGroup(g)}>Exit group</button> : '') },
              ]} />
            </Card>
            <Card title="Contracts and signatures">
              <div className="card-body stack">{m.contracts.length ? m.contracts.map((c) => <ContractCard key={c.contract_id} c={c} />) : <p className="muted">No contract on record.</p>}</div>
            </Card>
            <Card title="Contributions">
              <DataTable rows={contributions} empty="No contributions yet." columns={[
                { label: 'Receipt', render: (c) => receipt(c.receipt_number) },
                { label: 'Group', key: 'group_name' }, { label: 'Round', key: 'round_number' },
                { label: 'Amount', num: true, render: (c) => fmt.etb(c.amount) },
                { label: 'Penalty', num: true, render: (c) => (Number(c.penalty_amount) ? fmt.etb(c.penalty_amount) : '-') },
                { label: 'Method', render: (c) => (c.payment_method ? <Badge status={c.payment_method} /> : '-') },
                { label: 'Chapa tx_ref', render: (c) => (c.chapa_tx_ref ? <Mono>{c.chapa_tx_ref}</Mono> : '-') },
                { label: 'Due', render: (c) => fmt.date(c.due_date) },
                { label: 'Paid', render: (c) => fmt.datetime(c.paid_at) },
                { label: 'Status', render: (c) => <Badge status={c.status} /> },
              ]} />
            </Card>
            <Card title="Payouts">
              <DataTable rows={payouts} empty="No payouts." columns={[
                { label: 'Group', key: 'group_name' }, { label: 'Round', key: 'round_number' },
                { label: 'Amount', num: true, render: (p) => fmt.etb(p.amount) },
                { label: 'Early winner', render: (p) => (p.is_early_winner ? <Badge status="EARLY" text="Early" /> : '-') },
                { label: 'Status', render: (p) => <Badge status={p.status} /> },
                { label: 'Transfer ref', render: (p) => (p.chapa_transfer_ref ? <Mono>{p.chapa_transfer_ref}</Mono> : '-') },
                { label: 'Disbursed', render: (p) => fmt.datetime(p.disbursed_at) },
              ]} />
            </Card>
          </>
        );
      }}
    </Async>
  );
}
