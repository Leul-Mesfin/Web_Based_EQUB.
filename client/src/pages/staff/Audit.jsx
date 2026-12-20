/** Immutable audit log with filters by user, date range, action and entity (FR-9.3, FR-9.4). */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { ModalFrame, openModal, toast } from '../../components/feedback.jsx';
import { Async, Badge, Card, DataTable, Dl, Field, Input, PageHead, Select } from '../../components/ui.jsx';

function showDetails(r) {
  let details = r.details_json;
  if (typeof details === 'string') { try { details = JSON.parse(details); } catch (_) { /* keep */ } }
  openModal(({ close }) => (
    <ModalFrame title={`Audit entry #${r.log_id}`} close={close}>
      <div className="stack">
        <Dl items={[['Time (EAT)', fmt.datetime(r.occurred_at)], ['Actor', r.username || fmt.label(r.actor_type)], ['Action', r.action],
          ['Target', r.target_entity ? `${r.target_entity} #${r.target_id || '-'}` : '-'], ['Outcome', r.outcome], ['IP address', r.ip_address || '-']]} />
        <pre className="mono contract-text">{details ? JSON.stringify(details, null, 2) : 'No details.'}</pre>
      </div>
    </ModalFrame>
  ));
}

export default function Audit() {
  const [params] = useSearchParams();
  const meta = useLoader(() => Promise.all([api('/users').catch(() => []), api('/audit/facets')]), []);
  const [f, setF] = useState({ userId: '', actorType: '', action: '', entity: '', outcome: params.get('outcome') || '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const rows = useLoader(() => api('/audit', { query: { ...f, page, pageSize: 50 } }), [JSON.stringify(f), page]);
  const set = (k) => (e) => { setF((s) => ({ ...s, [k]: e.target.value })); setPage(1); };

  return (
    <>
      <PageHead title="Audit Log" subtitle="Insert-only record of every state-changing operation. Entries cannot be edited or deleted at the database level."
        actions={<button className="btn" type="button" onClick={() => download('/audit', 'audit-log.csv', { ...f, format: 'csv' }).catch((e) => toast(e.message, 'error'))}>Export CSV</button>} />
      <Async state={meta}>
        {([users, facets]) => (
          <Card>
            <div className="card-body">
              <div className="filters">
                <Field label="User"><Select value={f.userId} onChange={set('userId')} options={[{ value: '', label: 'All users' }, ...users.map((u) => ({ value: String(u.user_id), label: `${u.username} (${fmt.label(u.role)})` }))]} /></Field>
                <Field label="Actor type"><Select value={f.actorType} onChange={set('actorType')} options={[{ value: '', label: 'All actors' }, ...['USER', 'SCHEDULER', 'CHAPA', 'SYSTEM'].map((v) => ({ value: v, label: fmt.label(v) }))]} /></Field>
                <Field label="Action"><Select value={f.action} onChange={set('action')} options={[{ value: '', label: 'All actions' }, ...facets.actions.map((a) => ({ value: a, label: fmt.label(a) }))]} /></Field>
                <Field label="Entity"><Select value={f.entity} onChange={set('entity')} options={[{ value: '', label: 'All entities' }, ...facets.entities.map((a) => ({ value: a, label: a }))]} /></Field>
                <Field label="Outcome"><Select value={f.outcome} onChange={set('outcome')} options={[{ value: '', label: 'Any outcome' }, ...['SUCCESS', 'FAILED', 'INFO'].map((v) => ({ value: v, label: fmt.label(v) }))]} /></Field>
                <Field label="From"><Input type="date" value={f.from} onChange={set('from')} /></Field>
                <Field label="To"><Input type="date" value={f.to} onChange={set('to')} /></Field>
              </div>
            </div>
            <Async state={rows}>
              {(r) => {
                const pages = Math.max(1, Math.ceil(r.total / r.pageSize));
                return (
                  <>
                    <DataTable rows={r.rows} empty="No audit entries match the filters." onRow={showDetails} columns={[
                      { label: 'Time (EAT)', render: (x) => <span className="nowrap">{fmt.datetime(x.occurred_at)}</span> },
                      { label: 'Actor', render: (x) => (x.username ? x.username : <Badge status={x.actor_type} />) },
                      { label: 'Action', render: (x) => fmt.label(x.action) },
                      { label: 'Target', render: (x) => (x.target_entity ? `${x.target_entity}${x.target_id ? ` #${x.target_id}` : ''}` : '-') },
                      { label: 'Outcome', render: (x) => <Badge status={x.outcome} /> },
                      { label: 'IP', render: (x) => x.ip_address || '-' },
                    ]} />
                    <div className="pager">
                      <span>{`${r.total} entries - page ${page} of ${pages}`}</span>
                      <div className="page-actions">
                        <button className="btn sm" type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                        <button className="btn sm" type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                      </div>
                    </div>
                  </>
                );
              }}
            </Async>
          </Card>
        )}
      </Async>
    </>
  );
}
