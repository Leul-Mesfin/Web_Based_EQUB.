/**
 * Payouts. Admin: approval queue sorted by draw date (FR-7.1), approve via Chapa
 * Transfer API or for cash, reject, retry failures. Record Officer: disburse cash
 * payouts (UC-09). Auditor: read-only with transfer references. Member: own payouts.
 */
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { ModalFrame, openModal, toast } from '../../components/feedback.jsx';
import { SignatureImage } from '../../components/ProtectedImage.jsx';
import { useUser } from '../../components/Shell.jsx';
import { openTextDialog } from '../../components/TextDialog.jsx';
import { AlertBox, Async, Badge, Card, DataTable, DownloadLink, Dl, Mono, PageHead, Row } from '../../components/ui.jsx';

const amountOf = (p) => fmt.etb(p.status === 'PENDING_APPROVAL' ? p.pool_total : p.amount);

function Gate({ ok, label, detail }) {
  return (
    <Row label={label}>
      {ok === null ? <span className="muted">Not required</span> : <Badge status={ok ? 'SUCCESS' : 'FAILED'} text={ok ? 'Satisfied' : detail || 'Missing'} />}
    </Row>
  );
}

function PayoutDetail({ close, d, user, onChanged }) {
  const x = d.payout;
  const g = d.gates;
  const isAdmin = user.role === 'ADMIN';
  const blocked = !g.lotteryRecorded || g.memberBlacklisted || (g.earlyWinner && !g.guarantorSigned);

  const approve = async (method) => {
    try {
      const res = method === 'RETRY'
        ? await api(`/payouts/${x.payout_id}/retry`, { method: 'POST' })
        : await api(`/payouts/${x.payout_id}/approve`, { method: 'POST', body: { method } });
      if (res.status === 'DISBURSED') toast(`Transfer confirmed by Chapa. Reference ${res.chapa_transfer_ref}.`, 'success', 8000);
      else if (res.status === 'DISBURSEMENT_FAILED') toast(`Chapa transfer failed: ${res.failure_reason}`, 'error', 9000);
      else toast('Payout approved for cash disbursement. A Record Officer will disburse it.', 'success');
    } catch (e) { toast(e.message, 'error'); }
    onChanged();
  };
  const post = async (path, ok) => {
    try { await api(`/payouts/${x.payout_id}/${path}`, { method: 'POST' }); toast(ok, 'success'); onChanged(); } catch (e) { toast(e.message, 'error'); }
  };

  const actions = [];
  if (x.receipt_number) actions.push({ label: 'Download receipt', onClick: () => { download(`/contributions/receipts/${x.receipt_number}/pdf`, `${x.receipt_number}.pdf`).catch((e) => toast(e.message, 'error')); return true; } });
  if (isAdmin && x.status === 'PENDING_APPROVAL') {
    actions.push({ label: 'Reject', kind: 'danger', onClick: () => openTextDialog({
      title: 'Reject payout', label: 'Reason', name: 'reason', kind: 'danger',
      send: (body) => api(`/payouts/${x.payout_id}/reject`, { method: 'POST', body }), done: 'Payout rejected and paused.', onDone: onChanged,
    }) });
  }
  actions.push({ label: 'Close' });
  if (isAdmin && x.status === 'PENDING_APPROVAL' && !blocked) {
    actions.push({ label: 'Approve for cash', onClick: () => approve('CASH') });
    actions.push({ label: 'Approve and transfer via Chapa', kind: 'primary', onClick: () => approve('CHAPA') });
  }
  if (isAdmin && x.status === 'DISBURSEMENT_FAILED') {
    actions.push({ label: 'Switch to cash', onClick: () => post('switch-to-cash', 'Payout switched to cash disbursement.') });
    actions.push({ label: 'Retry Chapa transfer', kind: 'primary', onClick: () => approve('RETRY') });
  }
  // An approved Chapa transfer that never completed (e.g. the server restarted). The server only
  // accepts this after a few minutes and reuses the same Chapa reference, so it cannot pay twice.
  if (isAdmin && x.status === 'APPROVED' && x.disbursement_method === 'CHAPA') actions.push({ label: 'Resume Chapa transfer', kind: 'primary', onClick: () => approve('RETRY') });
  if (isAdmin && x.status === 'CANCELLED') actions.push({ label: 'Reopen', kind: 'primary', onClick: () => post('reopen', 'Payout returned to the queue.') });
  if (['RECORD_OFFICER', 'ADMIN'].includes(user.role) && x.status === 'APPROVED' && x.disbursement_method === 'CASH') {
    actions.push({ label: 'Mark cash disbursed', kind: 'primary', onClick: () => openTextDialog({
      title: 'Mark cash disbursed', label: 'Confirmation note', name: 'note',
      send: (body) => api(`/payouts/${x.payout_id}/disbursed`, { method: 'POST', body }), done: 'Payout disbursed. Receipt issued.', onDone: onChanged,
    }) });
  }

  return (
    <ModalFrame title={`Payout #${x.payout_id}`} close={close} wide actions={actions}>
      <div className="stack">
        {blocked && isAdmin && x.status === 'PENDING_APPROVAL' ? (
          <AlertBox kind="warning" title="Approval is blocked.">
            {g.earlyWinner && !g.guarantorSigned ? 'This is an early winner. The winner must nominate a guarantor who co-signs before approval (BR-G-03).' : 'One or more release conditions are not satisfied.'}
          </AlertBox>
        ) : null}
        {x.status === 'DISBURSEMENT_FAILED' ? <AlertBox kind="error" title="Chapa transfer failed.">{x.failure_reason}</AlertBox> : null}
        {x.status === 'CANCELLED' ? <AlertBox kind="warning" title="Payout paused.">{x.failure_reason}</AlertBox> : null}
        <div className="grid grid-2">
          <div>
            <h3 style={{ marginBottom: 8 }}>Winner</h3>
            <Dl items={[
              ['Name', x.full_name], ['Member ID', fmt.memberCode(x.member_id)], ['Phone', x.phone], ['State', <Badge status={x.member_state} />],
              ['Payout account', d.account ? `${d.account.bankCode} ${d.account.accountNumberMasked} (${d.account.accountName})` : '-'],
            ]} />
          </div>
          <div>
            <h3 style={{ marginBottom: 8 }}>Round</h3>
            <Dl items={[
              ['Group', x.group_name], ['Round', x.round_number], ['Drawn', fmt.datetime(x.drawn_at)], ['Pool total', fmt.etb(x.pool_total)],
              ['Payout amount', <strong>{amountOf(x)}</strong>], ['Status', <Badge status={x.status} />],
              ['Transfer ref', x.chapa_transfer_ref ? <Mono>{x.chapa_transfer_ref}</Mono> : '-'], ['Receipt', x.receipt_number || '-'],
            ]} />
          </div>
        </div>
        <div className="receipt">
          <h4>Release conditions (BR-P-01)</h4>
          <Gate ok={g.lotteryRecorded} label="Lottery result recorded" />
          <Gate ok={g.earlyWinner ? g.guarantorSigned : null} label="Guarantor co-signature (early winner)" detail="Not signed" />
          <Gate ok={g.accountVerified} label="Payout account verified (Chapa)" detail="Not verified" />
          <Gate ok={!g.memberBlacklisted} label="Winner not blacklisted" detail="Blacklisted" />
        </div>
        {d.guarantor ? (
          <div>
            <h3 style={{ marginBottom: 8 }}>Guarantor</h3>
            <Dl items={[['Name', d.guarantor.name], ['Phone', d.guarantor.phone], ['Co-signed', fmt.datetime(d.guarantor.signedAt)]]} />
            {user.role !== 'MEMBER' ? <SignatureImage signatureRef={d.guarantor.signatureRef} alt="Guarantor signature" /> : null}
          </div>
        ) : null}
      </div>
    </ModalFrame>
  );
}

