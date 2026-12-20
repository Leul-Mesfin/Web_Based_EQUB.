/** FR-4.6: complete contribution history with receipts and Chapa references; downloadable. */
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { toast } from '../../components/feedback.jsx';
import { Async, Badge, Card, DataTable, DownloadLink, Kpi, Mono, PageHead } from '../../components/ui.jsx';

export default function MemberHistory() {
  const state = useLoader(() => Promise.all([api('/contributions', { query: { includeTransient: '1' } }), api('/contributions/summary')]), []);
  return (
    <>
      <PageHead title="My History" subtitle="Every contribution and receipt in chronological order."
        actions={<button className="btn" type="button" onClick={() => download('/contributions', 'my-contributions.csv', { format: 'csv' }).catch((e) => toast(e.message, 'error'))}>Download CSV</button>} />
      <Async state={state} errorTitle="Could not load your history.">
        {([rows, summary]) => {
          const paid = summary.reduce((s, g) => s + g.cumulativePaid, 0);
          const pending = summary.reduce((s, g) => s + g.pending, 0);
          const pen = summary.reduce((s, g) => s + g.penaltiesPaid, 0);
          return (
            <>
              <div className="grid grid-3">
                <Kpi label="Cumulative paid" value={fmt.etb(paid)} tone="green" />
                <Kpi label="Cumulative pending" value={fmt.etb(pending)} tone={pending ? 'amber' : ''} hint="Including any late penalties" />
                <Kpi label="Penalties paid" value={fmt.etb(pen)} />
              </div>
              <Card title="Contributions and receipts">
                <DataTable rows={rows} empty="No contributions yet." columns={[
                  { label: 'Date (EAT)', render: (r) => fmt.datetime(r.paid_at || r.created_at) },
                  { label: 'Group', key: 'group_name' },
                  { label: 'Round', key: 'round_number' },
                  { label: 'Due date', render: (r) => fmt.date(r.due_date) },
                  { label: 'Amount', num: true, render: (r) => fmt.etb(r.amount) },
                  { label: 'Penalty', num: true, render: (r) => (Number(r.penalty_amount) ? fmt.etb(r.penalty_amount) : '-') },
                  { label: 'Method', render: (r) => (r.payment_method ? <Badge status={r.payment_method} /> : '-') },
                  { label: 'Chapa reference', render: (r) => (r.chapa_tx_ref ? <Mono>{r.chapa_tx_ref}</Mono> : '-') },
                  { label: 'Status', render: (r) => <Badge status={r.status} /> },
                  { label: 'Receipt', render: (r) => (r.receipt_number ? <DownloadLink onDownload={() => download(`/contributions/receipts/${r.receipt_number}/pdf`, `${r.receipt_number}.pdf`)}>{r.receipt_number}</DownloadLink> : '-') },
                ]} />
              </Card>
            </>
          );
        }}
      </Async>
    </>
  );
}
