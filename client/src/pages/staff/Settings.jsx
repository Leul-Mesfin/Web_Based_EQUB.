/**
 * Settings (Admin): business rules (system default + per-group values), scheduler jobs and
 * email delivery. Values are read at request time, so changes apply without a restart.
 */
import { useState } from 'react';
import { api } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useForm, useLoader } from '../../lib/hooks.js';
import { ModalFrame, confirmDialog, openModal, toast } from '../../components/feedback.jsx';
import { AlertBox, Async, Badge, BusyButton, Card, DataTable, Field, Input, PageHead } from '../../components/ui.jsx';

const LABEL = {
  grace_period_days: ['Grace period', 'Days after the due date before an unpaid contribution becomes OVERDUE.'],
  penalty_rate_bp: ['Late penalty (percentage)', 'Basis points of the contribution per late cycle: 500 = 5%. Used when no fixed penalty is set.'],
  penalty_fixed_amount: ['Late penalty (fixed amount)', 'Fixed ETB amount per late cycle. 0 = use the percentage instead.'],
  early_winner_percent: ['Early winner threshold', 'Winners in this first % of rounds need a guarantor before payout.'],
  vote_threshold_percent: ['Group vote approval', 'Share of voting members who must vote YES to give a round to a nominated member.'],
  vote_duration_days: ['Group vote duration', 'Days a group vote stays open.'],
  lottery_draw_time: ['Daily lottery draw time', 'Time (EAT, HH:MM) when the Scheduler runs due draws.'],
  consecutive_overdue_flag: ['Overdue contributions before flagging', 'Consecutive overdue contributions that flag a member for blacklist review.'],
  pending_payment_ttl_hours: ['Chapa checkout expiry', 'Hours before an unpaid Chapa checkout is abandoned.'],
  payment_reminder_days: ['Payment reminder', 'Days before the due date when members get a reminder email.'],
  registration_link_days: ['Registration link validity', 'Days a one-time self-registration link stays valid.'],
};
const ORDER = Object.keys(LABEL);

function show(key, v) {
  if (v === null || v === undefined) return '-';
  switch (key) {
    case 'grace_period_days': return `${v} day(s)`;
    case 'penalty_rate_bp': return `${Number(v) / 100}% per cycle`;
    case 'penalty_fixed_amount': return Number(v) > 0 ? `${fmt.etb(v)} per cycle` : 'Not used';
    case 'early_winner_percent': return `First ${v}% of rounds`;
    case 'vote_threshold_percent': return `${v}% must vote YES`;
    case 'vote_duration_days': return `${v} day(s)`;
    case 'lottery_draw_time': return `${v} EAT`;
    case 'pending_payment_ttl_hours': return `${v} hour(s)`;
    case 'payment_reminder_days': return Number(v) === 0 ? 'On the due date only' : `${v} day(s) before, and on the due date`;
    case 'registration_link_days': return `${v} day(s)`;
    default: return String(v);
  }
}
const editValue = (key, v) => String(key === 'penalty_fixed_amount' ? fmt.etbInput(v) : v ?? '');

function EditRule({ close, s, data, onDone }) {
  const key = s.config_key;
  const perGroup = data.groupRuleKeys.includes(key);
  const own = new Map((data.overrides[key] || []).map((o) => [o.group_id, o.config_value]));
  const hint = key === 'penalty_fixed_amount' ? 'Amount in ETB, for example 50. Enter 0 to use the percentage penalty.' : key === 'penalty_rate_bp' ? '500 = 5%, 1000 = 10%.' : LABEL[key] ? LABEL[key][1] : s.description;
  const form = useForm({ value: editValue(key, s.config_value) });
  const [scope, setScope] = useState('ALL');
  const [groupIds, setGroupIds] = useState([]);

  const submit = async () => {
    const body = { value: form.values.value.trim(), scope: 'ALL' };
    if (perGroup && scope === 'GROUPS') { body.scope = 'GROUPS'; body.groupIds = groupIds; }
    try {
      await api(`/system/settings/${key}`, { method: 'PUT', body });
      toast(body.scope === 'GROUPS' ? `Saved for ${body.groupIds.length} group(s).` : 'Default saved. It applies to every group without its own value.', 'success');
      onDone();
      return false;
    } catch (e) { e.handled = true; if (!form.fail(e, ['scope', 'groupIds'])) toast(e.message, 'error'); return true; }
  };

  return (
    <ModalFrame title={`Change: ${LABEL[key] ? LABEL[key][0] : key}`} close={close} actions={[{ label: 'Cancel' }, { label: 'Save', kind: 'primary', onClick: submit }]}>
      <form noValidate className="stack" onSubmit={(e) => e.preventDefault()}>
        <Field label="Value" hint={hint} error={form.errors.value}><Input {...form.bind('value')} /></Field>
        {perGroup ? (
          <>
            <div className={`field${form.errors.scope ? ' invalid' : ''}`}>
              <label>Apply to</label>
              <label className="check">
                <input type="radio" name="scope" value="ALL" checked={scope === 'ALL'} onChange={() => setScope('ALL')} />
                <span><strong>All groups (default)</strong><span className="muted"> - every group that does not have its own value</span></span>
              </label>
              <label className="check">
                <input type="radio" name="scope" value="GROUPS" checked={scope === 'GROUPS'} onChange={() => setScope('GROUPS')} />
                <span><strong>Only the groups I select</strong></span>
              </label>
              {form.errors.scope ? <div className="field-error">{form.errors.scope}</div> : null}
            </div>
            <div className={`scope-groups${scope === 'ALL' ? ' hidden' : ''}${form.errors.groupIds ? ' field invalid' : ''}`}>
              {data.groups.length ? data.groups.map((g) => (
                <label key={g.group_id} className="check">
                  <input type="checkbox" checked={groupIds.includes(g.group_id)} onChange={(e) => setGroupIds((l) => (e.target.checked ? [...l, g.group_id] : l.filter((x) => x !== g.group_id)))} />
                  <span><strong>{g.name}</strong><span className="muted">{` - ${fmt.label(g.status)}${own.has(g.group_id) ? `, now ${show(key, own.get(g.group_id))}` : ''}`}</span></span>
                </label>
              )) : <div className="muted">There are no open or running groups.</div>}
              {form.errors.groupIds ? <div className="field-error">{form.errors.groupIds}</div> : null}
            </div>
          </>
        ) : null}
      </form>
    </ModalFrame>
  );
}