const COLS = [
  { label: '#', key: 'payout_id' },
  { label: 'Winner', key: 'full_name' },
  { label: 'Group', key: 'group_name' },
  { label: 'Round', key: 'round_number' },
  { label: 'Drawn', render: (p) => fmt.datetime(p.drawn_at) },
  { label: 'Amount', num: true, render: amountOf },
  { label: 'Early', render: (p) => (p.is_early_winner ? <Badge status="EARLY" text="Early winner" /> : '-') },
  { label: 'Method', render: (p) => (p.disbursement_method ? <Badge status={p.disbursement_method} /> : '-') },
  { label: 'Status', render: (p) => <Badge status={p.status} /> },
];
const transferRef = { label: 'Transfer ref', render: (p) => (p.chapa_transfer_ref ? <Mono>{p.chapa_transfer_ref}</Mono> : '-') };

export default function Payouts() {
  const user = useUser();
  const isAdmin = user.role === 'ADMIN';
  const state = useLoader(() => {
    if (user.role === 'MEMBER') return api('/payouts');
    if (user.role === 'RECORD_OFFICER') return Promise.all([api('/payouts', { query: { status: 'APPROVED' } }), api('/payouts')]);
    return Promise.all([api('/payouts/queue'), api('/payouts')]);
  }, [user.role]);

  const openDetail = async (p) => {
    try {
      const d = await api(`/payouts/${p.payout_id}`);
      openModal(({ close }) => <PayoutDetail close={close} d={d} user={user} onChanged={() => { close(); state.reload(); }} />);
    } catch (e) { toast(e.message, 'error'); }
  };

  if (user.role === 'MEMBER') {
    return (
      <>
        <PageHead title="My Payouts" subtitle="Lottery winnings are transferred to your verified account after the Equb Manager approves them." />
        <Async state={state} errorTitle="Could not load payouts.">
          {(rows) => (
            <Card>
              <DataTable rows={rows} empty="You have not won a draw yet." columns={[
                { label: 'Group', key: 'group_name' }, { label: 'Round', key: 'round_number' }, { label: 'Drawn', render: (p) => fmt.datetime(p.drawn_at) },
                { label: 'Amount', num: true, render: amountOf },
                { label: 'Status', render: (p) => <Badge status={p.status} /> },
                transferRef,
                { label: 'Receipt', render: (p) => (p.receipt_number ? <DownloadLink onDownload={() => download(`/contributions/receipts/${p.receipt_number}/pdf`, `${p.receipt_number}.pdf`)}>{p.receipt_number}</DownloadLink> : '-') },
              ]} />
            </Card>
          )}
        </Async>
      </>
    );
  }

  if (user.role === 'RECORD_OFFICER') {
    return (
      <>
        <PageHead title="Cash Payouts" subtitle="Payouts approved by the Admin for cash disbursement (UC-09)." />
        <Async state={state} errorTitle="Could not load payouts.">
          {([cash, all]) => (
            <>
              <Card title="Awaiting cash disbursement"><DataTable columns={COLS} rows={cash.filter((p) => p.disbursement_method === 'CASH')} empty="No cash payouts are waiting." onRow={openDetail} /></Card>
              <Card title="All payouts"><DataTable columns={COLS} rows={all} onRow={openDetail} /></Card>
            </>
          )}
        </Async>
      </>
    );
  }

  return (
    <>
      <PageHead title={isAdmin ? 'Payout Queue' : 'Payouts'}
        subtitle={isAdmin ? 'Winners awaiting approval, sorted by draw date. Payouts are disbursed only after explicit approval (FR-7.2).' : 'All payouts with Chapa transfer references (read-only).'} />
      <Async state={state} errorTitle="Could not load payouts.">
        {([queue, all]) => {
          const failed = all.filter((p) => p.status === 'DISBURSEMENT_FAILED');
          return (
            <>
              {failed.length ? <AlertBox kind="error" title={`${failed.length} transfer(s) failed.`}>Open each failed payout to retry, correct the member&apos;s account, or switch to cash.</AlertBox> : null}
              <Card title="Awaiting approval"><DataTable columns={COLS} rows={queue} empty="No payouts are awaiting approval." onRow={openDetail} /></Card>
              <Card title="Payout history" actions={<button className="btn sm" type="button" onClick={() => download('/reports/payout-history', 'payout-history.csv', { format: 'csv' }).catch((e) => toast(e.message, 'error'))}>Export CSV</button>}>
                <DataTable columns={[...COLS, transferRef]} rows={all} onRow={openDetail} />
              </Card>
            </>
          );
        }}
      </Async>
    </>
  );
}
