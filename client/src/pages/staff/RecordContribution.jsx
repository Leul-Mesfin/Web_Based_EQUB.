/**
 * Record Contribution Payment (UC-04, Figure 2.18). Designed for speed: the group
 * context is pre-filled, members are found by typeahead, the amount defaults to
 * what the member owes, and the live pool total is shown.
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useApi, useForm } from '../../lib/hooks.js';
import { confirmDialog, toast } from '../../components/feedback.jsx';
import { AlertBox, Async, Badge, BusyButton, Card, Dl, Field, Input, Loading, PageHead, Row, Select } from '../../components/ui.jsx';

export default function RecordContribution() {
  const state = useApi('/rounds/open');
  return <Async state={state}>{(rounds) => <Recorder initialRounds={rounds} />}</Async>;
}

function Receipt({ result, memberName, date }) {
  return (
    <>
      <h4>Contribution receipt</h4>
      {result.contributions.map((c) => (
        <div key={c.receiptNumber}>
          <Row label="Receipt No">{c.receiptNumber}</Row>
          <Row label="Member">{memberName}</Row>
          <Row label="Round">{String(c.roundNumber)}</Row>
          <Row label="Amount">{fmt.etb(c.amount)}</Row>
          {c.penalty ? <Row label="Late penalty">{fmt.etb(c.penalty)}</Row> : null}
          <Row label="Date">{fmt.date(date)}</Row>
          <Row label="Status"><Badge status={c.status === 'ON_TIME' ? 'CONFIRMED' : c.status} text={c.status === 'ON_TIME' ? 'Confirmed' : 'Late'} /></Row>
          <hr className="sep" />
        </div>
      ))}
      <button className="btn block" type="button" onClick={() => Promise.all(result.contributions.map((c) => download(`/contributions/receipts/${c.receiptNumber}/pdf`, `${c.receiptNumber}.pdf`))).catch((e) => toast(e.message, 'error'))}>Print Receipt</button>
    </>
  );
}

function Recorder({ initialRounds }) {
  const [params] = useSearchParams();
  const [rounds, setRounds] = useState(initialRounds);
  const [roundId, setRoundId] = useState(() => (initialRounds.some((r) => String(r.round_id) === params.get('roundId')) ? params.get('roundId') : ''));
  const [search, setSearch] = useState('');
  const [results, setResults] = useState(null); // null = list closed
  const [active, setActive] = useState(-1);
  const [member, setMember] = useState(null); // { m, g, payable } or { loading: true }
  const [receipt, setReceipt] = useState(null);
  const form = useForm({ obligation: '', amount: '', paymentDate: fmt.todayEat() });
  const searchRef = useRef(null);
  const amountRef = useRef(null);
  const round = rounds.find((r) => String(r.round_id) === roundId) || null;

  // Typeahead: members of the selected group matching the search text.
  useEffect(() => {
    const q = search.trim();
    if (!round || !q || (member && search === member.label)) { setResults(null); return undefined; }
    const t = setTimeout(async () => {
      try {
        const list = (await api('/members', { query: { groupId: round.group_id, q } })).slice(0, 12);
        setResults(list); setActive(list.length ? 0 : -1);
      } catch (e) { toast(e.message, 'error'); }
    }, 180);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roundId]);

  const pickRound = (v) => {
    setRoundId(v); setMember(null); setSearch(''); setResults(null);
    if (v) setTimeout(() => searchRef.current && searchRef.current.focus(), 0);
  };

  const setObligation = (payable, id) => {
    const target = payable.find((p) => String(p.roundId) === String(id));
    form.setValues((s) => ({ ...s, obligation: target ? String(target.roundId) : '', amount: target ? fmt.etbInput(target.outstanding) : '' }));
  };

  const choose = async (m) => {
    setResults(null);
    const label = `${m.full_name} (${fmt.memberCode(m.member_id)})`;
    setSearch(label);
    setMember({ loading: true, label });
    try {
      const summary = await api(`/contributions/summary/${m.member_id}`);
      const g = summary.find((s) => s.group.group_id === round.group_id);
      const payable = g ? g.payable : [];
      const pre = payable.find((p) => p.roundId === round.round_id) || payable[0];
      setObligation(payable, pre ? pre.roundId : '');
      setMember({ m, g, payable, label });
      setTimeout(() => { if (amountRef.current) { amountRef.current.focus(); amountRef.current.select(); } }, 0);
    } catch (e) { setMember(null); toast(e.message, 'error'); }
  };

  const onKey = (e) => {
    if (!results) return;
    if (e.key === 'ArrowDown') { setActive(Math.min(active + 1, results.length - 1)); e.preventDefault(); }
    if (e.key === 'ArrowUp') { setActive(Math.max(active - 1, 0)); e.preventDefault(); }
    if (e.key === 'Enter') { e.preventDefault(); if (results[active]) choose(results[active]); }
    if (e.key === 'Escape') setResults(null);
  };

  const submit = async (mode = 'EXACT') => {
    form.clearErrors();
    const target = member && member.payable && member.payable.find((p) => String(p.roundId) === form.values.obligation);
    if (!target) return;
    const v = form.values;
    try {
      const r = await api('/contributions', { method: 'POST', body: { roundId: target.roundId, memberId: member.m.member_id, amount: v.amount.trim(), paymentDate: v.paymentDate, mode } });
      toast(`Payment recorded. Receipt ${r.contributions[0].receiptNumber}.`, 'success');
      setReceipt({ result: r, memberName: member.m.full_name, date: v.paymentDate });
      const fresh = await api('/rounds/open');
      setRounds(fresh.some((x) => x.round_id === round.round_id) ? fresh : [...fresh, { ...round, pool_total: r.poolTotal }]);
      setSearch(''); setMember(null); form.set('amount', '');
      setTimeout(() => searchRef.current && searchRef.current.focus(), 0);
    } catch (e) {
      if (e.status === 409 && e.details && e.details.options) {
        const opt = e.details.options[0];
        const ok = await confirmDialog(opt === 'PARTIAL' ? 'Record as partial payment?' : 'Split across contributions?',
          opt === 'PARTIAL'
            ? `${e.message} Record ${fmt.etb(Math.round(Number(v.amount) * 100))} as a partial payment? The remaining balance stays outstanding.`
            : `${e.message} Split the amount across this round and the member's other outstanding rounds in this group?`,
          { confirmLabel: opt === 'PARTIAL' ? 'Record partial' : 'Split payment' });
        if (ok) await submit(opt);
        return;
      }
      if (!form.fail(e, ['roundId', 'memberId'])) toast(e.message, 'error');
    }
  };

  const ready = member && !member.loading;
  const payable = ready ? member.payable : [];

  return (
    <>
      <PageHead title="Record Contribution Payment" subtitle="Record a cash contribution and issue a receipt. Members paying digitally use Chapa from the Member Portal." />
      <div className="split">
        <Card>
          <div className="card-body">
            <form noValidate autoComplete="off" className="stack" onSubmit={(e) => e.preventDefault()}>
              <Field label="Group and round" error={form.errors.roundId}>
                <Select value={roundId} onChange={(e) => pickRound(e.target.value)} options={[
                  { value: '', label: rounds.length ? 'Select group and round' : 'No rounds are open' },
                  ...rounds.map((r) => ({ value: String(r.round_id), label: `${r.group_name} - Round ${r.round_number} (due ${fmt.date(r.due_date)})` })),
                ]} />
              </Field>
              <div className="field typeahead">
                <label htmlFor="rc-search">Search Member</label>
                <input id="rc-search" ref={searchRef} className="input" autoComplete="off" placeholder="Search by name or member ID..." disabled={!round}
                  value={search} onChange={(e) => { setSearch(e.target.value); setMember(null); }} onKeyDown={onKey} onBlur={() => setTimeout(() => setResults(null), 150)} />
                {results ? (
                  <div className="typeahead-list" role="listbox">
                    {results.length ? results.map((m, i) => (
                      <div key={m.member_id} className={`typeahead-item${i === active ? ' active' : ''}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); choose(m); }}>
                        <span>{m.full_name}</span><span className="muted small">{fmt.memberCode(m.member_id)}</span>
                      </div>
                    )) : <div className="typeahead-item muted">No matching member in this group.</div>}
                  </div>
                ) : null}
              </div>
              {member && member.loading ? <Loading /> : null}
              {ready ? (
                <div className="card"><div className="card-body">
                  <div className="small muted" style={{ marginBottom: 10 }}>MEMBER DETAILS (READ-ONLY)</div>
                  <Dl items={[
                    ['Name', member.m.full_name], ['ID', fmt.memberCode(member.m.member_id)], ['Group', round.group_name], ['Fixed rate', fmt.etb(round.contribution_amount)],
                    ['Running balance', member.g ? fmt.etb(member.g.cumulativePaid) : '-'], ['State', <Badge status={member.m.state} />],
                  ]} />
                  {!payable.length ? <AlertBox kind="success">This member has no outstanding contribution in this group.</AlertBox> : null}
                </div></div>
              ) : null}
              <Field label="Paying for" hidden={payable.length < 2} error={form.errors.obligation}>
                <Select value={form.values.obligation} onChange={(e) => setObligation(payable, e.target.value)}
                  options={payable.map((p) => ({ value: String(p.roundId), label: `Round ${p.roundNumber} - ${fmt.etb(p.outstanding)}${p.penalty ? ` + ${fmt.etb(p.penalty)} penalty` : ''}${p.overdue ? ' (overdue)' : ''}` }))} />
              </Field>
              <div className="form-grid">
                <Field label="Payment Amount (ETB)" hint="Defaults to the amount owed. Penalties are added automatically." error={form.errors.amount}>
                  <Input ref={amountRef} {...form.bind('amount')} inputMode="decimal" placeholder="0.00" />
                </Field>
                <Field label="Payment Date" error={form.errors.paymentDate}><Input type="date" max={fmt.todayEat()} {...form.bind('paymentDate')} /></Field>
              </div>
              <BusyButton type="submit" className="btn primary block" disabled={!ready || !payable.length} onClick={() => submit()}>Confirm Payment</BusyButton>
            </form>
          </div>
        </Card>
        <div className="stack">
          <Card>
            <div className="kpi">
              {round ? <>
                <div className="label">Round pool total</div>
                <div className="value">{fmt.etb(round.pool_total)}</div>
                <div className="hint">{`${round.group_name}, round ${round.round_number} of ${round.total_rounds} - fixed rate ${fmt.etb(round.contribution_amount)}`}</div>
              </> : null}
            </div>
          </Card>
          <Card title="Receipt preview">
            <div className="card-body">
              <div className="receipt">
                {receipt ? <Receipt {...receipt} /> : <><h4>Contribution receipt</h4><p className="muted small">The receipt appears here after the payment is recorded.</p></>}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
