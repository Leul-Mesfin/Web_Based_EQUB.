/**
 * Group Votes (Admin; read-only for Auditor) - change request 2026-12.
 * The Admin opens a vote to give a group's next round to one member (for example after an
 * emergency). Members vote in their portal; the group's threshold decides the outcome.
 */
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useApi, useForm } from '../../lib/hooks.js';
import { ModalFrame, confirmDialog, openModal, toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Field, PageHead, Select, Textarea, VoteBar } from '../../components/ui.jsx';

function Tally({ v }) {
  const yes = Number(v.yes_votes); const no = Number(v.no_votes); const total = Number(v.eligible_voters);
  return (
    <div>
      <VoteBar yes={yes} no={no} total={total} title={`${yes} yes, ${no} no of ${total}`} />
      <div className="small muted">{`${yes} yes, ${no} no of ${total} voters - ${v.required} YES needed (${v.threshold_percent}%)`}</div>
    </div>
  );
}

function StartVote({ close, groups, onDone }) {
  const form = useForm({ groupId: '', nomineeMemberId: '', reason: '' });
  const [cand, setCand] = useState(null); // { loading } | { error } | candidates response

  const pickGroup = async (groupId) => {
    form.setValues((s) => ({ ...s, groupId, nomineeMemberId: '' }));
    setCand(null);
    if (!groupId) return;
    setCand({ loading: true });
    try { setCand(await api('/votes/candidates', { query: { groupId } })); } catch (e) { setCand({ error: e.message }); }
  };

  const submit = async () => {
    try {
      const v = form.values;
      const r = await api('/votes', { method: 'POST', body: { groupId: v.groupId, nomineeMemberId: v.nomineeMemberId, reason: v.reason.trim() } });
      toast(`Vote opened for round ${r.roundNumber}. ${r.voters} members were notified by email; ${r.required} YES votes are needed.`, 'success', 9000);
      onDone();
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };

  const usable = cand && cand.round && cand.members;
  return (
    <ModalFrame title="Start a group vote" close={close} actions={[{ label: 'Cancel' }, { label: 'Start vote and notify members', kind: 'primary', onClick: submit }]}>
      <form noValidate className="stack" onSubmit={(e) => e.preventDefault()}>
        <Field label="Group" error={form.errors.groupId}>
          <Select name="groupId" value={form.values.groupId} onChange={(e) => pickGroup(e.target.value)} options={[{ value: '', label: 'Select a group' }, ...groups.map((g) => ({ value: String(g.group_id), label: g.name }))]} />
        </Field>
        {cand && cand.error ? <AlertBox kind="error">{cand.error}</AlertBox> : null}
        {cand && !cand.loading && !cand.error && !cand.round ? <AlertBox kind="warning">This group has no round left to award.</AlertBox> : null}
        {usable ? (
          <AlertBox kind="info" title={`The vote is for round ${cand.round.round_number} (due ${fmt.date(cand.round.due_date)}).`}>
            {`${cand.thresholdPercent}% of the other members must vote YES. Voting stays open ${cand.durationDays} day(s). Change these in Settings for this group.`}
          </AlertBox>
        ) : null}
        <Field label="Member who should receive the round" error={form.errors.nomineeMemberId}>
          <Select {...form.bind('nomineeMemberId')} disabled={!usable}
            options={usable ? [{ value: '', label: 'Select a member' }, ...cand.members.map((m) => ({ value: String(m.member_id), label: m.full_name }))] : [{ value: '', label: 'Select the group first' }]} />
        </Field>
        <Field label="Reason (members see this)" error={form.errors.reason}>
          <Textarea {...form.bind('reason')} rows={3} placeholder="For example: hospital costs after an accident. The family asked the group for help." />
        </Field>
      </form>
    </ModalFrame>
  );
}

export default function Votes() {
  const user = useUser();
  const isAdmin = user.role === 'ADMIN';
  const state = useApi('/votes');

  const startVote = async () => {
    let groups;
    try { groups = await api('/groups', { query: { status: 'FROZEN' } }); } catch (e) { toast(e.message, 'error'); return; }
    if (!groups.length) { toast('Votes can be held only in groups that have started.', 'error'); return; }
    openModal(({ close }) => <StartVote close={close} groups={groups} onDone={state.reload} />);
  };

  const ballots = async (v) => {
    try {
      const rows = await api(`/votes/${v.vote_id}/ballots`);
      openModal(({ close }) => (
        <ModalFrame title={`Votes cast - ${v.group_name}, round ${v.round_number}`} close={close}>
          <DataTable rows={rows} empty="Nobody has voted yet." columns={[
            { label: 'Member', key: 'full_name' }, { label: 'Vote', render: (b) => <Badge status={b.choice} /> }, { label: 'When (EAT)', render: (b) => fmt.datetime(b.cast_at) },
          ]} />
        </ModalFrame>
      ));
    } catch (e) { toast(e.message, 'error'); }
  };

  const cancel = async (v) => {
    if (!(await confirmDialog('Cancel vote', `Cancel the vote to give round ${v.round_number} of ${v.group_name} to ${v.nominee_name}? The round will be decided by the lottery. Members are notified.`, { confirmLabel: 'Cancel vote', kind: 'danger' }))) return;
    try { await api(`/votes/${v.vote_id}/cancel`, { method: 'POST' }); toast('Vote cancelled.', 'success'); state.reload(); } catch (e) { toast(e.message, 'error'); }
  };

  return (
    <>
      <PageHead title="Group Votes" subtitle="When a member needs help, the group can agree to give them the next round instead of a lottery draw."
        actions={isAdmin ? <button className="btn primary" type="button" onClick={startVote}>Start a vote</button> : null} />
      <AlertBox kind="info" title="How it works:">every other member of the group votes YES or NO in their portal. When enough members say YES (the group&apos;s threshold), the nominated member receives that round when it is complete, without a draw. If the threshold cannot be reached, or time runs out, the round goes to the normal lottery.</AlertBox>
      <Async state={state} errorTitle="Could not load votes.">
        {(votes) => (
          <Card>
            <DataTable rows={votes} empty="No votes yet." columns={[
              { label: 'Group / round', render: (v) => <div><strong>{v.group_name}</strong><div className="small muted">{`Round ${v.round_number}, due ${fmt.date(v.due_date)}`}</div></div> },
              { label: 'Nominee', render: (v) => <div><strong>{v.nominee_name}</strong><div className="small muted">{v.reason}</div></div> },
              { label: 'Votes', render: (v) => <Tally v={v} /> },
              { label: 'Status', render: (v) => <Badge status={v.status} /> },
              { label: 'Closes (EAT)', render: (v) => fmt.datetime(v.closes_at) },
              { label: '', cls: 'actions', render: (v) => [
                <button key="b" className="btn sm" type="button" onClick={() => ballots(v)}>Ballots</button>,
                isAdmin && ['OPEN', 'APPROVED'].includes(v.status) ? <button key="c" className="btn sm" type="button" onClick={() => cancel(v)}>Cancel</button> : null,
              ] },
            ]} />
          </Card>
        )}
      </Async>
    </>
  );
}
