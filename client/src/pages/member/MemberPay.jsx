/** UC-05 Initiate Chapa Payment: choose what to pay, then redirect to Chapa checkout (NFR-USE-04). */
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useApi } from '../../lib/hooks.js';
import { AlertBox, Async, Badge, BusyButton, Card, DataTable, PageHead } from '../../components/ui.jsx';

export default function MemberPay() {
  const [params] = useSearchParams();
  const preselect = Number(params.get('roundId'));
  const state = useApi('/contributions/summary');

  const pay = async (roundId) => {
    const r = await api('/contributions/initiate', { method: 'POST', body: { roundId } });
    // The Chapa checkout is a different site (or the sandbox page), so leave the app.
    location.href = r.checkoutUrl;
  };

  return (
    <>
      <PageHead title="Pay Contribution" subtitle="Pay securely with telebirr, CBE Birr, bank transfer or debit card through Chapa." />
      <Async state={state} errorTitle="Could not load amounts due.">
        {(summary) => {
          const items = summary.flatMap((s) => s.payable.map((p) => ({ ...p, group: s.group })));
          if (!items.length) {
            const next = summary.map((s) => s.nextDueDate).filter(Boolean).sort()[0];
            return (
              <Card><div className="card-body stack">
                <AlertBox kind="success" title="You are up to date.">You have no contribution due right now.</AlertBox>
                <div className="small muted">{summary.length ? `Next due date: ${fmt.date(next) || '-'}` : ''}</div>
              </div></Card>
            );
          }
          return (
            <>
              {items.some((i) => i.overdue) ? <AlertBox kind="warning" title="Overdue contributions include a late penalty.">The penalty is added for each cycle the payment is late, as set for your group (BR-C-03).</AlertBox> : null}
              <Card title="Amounts due">
                <DataTable rows={items} columns={[
                  { label: 'Group', render: (p) => p.group.name },
                  { label: 'Round', key: 'roundNumber' },
                  { label: 'Due date', render: (p) => fmt.date(p.dueDate) },
                  { label: 'Contribution', num: true, render: (p) => fmt.etb(p.outstanding) },
                  { label: 'Penalty', num: true, render: (p) => (p.penalty ? fmt.etb(p.penalty) : '-') },
                  { label: 'Total', num: true, render: (p) => <strong>{fmt.etb(p.outstanding + p.penalty)}</strong> },
                  { label: 'Status', render: (p) => (p.overdue ? <Badge status="OVERDUE" /> : p.inGrace ? <Badge status="LATE" text="Late (grace period)" /> : <Badge status="OPEN" text="Due" />) },
                  { label: '', cls: 'actions', render: (p) => <BusyButton className="btn sm primary" autoFocus={p.roundId === preselect} onClick={() => pay(p.roundId)}>Pay with Chapa</BusyButton> },
                ]} />
              </Card>
              <Card title="How it works">
                <div className="card-body">
                  <ol className="small">
                    <li>You are redirected to the Chapa checkout page to complete the payment.</li>
                    <li>When Chapa confirms the charge, your contribution is recorded and a receipt with the Chapa reference is issued automatically.</li>
                    <li>A checkout that is not completed within 24 hours expires and nothing is recorded.</li>
                  </ol>
                </div>
              </Card>
            </>
          );
        }}
      </Async>
    </>
  );
}
