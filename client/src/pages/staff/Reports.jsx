/** Reports (FR-9.1, FR-9.2): preview on screen, export to PDF or CSV. */
import { useState } from 'react';
import { api, download } from '../../lib/api.js';
import { useApi, useLoader } from '../../lib/hooks.js';
import { toast } from '../../components/feedback.jsx';
import { Async, Card, DataTable, Field, Input, Loading, PageHead, Select } from '../../components/ui.jsx';

const TYPES = [
  { id: 'group-summary', label: 'Group contribution summary', needs: ['group'] },
  { id: 'member-status', label: 'Member status report', needs: [] },
  { id: 'lottery-log', label: 'Lottery result log', needs: ['groupOptional'] },
  { id: 'chapa-transactions', label: 'Chapa transaction report', needs: ['dates'] },
  { id: 'payout-history', label: 'Payout history', needs: ['groupOptional'] },
];

function Preview({ type, params }) {
  const state = useLoader(() => api(`/reports/${type}`, { query: params }), [type, JSON.stringify(params)]);
  if (!state.data && !state.error) return <Loading text="Generating report..." />;
  return (
    <Async state={state}>
      {(r) => (
        <Card title={r.title}>
          {r.subtitle ? <div className="card-body small muted">{r.subtitle}</div> : null}
          <DataTable rows={r.totals ? [...r.rows, r.totals] : r.rows} empty="No records for the selected criteria."
            columns={r.columns.map((c) => ({ label: c.label, key: c.key, num: c.align === 'right' }))} />
        </Card>
      )}
    </Async>
  );
}

export default function Reports() {
  const groupsState = useApi('/groups');
  const groups = groupsState.data || [];
  const [type, setType] = useState('group-summary');
  const [groupId, setGroupId] = useState('');
  const [groupOpt, setGroupOpt] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const t = TYPES.find((x) => x.id === type);
  const group = groupId || (groups[0] ? String(groups[0].group_id) : '');

  const params = {};
  if (t.needs.includes('group')) params.groupId = group;
  if (t.needs.includes('groupOptional') && groupOpt) params.groupId = groupOpt;
  if (t.needs.includes('dates')) { params.from = from; params.to = to; }

  const exp = (format) => download(`/reports/${type}`, `${type}.${format}`, { ...params, format }).catch((e) => toast(e.message, 'error'));

  return (
    <>
      <PageHead title="Reports" subtitle="Generate and export reports in PDF or CSV."
        actions={<><button className="btn" type="button" onClick={() => exp('csv')}>Export CSV</button><button className="btn primary" type="button" onClick={() => exp('pdf')}>Export PDF</button></>} />
      <Card>
        <div className="card-body">
          <div className="filters">
            <Field label="Report"><Select value={type} onChange={(e) => setType(e.target.value)} options={TYPES.map((x) => ({ value: x.id, label: x.label }))} /></Field>
            <Field label="Group" hidden={!t.needs.includes('group')}><Select value={group} onChange={(e) => setGroupId(e.target.value)} options={groups.map((g) => ({ value: String(g.group_id), label: g.name }))} /></Field>
            <Field label="Group" hidden={!t.needs.includes('groupOptional')}><Select value={groupOpt} onChange={(e) => setGroupOpt(e.target.value)} options={[{ value: '', label: 'All groups' }, ...groups.map((g) => ({ value: String(g.group_id), label: g.name }))]} /></Field>
            <Field label="From" hidden={!t.needs.includes('dates')}><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="To" hidden={!t.needs.includes('dates')}><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          </div>
        </div>
      </Card>
      {groupsState.data === undefined && !groupsState.error ? <Loading />
        : type === 'group-summary' && !group ? <div className="empty">Create a group to use this report.</div>
          : <Preview type={type} params={params} />}
    </>
  );
}
