/** Ekub group list; Admin creates groups (FR-3.1). */
import { useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { fmt, trimmed } from '../../lib/format.js';
import { useApi, useForm } from '../../lib/hooks.js';
import { ModalFrame, openModal, toast } from '../../components/feedback.jsx';
import { useUser } from '../../components/Shell.jsx';
import { AlertBox, Async, Badge, Card, DataTable, Field, Input, PageHead, Select } from '../../components/ui.jsx';

/** Group create/edit dialog (FR-3.1). onSaved(result) runs after a successful save. */
export function GroupFormModal({ close, existing, onSaved }) {
  const form = useForm({
    name: existing ? existing.name : '',
    contributionAmount: existing ? fmt.etbInput(existing.contribution_amount) : '',
    maxMembers: existing ? String(existing.max_members) : '',
    cycleInterval: existing ? existing.cycle_interval : 'WEEKLY',
    startDate: existing ? existing.start_date : '',
  });
  const save = async () => {
    try {
      const r = existing
        ? await api(`/groups/${existing.group_id}`, { method: 'PUT', body: trimmed(form.values) })
        : await api('/groups', { method: 'POST', body: trimmed(form.values) });
      toast(existing ? 'Group updated.' : 'Group created.', 'success');
      onSaved(r);
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e)) toast(e.message, 'error'); return true; }
  };
  return (
    <ModalFrame title={existing ? 'Edit group parameters' : 'Create Ekub group'} close={close}
      actions={[{ label: 'Cancel' }, { label: existing ? 'Save changes' : 'Create group', kind: 'primary', onClick: save }]}>
      <form className="form-grid" noValidate onSubmit={(e) => e.preventDefault()}>
        <Field label="Group name" full error={form.errors.name}><Input {...form.bind('name')} placeholder="e.g. Merkato Traders Alpha" /></Field>
        <Field label="Contribution amount (ETB)" error={form.errors.contributionAmount}><Input {...form.bind('contributionAmount')} inputMode="decimal" placeholder="500.00" /></Field>
        <Field label="Maximum members" hint="One round is created per member when the group starts." error={form.errors.maxMembers}>
          <Input type="number" min="2" max="200" {...form.bind('maxMembers')} placeholder="15" />
        </Field>
        <Field label="Cycle interval" error={form.errors.cycleInterval}>
          <Select {...form.bind('cycleInterval')} options={[{ value: 'WEEKLY', label: 'Weekly' }, { value: 'MONTHLY', label: 'Monthly' }]} />
        </Field>
        <Field label="Start date" hint="Round 1 is due on the start date." error={form.errors.startDate}>
          <Input type="date" min={fmt.todayEat()} {...form.bind('startDate')} />
        </Field>
        <div className="full">
          <AlertBox kind="info" title="Parameters freeze when the first round begins.">The contribution amount and cycle interval cannot be changed after the group starts (BR-C-01).</AlertBox>
        </div>
      </form>
    </ModalFrame>
  );
}

export default function Groups() {
  const user = useUser();
  const base = roleBase(user.role);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const state = useApi('/groups');
  const isAdmin = user.role === 'ADMIN';

  const openCreate = () => openModal(({ close }) => <GroupFormModal close={close} onSaved={(r) => navigate(`${base}/groups/${r.id}`)} />);

  // Dashboard "New Ekub group" link opens the dialog directly (?new=1).
  const opened = useRef(false);
  useEffect(() => {
    if (isAdmin && params.get('new') && !opened.current) { opened.current = true; setParams({}, { replace: true }); openCreate(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <PageHead title="Ekub Groups" subtitle="Each group has a fixed contribution amount and cycle; one member receives the pool each round."
        actions={isAdmin ? <button className="btn primary" type="button" onClick={openCreate}>Create group</button> : null} />
      <Async state={state} errorTitle="Could not load groups.">
        {(groups) => (
          <Card>
            <DataTable rows={groups} empty="No groups yet." columns={[
              { label: 'Name', render: (g) => <Link to={`${base}/groups/${g.group_id}`}>{g.name}</Link> },
              { label: 'Cycle', render: (g) => fmt.label(g.cycle_interval) },
              { label: 'Contribution', num: true, render: (g) => fmt.etb(g.contribution_amount) },
              { label: 'Members', num: true, render: (g) => `${g.member_count} / ${g.max_members}` },
              { label: 'Start date', render: (g) => fmt.date(g.start_date) },
              { label: 'Current round', render: (g) => (g.current_round_number ? `Round ${g.current_round_number} of ${g.total_rounds}` : g.total_rounds ? `${g.rounds_drawn} of ${g.total_rounds} drawn` : '-') },
              { label: 'Pool', num: true, render: (g) => (g.current_pool_total !== null ? fmt.etb(g.current_pool_total) : '-') },
              { label: 'Status', render: (g) => <Badge status={g.status} /> },
            ]} />
          </Card>
        )}
      </Async>
    </>
  );
}
