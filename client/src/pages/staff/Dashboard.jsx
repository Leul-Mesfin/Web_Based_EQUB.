/** Role dashboards for Admin, Record Officer and Auditor. */
import { Link, useNavigate } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { useUser } from '../../components/Shell.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Kpi, PageHead } from '../../components/ui.jsx';

function ActivityTable({ rows }) {
  return (
    <DataTable rows={rows} empty="No activity recorded yet." columns={[
      { label: 'Timestamp', render: (r) => <span className="nowrap">{fmt.datetime(r.occurred_at)}</span> },
      { label: 'User', render: (r) => r.username || fmt.label(r.actor_type) },
      { label: 'Action', render: (r) => `${fmt.label(r.action)}${r.target_entity ? ` - ${r.target_entity} #${r.target_id || ''}` : ''}` },
      { label: 'Status', render: (r) => <Badge status={r.outcome} /> },
    ]} />
  );
}

export default function Dashboard() {
  const user = useUser();
  const navigate = useNavigate();
  const base = roleBase(user.role);
  const state = useLoader(() => Promise.all([
    api('/reports/dashboard'),
    api('/groups'),
    user.role !== 'AUDITOR' ? api('/rounds/open') : Promise.resolve([]),
  ]), [user.role]);

  return (
    <Async state={state} errorTitle="Could not load the dashboard.">
      {([dash, groups, rounds]) => {
        const k = dash.kpis;
        return (
          <>
            {user.role === 'ADMIN' ? (
              <>
                <PageHead title="Overview Dashboard" subtitle="Operational command centre for the Addis Digital Ekub Association." actions={<>
                  <Link className="btn" to="/admin/groups?new=1">New Ekub group</Link>
                  <Link className="btn primary" to="/admin/payouts">Review payouts</Link>
                </>} />
                {k.failed_payouts > 0 || k.contested_rounds > 0 ? (
                  <div className="stack">
                    {k.failed_payouts > 0 ? <AlertBox kind="error" title="Payout transfers failed.">{`${k.failed_payouts} Chapa transfer(s) need manual resolution in the payout queue.`}</AlertBox> : null}
                    {k.contested_rounds > 0 ? <AlertBox kind="warning" title="Contested rounds.">{`${k.contested_rounds} round(s) had no eligible members at draw time. Resolve them in Lottery Draws.`}</AlertBox> : null}
                  </div>
                ) : null}
                <div className="grid grid-5">
                  <Kpi label="Total active members" value={k.active_members} tone="blue" to="/admin/members" />
                  <Kpi label="Active groups" value={k.active_groups} tone="green" to="/admin/groups" />
                  <Kpi label="Funds pooled this cycle" value={fmt.etb(k.pooled_this_cycle, false)} tone="amber" prefix="ETB" hint={`${fmt.etb(k.contributions_this_month)} this month`} />
                  <Kpi label="Pending payouts" value={k.pending_payouts} tone="violet" to="/admin/payouts" hint={`${k.pending_draws} round(s) ready for draw`} />
                  <Kpi label="Flagged for review" value={k.flagged_members} tone={k.flagged_members ? 'red' : ''} to="/admin/blacklist" hint="Blacklist review (BR-B-01)" />
                </div>
                <div className="split">
                  <Card title="Recent System Activity" actions={<Link className="btn sm" to="/admin/audit">Full audit log</Link>}><ActivityTable rows={dash.activity} /></Card>
                  <Card title="Current rounds">
                    <DataTable rows={rounds} empty="No rounds are collecting." onRow={(r) => navigate(`/admin/groups/${r.group_id}`)} columns={[
                      { label: 'Group', key: 'group_name' },
                      { label: 'Round', render: (r) => `${r.round_number} / ${r.total_rounds}` },
                      { label: 'Pool', num: true, render: (r) => fmt.etb(r.pool_total) },
                      { label: 'Status', render: (r) => <Badge status={r.status} /> },
                    ]} />
                  </Card>
                </div>
              </>
            ) : user.role === 'RECORD_OFFICER' ? (
              <>
                <PageHead title="Officer Dashboard" subtitle="Daily contribution collection and member services." actions={<>
                  <Link className="btn" to="/officer/register">Register member</Link>
                  <Link className="btn primary" to="/officer/record-contribution">Record contribution</Link>
                </>} />
                {k.cash_payouts_waiting > 0 ? <AlertBox kind="warning" title="Cash payouts approved.">{`${k.cash_payouts_waiting} payout(s) are approved for cash disbursement.`}</AlertBox> : null}
                <div className="grid grid-4">
                  <Kpi label="Contributions (24 h)" value={k.contributions_24h} tone="blue" hint={fmt.etb(k.amount_24h)} />
                  <Kpi label="Open rounds" value={k.open_rounds} tone="green" />
                  <Kpi label="Chapa checkouts pending" value={k.pending_checkouts} tone="amber" to="/officer/payments" />
                  <Kpi label="Overdue contributions" value={k.overdue_contributions} tone={k.overdue_contributions ? 'red' : ''} />
                </div>
                <Card title="Rounds collecting contributions">
                  <DataTable rows={rounds} empty="No rounds are open." columns={[
                    { label: 'Group', key: 'group_name' },
                    { label: 'Round', render: (r) => `${r.round_number} / ${r.total_rounds}` },
                    { label: 'Due date', render: (r) => fmt.date(r.due_date) },
                    { label: 'Fixed amount', num: true, render: (r) => fmt.etb(r.contribution_amount) },
                    { label: 'Pool total', num: true, render: (r) => fmt.etb(r.pool_total) },
                    { label: 'Status', render: (r) => <Badge status={r.status} /> },
                    { label: '', cls: 'actions', render: (r) => <Link className="btn sm primary" to={`/officer/record-contribution?roundId=${r.round_id}`}>Record</Link> },
                  ]} />
                </Card>
              </>
            ) : (
              <>
                <PageHead title="Audit Dashboard" subtitle="Independent, read-only view of all financial records (BR-A-02)." />
                <div className="grid grid-4">
                  <Kpi label="Total collected" value={fmt.etb(k.total_collected, false)} tone="green" prefix="ETB" to="/auditor/contributions" />
                  <Kpi label="Total disbursed" value={fmt.etb(k.total_disbursed, false)} tone="blue" prefix="ETB" to="/auditor/payouts" />
                  <Kpi label="Chapa deposits / transfers" value={`${k.chapa_deposits} / ${k.chapa_transfers}`} tone="amber" to="/auditor/chapa" />
                  <Kpi label="Lottery draws" value={k.draws} tone="violet" to="/auditor/lottery" />
                </div>
                <div className="grid grid-3">
                  <Kpi label="Voided contributions" value={k.voided_contributions} hint="Each void carries an audit reason" />
                  <Kpi label="Audit entries (24 h)" value={k.audit_24h} />
                  <Kpi label="Failed events (7 days)" value={k.failed_events_7d} tone={k.failed_events_7d ? 'red' : ''} to="/auditor/audit?outcome=FAILED" />
                </div>
                <Card title="Recent System Activity" actions={<Link className="btn sm" to="/auditor/audit">Full audit log</Link>}><ActivityTable rows={dash.activity} /></Card>
              </>
            )}
            <Card title="Ekub groups">
              <DataTable rows={groups} empty="No groups have been created yet." onRow={(g) => navigate(`${base}/groups/${g.group_id}`)} columns={[
                { label: 'Name', key: 'name' },
                { label: 'Cycle', render: (g) => fmt.label(g.cycle_interval) },
                { label: 'Contribution', num: true, render: (g) => fmt.etb(g.contribution_amount) },
                { label: 'Members', num: true, render: (g) => `${g.member_count} / ${g.max_members}` },
                { label: 'Progress', render: (g) => (g.total_rounds ? `${g.rounds_drawn} of ${g.total_rounds} drawn` : `Starts ${fmt.date(g.start_date)}`) },
                { label: 'Status', render: (g) => <Badge status={g.status} /> },
              ]} />
            </Card>
          </>
        );
      }}
    </Async>
  );
}
