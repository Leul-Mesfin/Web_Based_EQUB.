/** Member list with search and state filter. */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useDebounced, useLoader } from '../../lib/hooks.js';
import { useUser } from '../../components/Shell.jsx';
import { Async, Badge, Card, DataTable, Field, Input, PageHead, Select } from '../../components/ui.jsx';

const STATES = ['ACTIVE', 'AT_RISK', 'FLAGGED', 'AWARDED', 'BLACKLISTED', 'EXITED', 'PENDING'];

export default function Members() {
  const user = useUser();
  const base = roleBase(user.role);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [state, setState] = useState(params.get('state') || '');
  const [personType, setPersonType] = useState('MEMBER');
  const query = useDebounced(q.trim(), 250);
  const rows = useLoader(() => api('/members', { query: { q: query, state, personType } }), [query, state, personType]);

  return (
    <>
      <PageHead title={user.role === 'RECORD_OFFICER' ? 'Member List' : 'Members'} subtitle="Every member is uniquely identified by national ID and may belong to several groups (BR-M-01)."
        actions={user.role === 'RECORD_OFFICER' || user.role === 'ADMIN' ? <Link className="btn primary" to={`${base}/register`}>Register member</Link> : null} />
      <Card>
        <div className="card-body">
          <div className="filters">
            <Field label="Search"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, member ID, national ID or phone" /></Field>
            <Field label="State"><Select value={state} onChange={(e) => setState(e.target.value)} options={[{ value: '', label: 'All states' }, ...STATES.map((s) => ({ value: s, label: fmt.label(s) }))]} /></Field>
            <Field label="Show"><Select value={personType} onChange={(e) => setPersonType(e.target.value)} options={[{ value: 'MEMBER', label: 'Members' }, { value: 'GUARANTOR', label: 'Guarantors only' }]} /></Field>
          </div>
        </div>
        <Async state={rows}>
          {(list) => (
            <DataTable rows={list} empty="No members match your search." onRow={(m) => navigate(`${base}/members/${m.member_id}`)} columns={[
              { label: 'Member ID', render: (m) => <Link to={`${base}/members/${m.member_id}`}>{fmt.memberCode(m.member_id)}</Link> },
              { label: 'Full name', key: 'full_name' },
              { label: 'Phone', key: 'phone' },
              { label: 'Groups', num: true, key: 'active_groups' },
              { label: 'Payout account', render: (m) => (m.person_type === 'GUARANTOR' ? '-' : m.chapa_account_verified ? <Badge status="VERIFIED" /> : <Badge status="PENDING" text="Unverified" />) },
              { label: 'Joined', render: (m) => fmt.date(m.joined_at) },
              { label: 'State', render: (m) => (m.person_type === 'GUARANTOR' ? <Badge status="SYSTEM" text="Guarantor" /> : <Badge status={m.state} />) },
            ]} />
          )}
        </Async>
      </Card>
    </>
  );
}
