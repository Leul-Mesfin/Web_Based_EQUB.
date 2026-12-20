/** Contribution ledger: Admin (with void) and Auditor (read-only, FR-4.7). */
import { useState } from 'react';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useApi, useDebounced, useForm, useLoader } from '../../lib/hooks.js';
import { ModalFrame, openModal, toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { AlertBox, Async, Badge, Card, DataTable, DownloadLink, Field, Input, Mono, PageHead, Select, Textarea } from '../../components/ui.jsx';

function VoidDialog({ close, c, onDone }) {
  const form = useForm({ reason: '', replacementAmount: '' });
  const submit = async () => {
    try {
      const r = await api(`/contributions/${c.contribution_id}/void`, { method: 'POST', body: { reason: form.values.reason.trim(), replacementAmount: form.values.replacementAmount.trim() } });
      toast(r.replacement ? `Voided. Replacement receipt ${r.replacement.receiptNumber} issued.` : 'Contribution voided.', 'success');
      onDone();
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title={`Void contribution ${c.receipt_number || `#${c.contribution_id}`}`} close={close} actions={[{ label: 'Cancel' }, { label: 'Void contribution', kind: 'danger', onClick: submit }]}>
      <form noValidate className="stack" onSubmit={(e) => e.preventDefault()}>
        <AlertBox kind="warning" title="Receipts are never deleted.">Voiding marks this contribution and its receipt VOIDED with your reason. Optionally issue a replacement with the corrected amount (BR-C-04).</AlertBox>
        <Field label="Audit reason" error={form.errors.reason}><Textarea {...form.bind('reason')} /></Field>
        <Field label="Replacement amount (ETB)" optional error={form.errors.replacementAmount}><Input {...form.bind('replacementAmount')} inputMode="decimal" placeholder="Leave empty for no replacement" /></Field>
      </form>
    </ModalFrame>
  );
}

export default function Contributions() {
  const user = useUser();
  const groups = useApi('/groups');
  const [f, setF] = useState({ groupId: '', status: '', method: '', txRef: '', from: '', to: '' });
  const txRef = useDebounced(f.txRef.trim(), 300);
  const query = { ...f, txRef, includeTransient: '1' };
  const rows = useLoader(() => api('/contributions', { query }), [JSON.stringify(query)]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  return (
    <>
      <PageHead title="Contributions" subtitle={user.role === 'AUDITOR' ? 'Read-only contribution histories for all members, including Chapa transaction references.' : 'All recorded contributions. Voiding requires an audit reason.'}
        actions={<button className="btn" type="button" onClick={() => download('/contributions', 'contributions.csv', { ...query, format: 'csv' }).catch((e) => toast(e.message, 'error'))}>Export CSV</button>} />
      <Card>
        <div className="card-body">
          <div className="filters">
            <Field label="Group"><Select value={f.groupId} onChange={set('groupId')} options={[{ value: '', label: 'All groups' }, ...(groups.data || []).map((g) => ({ value: String(g.group_id), label: g.name }))]} /></Field>
            <Field label="Status"><Select value={f.status} onChange={set('status')} options={[{ value: '', label: 'All statuses' }, ...['ON_TIME', 'LATE', 'OVERDUE', 'VOIDED', 'PENDING_PAYMENT', 'ABANDONED'].map((s) => ({ value: s, label: fmt.label(s) }))]} /></Field>
            <Field label="Method"><Select value={f.method} onChange={set('method')} options={[{ value: '', label: 'All methods' }, { value: 'CHAPA', label: 'Chapa' }, { value: 'MANUAL', label: 'Cash' }]} /></Field>
            <Field label="Chapa reference"><Input value={f.txRef} onChange={set('txRef')} placeholder="Chapa tx_ref" /></Field>
            <Field label="From"><Input type="date" value={f.from} onChange={set('from')} /></Field>
            <Field label="To"><Input type="date" value={f.to} onChange={set('to')} /></Field>
          </div>
        </div>
        <Async state={rows}>
          {(list) => {
            const total = list.filter((r) => ['ON_TIME', 'LATE'].includes(r.status)).reduce((s, r) => s + Number(r.amount), 0);
            return (
              <>
                <div className="card-body small muted">{`${list.length} record(s). Recorded total ${fmt.etb(total)}.`}</div>
                <DataTable rows={list} empty="No contributions match the filters." columns={[
                  { label: 'Receipt', render: (c) => (c.receipt_number ? <DownloadLink onDownload={() => download(`/contributions/receipts/${c.receipt_number}/pdf`, `${c.receipt_number}.pdf`)}>{c.receipt_number}</DownloadLink> : '-') },
                  { label: 'Member', render: (c) => `${c.full_name} (${fmt.memberCode(c.member_id)})` },
                  { label: 'Group', key: 'group_name' }, { label: 'Round', key: 'round_number' },
                  { label: 'Amount', num: true, render: (c) => fmt.etb(c.amount) },
                  { label: 'Penalty', num: true, render: (c) => (Number(c.penalty_amount) ? fmt.etb(c.penalty_amount) : '-') },
                  { label: 'Method', render: (c) => (c.payment_method ? <Badge status={c.payment_method} /> : '-') },
                  { label: 'Chapa tx_ref', render: (c) => (c.chapa_tx_ref ? <Mono>{c.chapa_tx_ref}</Mono> : '-') },
                  { label: 'Paid (EAT)', render: (c) => fmt.datetime(c.paid_at) },
                  { label: 'Recorded by', render: (c) => c.recorded_by_username || (c.payment_method === 'CHAPA' ? 'Chapa webhook' : '-') },
                  { label: 'Status', render: (c) => (c.status === 'VOIDED' ? <span title={c.void_reason || ''}><Badge status="VOIDED" /></span> : <Badge status={c.status} />) },
                  user.role === 'ADMIN' ? { label: '', cls: 'actions', render: (c) => (['ON_TIME', 'LATE', 'OVERDUE'].includes(c.status)
                    ? <button className="btn sm" type="button" onClick={() => openModal(({ close }) => <VoidDialog close={close} c={c} onDone={rows.reload} />)}>Void</button> : '') } : null,
                ]} />
              </>
            );
          }}
        </Async>
      </Card>
    </>
  );
}
