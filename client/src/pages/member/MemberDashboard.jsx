/** Member Portal dashboard (Figure 2.19): balance, group, cycle progress, recent contributions. */
import { Link, useSearchParams } from 'react-router-dom';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { AlertBox, Async, Badge, Card, DataTable, DownloadLink } from '../../components/ui.jsx';

function ReceiptLink({ n }) {
  if (!n) return '-';
  return <DownloadLink onDownload={() => download(`/contributions/receipts/${n}/pdf`, `${n}.pdf`)}>{`${n} `}<span className="small">(PDF)</span></DownloadLink>;
}

export default function MemberDashboard() {
  const [params, setParams] = useSearchParams();
  const state = useLoader(() => Promise.all([api('/members/me'), api('/contributions/summary'), api('/contributions'), api('/payouts')]), []);

  return (
    <Async state={state} errorTitle="Could not load your dashboard.">
      {([me, summary, recent, payouts]) => {
        const sel = params.get('group');
        const groups = summary.filter((s) => s.group.status !== 'CLOSED' || summary.length === 1);
        const current = groups.find((s) => String(s.group.group_id) === sel) || groups[0] || summary[0];
        const status = current ? current.lotteryStatus : 'NONE';
        const pendingGuarantor = payouts.find((p) => p.is_early_winner && ['PENDING_APPROVAL', 'CANCELLED', 'DISBURSEMENT_FAILED'].includes(p.status));
        const hasGuarantor = (me.contracts || []).some((c) => c.status === 'SIGNED' && c.guarantor_signed_at);
        const rows = recent.filter((r) => !current || r.group_id === current.group.group_id).slice(0, 5);
        const g = current && current.group;
        const pct = current && current.totalRounds ? Math.round((current.roundsDrawn / current.totalRounds) * 100) : 0;

        return (
          <>
            <div className="page-head">
              <div>
                <p className="muted">Welcome back,</p>
                <h1>{me.full_name} {current ? <Badge status={status === 'INELIGIBLE_OVERDUE' ? 'OVERDUE' : status === 'WON' ? 'AWARDED' : status} text={status === 'ELIGIBLE' ? 'Eligible' : null} /> : null}</h1>
                <p className="small muted">{`Member ID ${me.member_code}`}</p>
              </div>
              <div className="page-actions">
                {summary.length > 1 ? (
                  <select className="input" aria-label="Select group" value={current ? String(current.group.group_id) : ''} onChange={(e) => setParams({ group: e.target.value })}>
                    {summary.map((s) => <option key={s.group.group_id} value={String(s.group.group_id)}>{s.group.name}</option>)}
                  </select>
                ) : null}
                <Link className="btn primary" to="/member/pay">Pay contribution</Link>
              </div>
            </div>

            {pendingGuarantor && !hasGuarantor ? (
              <AlertBox kind="warning" title="Guarantor required.">
                <span>You won an early round. Your payout is released only after a guarantor co-signs. <Link to="/member/guarantor">Nominate a guarantor</Link></span>
              </AlertBox>
            ) : null}
            {me.state === 'BLACKLISTED' ? <AlertBox kind="error" title="Your membership is blacklisted.">Contact the Equb Manager at the Merkato office.</AlertBox> : null}
            {current && current.payable.some((p) => p.overdue) ? <AlertBox kind="error" title="You have an overdue contribution.">Overdue members are not eligible for the lottery draw, and a late penalty accrues each cycle until it is paid.</AlertBox> : null}

            {!current ? <Card><div className="empty">You are not assigned to any Ekub group yet.</div></Card> : (
              <>
                <div className="grid grid-3">
                  <div className="card kpi">
                    <div className="label">Running balance</div>
                    <div className="value">{fmt.etb(current.cumulativePaid)}</div>
                    <div className="hint">{`${current.contributionsRecorded} contribution(s) recorded${current.penaltiesPaid ? `, ${fmt.etb(current.penaltiesPaid)} penalties paid` : ''}`}</div>
                    {current.pending ? <div className="hint">Pending: <strong>{fmt.etb(current.pending)}</strong></div> : null}
                  </div>
                  <div className="card kpi">
                    <div className="label">My group</div>
                    <div className="value" style={{ fontSize: 20 }}><span>{g.name}</span></div>
                    <div className="hint">{`${fmt.etb(g.contribution_amount)} / ${g.cycle_interval === 'WEEKLY' ? 'week' : 'month'} - ${current.totalRounds || '-'} members`}</div>
                    <div className="hint">Next due: <strong>{current.nextDueDate ? fmt.date(current.nextDueDate) : '-'}</strong></div>
                    {current.penaltyRule ? <div className="hint">{`Late penalty: ${current.penaltyRule} per late cycle, after ${current.graceDays} day(s) grace`}</div> : null}
                  </div>
                  <div className="card kpi">
                    <div className="label">Cycle progress</div>
                    <div className="value">{current.totalRounds ? `Round ${current.currentRound || current.roundsDrawn} / ${current.totalRounds}` : 'Not started'}</div>
                    <div className="progress"><span style={{ width: `${pct}%` }} /></div>
                    <div className="hint">{current.wonRound ? `You won round ${current.wonRound}.` : current.totalRounds ? `${current.totalRounds - current.roundsDrawn} round(s) remaining` : `Starts ${fmt.date(g.start_date)}`}</div>
                  </div>
                </div>
                {current.payable.length ? (
                  <Card title="Amounts due">
                    <DataTable rows={current.payable} columns={[
                      { label: 'Round', key: 'roundNumber' },
                      { label: 'Due date', render: (p) => fmt.date(p.dueDate) },
                      { label: 'Contribution', num: true, render: (p) => fmt.etb(p.outstanding) },
                      { label: 'Late penalty', num: true, render: (p) => (p.penalty ? fmt.etb(p.penalty) : '-') },
                      { label: 'Status', render: (p) => (p.overdue ? <Badge status="OVERDUE" /> : p.inGrace ? <Badge status="LATE" text="In grace period" /> : <Badge status="OPEN" text="Due" />) },
                      { label: '', cls: 'actions', render: (p) => <Link className="btn sm primary" to={`/member/pay?roundId=${p.roundId}`}>Pay now</Link> },
                    ]} />
                  </Card>
                ) : null}
              </>
            )}

            <Card title="Recent contributions" actions={<Link className="btn sm ghost" to="/member/history">View full history</Link>}>
              <DataTable rows={rows} empty="No contributions recorded yet." columns={[
                { label: 'Date', render: (r) => fmt.date(r.paid_at || r.due_date) },
                { label: 'Round', key: 'round_number' },
                { label: 'Amount', num: true, render: (r) => fmt.etb(r.amount) },
                { label: 'Status', render: (r) => <Badge status={r.status} /> },
                { label: 'Receipt', render: (r) => <ReceiptLink n={r.receipt_number} /> },
              ]} />
            </Card>
          </>
        );
      }}
    </Async>
  );
}
