/** Group detail: parameters, roster with current-round status (FR-3.3), rounds and lifecycle actions. */
import { Link, useParams } from 'react-router-dom';
import { api, download, roleBase } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { confirmDialog, openModal, toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { openTextDialog } from '../../components/TextDialog.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Dl, PageHead } from '../../components/ui.jsx';
import { GroupFormModal } from './Groups.jsx';

export default function GroupDetail() {
  const user = useUser();
  const base = roleBase(user.role);
  const id = Number(useParams().id);
  const isAdmin = user.role === 'ADMIN';
  const state = useLoader(() => Promise.all([api(`/groups/${id}`), api(`/system/rules/group/${id}`).catch(() => [])]), [id]);
  const reload = state.reload;

  const act = async (fn, ok) => {
    try { await fn(); if (ok) toast(ok, 'success'); } catch (e) { toast(e.message, 'error'); }
    reload();
  };

  const drawRound = async (r) => {
    let preview;
    try { preview = await api(`/lottery/${r.round_id}/eligible`); } catch (e) { toast(e.message, 'error'); return; }
    const ok = await confirmDialog('Run lottery draw', (
      <div>
        <p>{`${preview.count} member(s) are eligible for round ${r.round_number}. The winner is selected with a cryptographically secure random seed; the seed, eligible list and SHA-256 hash are stored permanently.`}</p>
        {preview.count === 0 ? <AlertBox kind="warning">No eligible members. The round will be marked CONTESTED.</AlertBox> : null}
      </div>
    ), { confirmLabel: 'Run draw' });
    if (!ok) return;
    await act(async () => {
      const out = await api(`/lottery/${r.round_id}/draw`, { method: 'POST' });
      if (out.contested) toast('No eligible members. Round marked CONTESTED.', 'error');
      else toast(`Winner: ${out.winnerName}${out.earlyWinner ? ' (early winner, guarantor required)' : ''}.`, 'success', 8000);
    });
  };

  return (
    <Async state={state} errorTitle="Could not load this group.">
      {([{ group: g, roster, rounds }, rules]) => {
        const rule = (k) => rules.find((r) => r.key === k) || {};
        const ruleRow = (label, k, text) => [label, <span>{`${text} `}{rule(k).source === 'GROUP' ? <span className="badge blue">This group</span> : <span className="badge gray">Default</span>}</span>];
        const fixedPenalty = Number(rule('penalty_fixed_amount').value) > 0;

        const actions = [];
        if (isAdmin && g.status === 'OPEN') {
          actions.push(<button key="edit" className="btn" type="button" onClick={() => openModal(({ close }) => <GroupFormModal close={close} existing={g} onSaved={reload} />)}>Edit parameters</button>);
          actions.push(<button key="start" className="btn primary" type="button" onClick={async () => {
            if (await confirmDialog('Start group', `Starting freezes the parameters and creates ${g.member_count} rounds (one per member). New members can no longer join. Continue?`, { confirmLabel: 'Start group' })) {
              await act(() => api(`/groups/${id}/start`, { method: 'POST' }), 'Group started. Round 1 is open.');
            }
          }}>Start group now</button>);
        }
        actions.push(<button key="pdf" className="btn" type="button" onClick={() => download(`/reports/group/${id}/summary`, `group-${id}-summary.pdf`, { format: 'pdf' }).catch((e) => toast(e.message, 'error'))}>Summary PDF</button>);

        const roundActions = (r) => {
          const b = [];
          if (user.role === 'RECORD_OFFICER' && ['OPEN', 'COLLECTING'].includes(r.status)) b.push(<Link key="rec" className="btn sm primary" to={`/officer/record-contribution?roundId=${r.round_id}`}>Record</Link>);
          if (isAdmin && r.status === 'READY_FOR_DRAW') b.push(<button key="draw" className="btn sm primary" type="button" onClick={() => drawRound(r)}>Run draw</button>);
          if (isAdmin && r.status === 'CONTESTED') {
            b.push(<button key="res" className="btn sm" type="button" onClick={() => openTextDialog({
              title: 'Resolve contested round', label: 'Resolution', submitLabel: 'Resolve',
              hint: 'Describe how the dispute was resolved. The round returns to READY FOR DRAW.',
              send: (body) => api(`/rounds/${r.round_id}/resolve`, { method: 'POST', body }), onDone: reload,
            })}>Resolve</button>);
          }
          if (isAdmin && r.status === 'PAID_OUT') {
            b.push(<button key="close" className="btn sm" type="button" onClick={async () => {
              if (await confirmDialog('Close round', `Close round ${r.round_number}?`)) act(() => api(`/rounds/${r.round_id}/close`, { method: 'POST' }), 'Round closed.');
            }}>Close round</button>);
          }
          if (user.role === 'AUDITOR' && r.winner_member_id) b.push(<Link key="ver" className="btn sm" to={`/auditor/lottery?roundId=${r.round_id}`}>Verify</Link>);
          return b.length ? b : '';
        };

        return (
          <>
            <PageHead title={g.name} subtitle={`${fmt.label(g.cycle_interval)} Ekub - ${fmt.etb(g.contribution_amount)} per member per cycle`} actions={actions} />
            <div className="grid grid-4">
              <div className="card kpi"><div className="label">Status</div><div className="value"><Badge status={g.status} /></div><div className="hint">{g.frozen_at ? `Frozen ${fmt.datetime(g.frozen_at)}` : 'Parameters editable'}</div></div>
              <div className="card kpi blue"><div className="label">Members</div><div className="value">{`${g.member_count} / ${g.max_members}`}</div></div>
              <div className="card kpi green"><div className="label">Current pool</div><div className="value">{g.current_pool_total !== null ? fmt.etb(g.current_pool_total) : '-'}</div><div className="hint">{g.current_round_number ? `Round ${g.current_round_number}` : ''}</div></div>
              <div className="card kpi violet"><div className="label">Draws completed</div><div className="value">{`${g.rounds_drawn} / ${g.total_rounds || '-'}`}</div></div>
            </div>
            <Card title="Group parameters">
              <div className="card-body"><Dl items={[
                ['Contribution amount', fmt.etb(g.contribution_amount)], ['Cycle interval', fmt.label(g.cycle_interval)], ['Maximum members', g.max_members],
                ['Start date', fmt.date(g.start_date)], ['Created by', g.created_by_username], ['Created', fmt.datetime(g.created_at)],
                ['Next due date', g.next_due_date ? fmt.date(g.next_due_date) : '-'], ['Closed', g.closed_at ? fmt.datetime(g.closed_at) : '-'],
              ]} /></div>
            </Card>
            {rules.length ? (
              <Card title="Business rules for this group" subtitle={isAdmin ? 'Change these in Settings > Business rules, choosing this group.' : null}>
                <div className="card-body"><Dl items={[
                  ruleRow('Grace period', 'grace_period_days', `${rule('grace_period_days').value} day(s)`),
                  ruleRow('Late penalty', fixedPenalty ? 'penalty_fixed_amount' : 'penalty_rate_bp', fixedPenalty ? `${fmt.etb(rule('penalty_fixed_amount').value)} per late cycle` : `${Number(rule('penalty_rate_bp').value) / 100}% of the contribution per late cycle`),
                  ruleRow('Early winner threshold', 'early_winner_percent', `First ${rule('early_winner_percent').value}% of rounds need a guarantor`),
                  ruleRow('Group vote approval', 'vote_threshold_percent', `${rule('vote_threshold_percent').value}% of members must vote YES`),
                  ruleRow('Group vote duration', 'vote_duration_days', `${rule('vote_duration_days').value} day(s)`),
                ]} /></div>
              </Card>
            ) : null}
            <Card title="Member roster" subtitle="Active members and their contribution status for the current round.">
              <DataTable rows={roster} empty="No members assigned yet. Register members from the Record Officer portal." columns={[
                { label: 'Member', render: (m) => <Link to={`${base}/members/${m.member_id}`}>{m.full_name}</Link> },
                { label: 'ID', render: (m) => fmt.memberCode(m.member_id) },
                { label: 'State', render: (m) => <Badge status={m.state} /> },
                { label: 'Current round', render: (m) => (m.membership_status === 'EXITED' ? <Badge status="EXITED" /> : m.current_round_status ? <Badge status={m.current_round_status} /> : '-') },
                { label: 'Paid this round', num: true, render: (m) => fmt.etb(m.current_round_paid) },
                { label: 'Won', render: (m) => (m.has_won ? <Badge status="WON" text="Won" /> : '-') },
                { label: 'Payout account', render: (m) => (m.chapa_account_verified ? <Badge status="VERIFIED" /> : <Badge status="PENDING" text="Unverified" />) },
              ]} />
            </Card>
            <Card title="Rounds" subtitle="SCHEDULED, OPEN, COLLECTING, READY FOR DRAW, DRAWN, AWAITING PAYOUT, PAID OUT, CLOSED">
              <DataTable rows={rounds} empty={g.status === 'OPEN' ? `Rounds are created when the group starts on ${fmt.date(g.start_date)}.` : 'No rounds.'} columns={[
                { label: 'Round', key: 'round_number' },
                { label: 'Due date', render: (r) => fmt.date(r.due_date) },
                { label: 'Pool total', num: true, render: (r) => fmt.etb(r.pool_total) },
                { label: 'Status', render: (r) => <Badge status={r.status} /> },
                { label: 'Winner', render: (r) => r.winner_name || '-' },
                { label: '', cls: 'actions', render: roundActions },
              ]} />
            </Card>
          </>
        );
      }}
    </Async>
  );
}