export default function Settings() {
  const state = useLoader(() => Promise.all([api('/system/rules'), api('/system/jobs'), api('/chapa/mode'), api('/system/email')]), []);
  const reload = state.reload;

  const removeOverride = async (key, groupId, groupName) => {
    if (!(await confirmDialog('Use the default again', `Remove the own value of "${groupName}" for this rule? The group will follow the default.`, { confirmLabel: 'Remove' }))) return;
    try { await api(`/system/settings/${key}/groups/${groupId}`, { method: 'DELETE' }); toast('Group now follows the default.', 'success'); reload(); } catch (e) { toast(e.message, 'error'); }
  };

  const run = async (job) => {
    if (!(await confirmDialog('Run job now', `Run "${job.label}" now? Scheduled jobs normally run automatically.`, { confirmLabel: 'Run now' }))) return;
    try { const r = await api(`/system/jobs/${job.name}/run`, { method: 'POST' }); toast(`${job.label}: ${r.message}`, 'success', 9000); } catch (e) { toast(e.message, 'error'); }
    reload();
  };

  const testEmail = async () => {
    try {
      const r = await api('/system/email/test', { method: 'POST' });
      toast(r.console ? `Email is not configured, so the test message was printed in the server console (to ${r.to}).` : `Test email sent to ${r.to}. Check the inbox (and spam folder).`, r.console ? 'info' : 'success', 9000);
    } catch (e) { toast(e.message, 'error', 10000); }
  };

  return (
    <>
      <PageHead title="Settings" subtitle={'Business rules apply without a restart. Rules marked "per group" can have a different value for selected groups.'} />
      <Async state={state} errorTitle="Could not load settings.">
        {([data, jobs, mode, email]) => {
          const groupName = new Map(data.groups.map((g) => [g.group_id, g.name]));
          const rows = [...data.settings].filter((s) => LABEL[s.config_key]).sort((a, b) => ORDER.indexOf(a.config_key) - ORDER.indexOf(b.config_key));
          return (
            <>
              {mode.mode !== 'live'
                ? <AlertBox kind="info" title="Chapa sandbox simulator is active.">Payments and transfers use the local sandbox simulator. Set CHAPA_MODE=live with Chapa API keys in the server environment to use the real gateway.</AlertBox>
                : <AlertBox kind="success">Chapa gateway: live API mode.</AlertBox>}
              <Card title="Business rules">
                <DataTable rows={rows} columns={[
                  { label: 'Rule', render: (s) => <div><strong>{LABEL[s.config_key][0]}</strong><div className="small muted">{LABEL[s.config_key][1]}</div></div> },
                  { label: 'Default (all groups)', render: (s) => <strong>{show(s.config_key, s.config_value)}</strong> },
                  { label: 'Groups with their own value', render: (s) => {
                    if (!data.groupRuleKeys.includes(s.config_key)) return <span className="small muted">System-wide</span>;
                    const own = data.overrides[s.config_key] || [];
                    if (!own.length) return <span className="small muted">None</span>;
                    return (
                      <div className="rule-overrides">
                        {own.map((o) => {
                          const name = groupName.get(o.group_id) || `Group #${o.group_id}`;
                          return (
                            <span key={o.group_id} className="chip">
                              {`${name}: ${show(s.config_key, o.config_value)}`}
                              <button type="button" aria-label="Remove group value" title="Use the default for this group" onClick={() => removeOverride(s.config_key, o.group_id, name)}>×</button>
                            </span>
                          );
                        })}
                      </div>
                    );
                  } },
                  { label: '', cls: 'actions', render: (s) => <button className="btn sm" type="button" onClick={() => openModal(({ close }) => <EditRule close={close} s={s} data={data} onDone={reload} />)}>Change</button> },
                ]} />
              </Card>
              <Card title="Email delivery">
                <div className="card-body stack">
                  {email.enabled
                    ? <AlertBox kind="success" title="Email is on.">Members receive emails for due payments, penalties, lottery results, payouts, votes and registration. Staff receive password links.</AlertBox>
                    : <AlertBox kind="warning" title="Email is not configured.">Messages are printed in the server console instead of being sent. Add SMTP_USER and SMTP_PASS (a Gmail App Password) to .env and restart the server.</AlertBox>}
                  <div><BusyButton className="btn sm" onClick={testEmail}>Send test email</BusyButton></div>
                </div>
              </Card>
              <Card title="Scheduler jobs" subtitle="These run automatically: penalties 00:00, backup 01:00, reminders 08:00, rounds hourly, payments every 2 minutes, lottery at the draw time (EAT).">
                <DataTable rows={jobs.jobs} columns={[
                  { label: 'Job', key: 'label' },
                  { label: 'State', render: (j) => (j.running ? <Badge status="RUNNING" /> : <Badge status="SCHEDULED" text="Idle" />) },
                  { label: '', cls: 'actions', render: (j) => <button className="btn sm" type="button" onClick={() => run(j)}>Run now</button> },
                ]} />
              </Card>
            </>
          );
        }}
      </Async>
    </>
  );
}
