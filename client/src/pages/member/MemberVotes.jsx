/** Member: group votes in my groups - vote YES or NO on giving a round to a member in need. */
import { api } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useApi } from '../../lib/hooks.js';
import { confirmDialog, toast } from '../../components/feedback.jsx';
import { AlertBox, Async, Badge, Card, Dl, PageHead, VoteBar } from '../../components/ui.jsx';

function VoteCard({ v, onVoted }) {
  const yes = Number(v.yes_votes); const no = Number(v.no_votes); const total = Number(v.eligible_voters);
  const open = v.status === 'OPEN' && new Date(v.closes_at) > new Date();

  const vote = async (choice) => {
    const text = choice === 'YES'
      ? `Vote YES: ${v.nominee_name} receives round ${v.round_number} of ${v.group_name} without a lottery draw. Votes cannot be changed.`
      : `Vote NO: round ${v.round_number} should be decided by the normal lottery draw. Votes cannot be changed.`;
    if (!(await confirmDialog(`Vote ${choice}`, text, { confirmLabel: `Vote ${choice}`, kind: choice === 'YES' ? 'success' : 'danger' }))) return;
    try {
      const r = await api(`/votes/${v.vote_id}/ballot`, { method: 'POST', body: { choice } });
      toast(r.status === 'OPEN' ? 'Your vote was recorded.' : `Your vote was recorded. The vote is now ${r.status.toLowerCase()}.`, 'success', 7000);
      onVoted();
    } catch (e) { toast(e.message, 'error'); }
  };

  let action;
  if (v.is_nominee) action = <AlertBox kind="info">Your group is voting on giving this round to you. You do not vote.</AlertBox>;
  else if (v.my_choice) action = <p>You voted <Badge status={v.my_choice} />.</p>;
  else if (open) {
    action = (
      <div className="vote-actions">
        <button className="btn success" type="button" onClick={() => vote('YES')}>Vote YES</button>
        <button className="btn danger" type="button" onClick={() => vote('NO')}>Vote NO</button>
      </div>
    );
  } else action = <p className="muted">You did not vote.</p>;

  return (
    <section className="card vote-card">
      <div className="card-head">
        <div><h2>{`${v.group_name}: round ${v.round_number}`}</h2><p>{`Proposed: give this round to ${v.nominee_name}`}</p></div>
        <Badge status={v.status} />
      </div>
      <div className="card-body stack">
        <Dl items={[['Reason', v.reason], ['Round due', fmt.date(v.due_date)], ['Voting closes (EAT)', fmt.datetime(v.closes_at)]]} />
        <div className="stack">
          <VoteBar yes={yes} no={no} total={total} />
          <div className="small muted">{`${yes} YES and ${no} NO so far, out of ${total} voters. ${v.required} YES votes are needed (${v.threshold_percent}%).`}</div>
        </div>
        {action}
      </div>
    </section>
  );
}

export default function MemberVotes() {
  const state = useApi('/votes');
  return (
    <>
      <PageHead title="Group Votes" subtitle="Sometimes a member faces an emergency. Your group can agree to give them the next round instead of drawing a winner." />
      <Async state={state} errorTitle="Could not load votes.">
        {(votes) => {
          const open = votes.filter((v) => v.status === 'OPEN');
          const past = votes.filter((v) => v.status !== 'OPEN');
          return (
            <>
              {open.length ? <div>{open.map((v) => <VoteCard key={v.vote_id} v={v} onVoted={state.reload} />)}</div> : <Card><div className="empty">There is no open vote in your groups.</div></Card>}
              {past.length ? <div><h2 style={{ margin: '8px 0 12px' }}>Past votes</h2>{past.map((v) => <VoteCard key={v.vote_id} v={v} onVoted={state.reload} />)}</div> : null}
            </>
          );
        }}
      </Async>
    </>
  );
}
