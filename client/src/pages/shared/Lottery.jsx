/**
 * Lottery: Admin runs draws for READY_FOR_DRAW rounds and resolves CONTESTED ones;
 * all roles see results (FR-5.5); the Auditor recomputes the SHA-256 hash and the
 * seed-selected winner to verify draw integrity (Lottery Verification API).
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { ModalFrame, confirmDialog, openModal, toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { openTextDialog } from '../../components/TextDialog.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Dl, Mono, PageHead, Select } from '../../components/ui.jsx';

function VerifyDialog({ close, v }) {
  const ok = v.hashMatches && v.winnerMatchesSeed;
  return (
    <ModalFrame title={`Verify draw - ${v.groupName}, round ${v.roundNumber}`} close={close} wide>
      <div className="stack">
        <AlertBox kind={ok ? 'success' : 'error'} title={ok ? 'Draw integrity verified.' : 'Verification failed.'}>
          {ok ? 'The recomputed SHA-256 hash matches the stored hash, and the stored seed selects the recorded winner.' : 'The stored record does not reproduce. Escalate to the Equb Manager.'}
        </AlertBox>
        {v.voteId ? (
          <AlertBox kind="info" title={`Awarded by group vote #${v.voteId}.`}>
            {`No random draw was held: the group voted to give this round to the winner. The seed is SHA-256("vote|${v.voteId}|round|winner") - ${v.voteSeedMatches ? 'it matches the stored seed' : 'it DOES NOT match the stored seed'}. The ballots are listed under Group Votes.`}
          </AlertBox>
        ) : null}
        <Dl items={[
          ['Winner', `${v.winnerName} (${fmt.memberCode(v.winnerMemberId)})`],
          ['Drawn', `${fmt.datetime(v.drawnAt)} by ${v.triggeredBy === 'VOTE' ? 'group vote' : fmt.label(v.triggeredBy)}`],
          ['Early winner', v.earlyWinner ? 'Yes' : 'No'],
          ['Eligible members', <Mono>{v.eligibleMemberIds.map(fmt.memberCode).join(', ')}</Mono>],
          ['Seed', <Mono>{v.seed}</Mono>],
          ['Hash input', <Mono>{v.canonicalInput}</Mono>],
          ['Stored hash', <Mono>{v.storedHash}</Mono>],
          ['Recomputed hash', <Mono>{v.recomputedHash}</Mono>],
          ['Hash matches', <Badge status={v.hashMatches ? 'SUCCESS' : 'FAILED'} text={v.hashMatches ? 'Yes' : 'No'} />],
          ['Seed selects member', `${fmt.memberCode(v.seedSelectedMemberId)} - ${v.winnerMatchesSeed ? 'matches the recorded winner' : 'DOES NOT match'}`],
        ]} />
        <p className="small muted">Method: hash = SHA-256(round_id | eligible ids | seed | winner_id). Winner index = first value of SHA-256(seed || counter) (48-bit) below the largest multiple of n, modulo n.</p>
      </div>
    </ModalFrame>
  );
}

async function verify(roundId) {
  try {
    const v = await api(`/lottery/${roundId}/verify`);
    openModal(({ close }) => <VerifyDialog close={close} v={v} />);
  } catch (e) { toast(e.message, 'error'); }
}

export default function Lottery() {
  const user = useUser();
  const isAdmin = user.role === 'ADMIN';
  const canVerify = ['ADMIN', 'AUDITOR'].includes(user.role);
  const [params] = useSearchParams();
  const [groupFilter, setGroupFilter] = useState('');
  const state = useLoader(() => Promise.all([
    api('/lottery'),
    isAdmin ? api('/rounds', { query: { status: 'READY_FOR_DRAW,CONTESTED' } }) : Promise.resolve([]),
  ]), [isAdmin]);

  // Links from the group page open the verification of one round directly (?roundId=).
  const opened = useRef(null);
  useEffect(() => {
    const roundId = params.get('roundId');
    if (canVerify && roundId && opened.current !== roundId) { opened.current = roundId; verify(Number(roundId)); }
  }, [canVerify, params]);

  const draw = async (r) => {
    try {
      const preview = await api(`/lottery/${r.round_id}/eligible`);
      if (!(await confirmDialog('Run lottery draw', `${preview.count} eligible member(s) for ${r.group_name} round ${r.round_number}. Run the draw now?`, { confirmLabel: 'Run draw' }))) return;
      const out = await api(`/lottery/${r.round_id}/draw`, { method: 'POST' });
      if (out.contested) toast('No eligible members. Round marked CONTESTED and Admin notified.', 'error', 8000);
      else toast(`${out.awardedByVote ? 'Awarded by group vote to' : 'Winner:'} ${out.winnerName}${out.earlyWinner ? ' - early winner, guarantor required' : ''}. Payout queued.`, 'success', 9000);
    } catch (e) { toast(e.message, 'error'); }
    state.reload();
  };

  const resolve = (r) => openTextDialog({
    title: `Resolve ${r.group_name} round ${r.round_number}`, label: 'Resolution', submitLabel: 'Resolve',
    hint: 'Recorded in the audit log. The round returns to READY FOR DRAW.',
    send: (body) => api(`/rounds/${r.round_id}/resolve`, { method: 'POST', body }), done: 'Round returned to READY FOR DRAW.', onDone: state.reload,
  });

  let head;
  if (isAdmin) head = <PageHead title="Lottery Draws" subtitle="Draws run automatically at the configured draw time once all contributions are finalized (BR-L-04). The Admin may also run a ready draw as witness." />;
  else if (user.role === 'AUDITOR') {
    head = <PageHead title="Lottery Verification" subtitle="Recompute each draw's SHA-256 hash and seed-selected winner from the stored record."
      actions={<button className="btn" type="button" onClick={() => download('/reports/lottery-log', 'lottery-log.csv', { format: 'csv' }).catch((e) => toast(e.message, 'error'))}>Export log (CSV)</button>} />;
  } else {
    head = <PageHead title="Lottery Results" subtitle={user.role === 'MEMBER' ? 'Winners of the draws in your groups. Each draw is recorded permanently and can be independently verified by the Auditor.' : 'Results of all lottery draws.'} />;
  }

  return (
    <>
      {head}
      <Async state={state} errorTitle="Could not load lottery data.">
        {([results, pending]) => {
          const groups = user.role === 'MEMBER' ? [...new Map(results.map((r) => [r.group_id, r.group_name])).entries()] : [];
          const rows = results.filter((r) => !groupFilter || String(r.group_id) === groupFilter);
          return (
            <>
              {isAdmin ? (
                <Card title="Rounds ready for draw">
                  <DataTable rows={pending} empty="No rounds are waiting for a draw." columns={[
                    { label: 'Group', key: 'group_name' }, { label: 'Round', render: (r) => `${r.round_number} / ${r.total_rounds}` },
                    { label: 'Due date', render: (r) => fmt.date(r.due_date) }, { label: 'Pool', num: true, render: (r) => fmt.etb(r.pool_total) },
                    { label: 'Status', render: (r) => <Badge status={r.status} /> },
                    { label: '', cls: 'actions', render: (r) => (r.status === 'CONTESTED'
                      ? <button className="btn sm" type="button" onClick={() => resolve(r)}>Resolve dispute</button>
                      : <button className="btn sm primary" type="button" onClick={() => draw(r)}>Run draw</button>) },
                  ]} />
                </Card>
              ) : null}
              <Card title="Draw results" actions={groups.length > 1 ? (
                <Select aria-label="Filter by group" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}
                  options={[{ value: '', label: 'All my groups' }, ...groups.map(([v, l]) => ({ value: String(v), label: l }))]} />
              ) : null}>
                <DataTable rows={rows} empty="No draws have taken place yet." columns={[
                  { label: 'Group', key: 'group_name' }, { label: 'Round', key: 'round_number' },
                  { label: 'Winner', render: (r) => (user.role === 'MEMBER' && r.winner_member_id === user.memberId ? <strong>{`${r.winner_name} (you)`}</strong> : r.winner_name) },
                  { label: 'Drawn (EAT)', render: (r) => fmt.datetime(r.drawn_at) },
                  { label: 'Eligible', num: true, key: 'eligible_count' },
                  { label: 'Pool', num: true, render: (r) => fmt.etb(r.pool_total) },
                  { label: 'How', render: (r) => (r.triggered_by === 'VOTE' ? <Badge status="VOTE" text="Group vote" /> : <Badge status="SCHEDULED" text="Lottery" />) },
                  { label: 'Early', render: (r) => (r.is_early_winner ? <Badge status="EARLY" text="Early" /> : '-') },
                  { label: 'Result hash', render: (r) => <Mono title={r.result_hash}>{`${r.result_hash.slice(0, 16)}...`}</Mono> },
                  canVerify ? { label: '', cls: 'actions', render: (r) => <button className="btn sm" type="button" onClick={() => verify(r.round_id)}>Verify</button> } : null,
                ]} />
              </Card>
            </>
          );
        }}
      </Async>
    </>
  );
}
