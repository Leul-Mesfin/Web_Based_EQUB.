/** Blacklist: flagged-member review (BR-B-01), active entries, history, Admin clearance with audit comment. */
import { Link } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { useUser } from '../../components/Shell.jsx';
import { openTextDialog } from '../../components/TextDialog.jsx';
import { Async, Badge, Card, DataTable, PageHead } from '../../components/ui.jsx';

const REASON = { CONSECUTIVE_OVERDUE: 'Consecutive overdue', POST_PAYOUT_DEFAULT: 'Post-payout default', MANUAL_ADMIN: 'Manual (Admin)' };

export default function Blacklist() {
  const user = useUser();
  const isAdmin = user.role === 'ADMIN';
  const isOfficer = user.role === 'RECORD_OFFICER';
  const base = roleBase(user.role);
  const state = useLoader(() => Promise.all([
    isOfficer ? Promise.resolve([]) : api('/blacklist/flagged'),
    api('/blacklist', { query: { all: '1' } }),
  ]), [isOfficer]);

  const comment = (title, url, done, kind, intro) => openTextDialog({
    title, label: 'Audit comment', kind, intro, hint: 'Required, at least 10 characters. Stored in the immutable audit log.',
    send: (body) => api(url, { method: 'POST', body }), done, onDone: state.reload,
  });
  const memberLink = (r) => <Link to={`${base}/members/${r.member_id}`}>{`${r.full_name} (${fmt.memberCode(r.member_id)})`}</Link>;

  return (
    <>
      <PageHead title="Blacklist" subtitle="The blacklist applies to every group on the platform and is lifted only by explicit Admin action with an audit comment (BR-B-03)." />
      <Async state={state} errorTitle="Could not load the blacklist.">
        {([flagged, entries]) => (
          <>
            {!isOfficer ? (
              <Card title="Flagged for review" subtitle="Three consecutive OVERDUE contributions (BR-B-01).">
                <DataTable rows={flagged} empty="No members are flagged. Members with three consecutive overdue contributions appear here." columns={[
                  { label: 'Member', render: memberLink }, { label: 'National ID', key: 'national_id' }, { label: 'Phone', key: 'phone' },
                  { label: 'Overdue contributions', num: true, key: 'overdue_count' }, { label: 'Owed incl. penalties', num: true, render: (r) => fmt.etb(r.overdue_total) },
                  isAdmin ? { label: '', cls: 'actions', render: (r) => [
                    <button key="d" className="btn sm" type="button" onClick={() => comment('Dismiss flag', `/blacklist/flagged/${r.member_id}/dismiss`, 'Flag dismissed. Member returned to AT RISK.', 'primary')}>Dismiss</button>,
                    <button key="c" className="btn sm danger" type="button" onClick={() => comment('Confirm blacklist', `/blacklist/flagged/${r.member_id}/confirm`, 'Member blacklisted.', 'danger', 'The member will be blocked from every group on the platform.')}>Confirm blacklist</button>,
                  ] } : null,
                ]} />
              </Card>
            ) : null}
            <Card title="Active blacklist">
              <DataTable rows={entries.filter((e) => !e.cleared_at)} empty="Nobody is blacklisted." columns={[
                { label: 'Member', render: memberLink }, { label: 'National ID', key: 'national_id' }, { label: 'Reason', render: (r) => <Badge status="FAILED" text={REASON[r.reason]} /> },
                { label: 'Comment', render: (r) => r.listing_comment || '-' }, { label: 'Listed', render: (r) => fmt.datetime(r.listed_at) },
                { label: 'By', render: (r) => r.listed_by_username || 'Scheduler' },
                isAdmin ? { label: '', cls: 'actions', render: (r) => <button className="btn sm" type="button" onClick={() => comment('Clear blacklist entry', `/blacklist/${r.blacklist_id}/clear`, 'Blacklist entry cleared.', 'primary', 'Clearing restores the member to ACTIVE.')}>Clear</button> } : null,
              ]} />
            </Card>
            <Card title="Cleared entries">
              <DataTable rows={entries.filter((e) => e.cleared_at)} empty="No cleared entries." columns={[
                { label: 'Member', render: memberLink }, { label: 'Reason', render: (r) => REASON[r.reason] },
                { label: 'Listed', render: (r) => fmt.datetime(r.listed_at) }, { label: 'Cleared', render: (r) => fmt.datetime(r.cleared_at) },
                { label: 'Cleared by', key: 'cleared_by_username' }, { label: 'Audit comment', key: 'audit_comment' },
              ]} />
            </Card>
          </>
        )}
      </Async>
    </>
  );
}
