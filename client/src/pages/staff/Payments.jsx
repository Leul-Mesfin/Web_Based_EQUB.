/**
 * Chapa payments: Record Officer reconciliation screen (Table 1.1 mitigation for
 * webhook delivery failure) and Auditor Chapa transaction report.
 */
import { useState } from 'react';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useApi, useLoader } from '../../lib/hooks.js';
import { toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { AlertBox, Async, Badge, BusyButton, Card, DataTable, Field, Input, Mono, PageHead } from '../../components/ui.jsx';

function ChapaTransactions() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const state = useLoader(() => api('/reports/chapa/transactions', { query: { from, to } }), [from, to]);
  const exp = (format) => download('/reports/chapa/transactions', `chapa-transactions.${format}`, { from, to, format }).catch((e) => toast(e.message, 'error'));
  return (
    <>
      <PageHead title="Chapa Transactions" subtitle="All deposit references (tx_ref) and payout transfer references (transfer_ref), stored permanently (NFR-AUDIT-03)."
        actions={<><button className="btn" type="button" onClick={() => exp('csv')}>Export CSV</button><button className="btn primary" type="button" onClick={() => exp('pdf')}>Export PDF</button></>} />
      <Card>
        <div className="card-body">
          <div className="filters">
            <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          </div>
        </div>
        <Async state={state}>
          {(r) => (
            <DataTable rows={r.rows} empty="No Chapa transactions." columns={r.columns.map((c) => ({
              label: c.label, num: c.align === 'right',
              render: (x) => (c.key === 'reference' ? <Mono>{x.reference || '-'}</Mono> : c.key === 'status' ? <Badge status={x.status} /> : x[c.key]),
            }))} />
          )}
        </Async>
      </Card>
    </>
  );
}

function Reconciliation() {
  const state = useApi('/contributions/payments/pending');
  const reconcile = async (txRef) => {
    const r = await api(`/contributions/payments/${encodeURIComponent(txRef)}/reconcile`, { method: 'POST' });
    toast(r.status === 'CONFIRMED' ? 'Payment confirmed with Chapa. Receipt issued.' : `Chapa reports this payment as not completed (${fmt.label(r.status)}).`, r.status === 'CONFIRMED' ? 'success' : 'info');
    state.reload();
  };
  return (
    <>
      <PageHead title="Chapa Payments" subtitle="Member checkouts initiated through Chapa. If a webhook was not received, check the payment with Chapa to reconcile it." />
      <AlertBox kind="info">A contribution is recorded only when Chapa confirms the charge (BR-C-05). Checkouts not completed within 24 hours are marked ABANDONED automatically.</AlertBox>
      <Async state={state} errorTitle="Could not load payments.">
        {(rows) => (
          <>
            <Card title="Awaiting confirmation">
              <DataTable rows={rows.filter((r) => r.status === 'PENDING')} empty="No checkouts are waiting for confirmation." columns={[
                { label: 'tx_ref', render: (r) => <Mono>{r.chapa_tx_ref}</Mono> },
                { label: 'Member', render: (r) => `${r.full_name} (${fmt.memberCode(r.member_id)})` },
                { label: 'Group / round', render: (r) => `${r.group_name} / ${r.round_number}` },
                { label: 'Amount', num: true, render: (r) => fmt.etb(r.amount) },
                { label: 'Initiated (EAT)', render: (r) => fmt.datetime(r.initiated_at) },
                { label: 'Expires', render: (r) => fmt.datetime(r.expires_at) },
                { label: '', cls: 'actions', render: (r) => <BusyButton className="btn sm primary" onClick={() => reconcile(r.chapa_tx_ref)}>Check with Chapa</BusyButton> },
              ]} />
            </Card>
            <Card title="Recent checkouts">
              <DataTable rows={rows} columns={[
                { label: 'tx_ref', render: (r) => <Mono>{r.chapa_tx_ref}</Mono> },
                { label: 'Member', key: 'full_name' }, { label: 'Group / round', render: (r) => `${r.group_name} / ${r.round_number}` },
                { label: 'Amount', num: true, render: (r) => fmt.etb(r.amount) },
                { label: 'Initiated', render: (r) => fmt.datetime(r.initiated_at) }, { label: 'Confirmed', render: (r) => fmt.datetime(r.confirmed_at) },
                { label: 'Status', render: (r) => <Badge status={r.status} /> },
              ]} />
            </Card>
          </>
        )}
      </Async>
    </>
  );
}

export default function Payments() {
  const user = useUser();
  return user.role === 'AUDITOR' ? <ChapaTransactions /> : <Reconciliation />;
}
