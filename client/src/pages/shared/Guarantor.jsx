/**
 * Guarantor co-signature for early winners (FR-6.2, FR-6.3, BR-G-02, BR-G-03).
 * Used by the member (own record) or by a Record Officer / Admin with ?memberId=.
 */
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { fmt, trimmed } from '../../lib/format.js';
import { useForm, useLoader } from '../../lib/hooks.js';
import { AgreementStep } from '../../components/Registration.jsx';
import { useUser } from '../../components/Shell.jsx';
import SignaturePad from '../../components/SignaturePad.jsx';
import { AlertBox, Async, BusyButton, Card, Dl, Field, Input, Mono, PageHead } from '../../components/ui.jsx';

const Head = () => <PageHead title="Guarantor co-signature" subtitle="Early winners (first 30% of rounds) must nominate a guarantor who accepts joint liability before the payout is released." />;

export default function Guarantor() {
  const user = useUser();
  const [params] = useSearchParams();
  const isMember = user.role === 'MEMBER';
  const memberId = isMember ? user.memberId : Number(params.get('memberId'));
  const state = useLoader(() => Promise.all([
    api(isMember ? '/members/me' : `/members/${memberId}`),
    api('/payouts', isMember ? undefined : { query: { memberId } }),
    api('/contracts/templates/guarantor'),
  ]), [memberId]);

  return (
    <Async state={state} errorTitle="Could not load guarantor information.">
      {([m, payouts, tpl]) => {
        const signed = (m.contracts || []).find((c) => c.status === 'SIGNED' && c.guarantor_signed_at);
        const early = payouts.find((p) => p.is_early_winner && ['PENDING_APPROVAL', 'CANCELLED', 'DISBURSEMENT_FAILED', 'APPROVED'].includes(p.status));
        if (signed) {
          return (
            <>
              <Head />
              <Card title="Guarantor on record">
                <div className="card-body stack">
                  <AlertBox kind="success" title="A guarantor has co-signed.">The payout can now be reviewed by the Equb Manager.</AlertBox>
                  <Dl items={[['Guarantor', signed.guarantor_name], ['Phone', signed.guarantor_phone], ['Co-signed (EAT)', fmt.datetime(signed.guarantor_signed_at)], ['Agreement hash', <Mono>{signed.guarantor_text_hash}</Mono>]]} />
                </div>
              </Card>
            </>
          );
        }
        if (!early) {
          return (
            <>
              <Head />
              <Card><div className="card-body"><AlertBox kind="info" title="No guarantor is required.">{`${isMember ? 'You do' : `${m.full_name} does`} not have an early-winner payout awaiting release.`}</AlertBox></div></Card>
            </>
          );
        }
        return <CoSign memberId={memberId} early={early} tpl={tpl} doneHref={isMember ? '/member/dashboard' : `${roleBase(user.role)}/members/${memberId}`} />;
      }}
    </Async>
  );
}

function CoSign({ memberId, early, tpl, doneHref }) {
  const form = useForm({ fullName: '', nationalId: '', phone: '', dateOfBirth: '', address: '' });
  const [accepted, setAccepted] = useState(false);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(false);
  const pad = useRef(null);

  const submit = async () => {
    form.clearErrors(); setMsg(null);
    if (!accepted) { setMsg('The guarantor must scroll through and accept the agreement.'); return; }
    if (pad.current.isEmpty()) { setMsg('The guarantor must sign on the pad.'); return; }
    try {
      await api(`/contracts/${memberId}/guarantor`, { method: 'POST', body: { ...trimmed(form.values), acknowledged: true, signatureDataUrl: pad.current.toDataURL(), textHash: tpl.hash } });
      setDone(true);
    } catch (e) { if (!form.fail(e)) setMsg(e.message); }
  };

  if (done) {
    return (
      <>
        <Head />
        <Card><div className="card-body stack">
          <AlertBox kind="success" title="Guarantor co-signature recorded.">The Equb Manager has been notified that the payout can be reviewed.</AlertBox>
          <div><Link className="btn primary" to={doneHref}>Done</Link></div>
        </div></Card>
      </>
    );
  }

  return (
    <>
      <Head />
      <AlertBox kind="warning" title={`Early winner: ${early.group_name}, round ${early.round_number}.`}>{`The payout of ${fmt.etb(early.pool_total)} is blocked until the guarantor co-signs (BR-G-03).`}</AlertBox>
      <Card title="1. Guarantor details">
        <div className="card-body">
          <form className="form-grid" noValidate onSubmit={(e) => e.preventDefault()}>
            <Field label="Guarantor full name" error={form.errors.fullName}><Input {...form.bind('fullName')} /></Field>
            <Field label="Guarantor national ID" hint="Must not be guaranteeing another active early winner (BR-G-02)." error={form.errors.nationalId}><Input {...form.bind('nationalId')} /></Field>
            <Field label="Phone number" error={form.errors.phone}><Input type="tel" placeholder="0911223344" {...form.bind('phone')} /></Field>
            <Field label="Date of birth" error={form.errors.dateOfBirth}><Input type="date" max={fmt.todayEat()} {...form.bind('dateOfBirth')} /></Field>
            <Field label="Address" full optional error={form.errors.address}><Input {...form.bind('address')} /></Field>
          </form>
        </div>
      </Card>
      <Card title="2. Guarantor agreement">
        <div className="card-body">
          <AgreementStep text={tpl.text} accepted={accepted} onAccept={setAccepted}
            acceptLabel="The guarantor has read the agreement and accepts joint liability for the member's remaining contributions."
            idleHint="Scroll to the end of the agreement to enable acceptance." readyHint="The guarantor may now accept the agreement." />
        </div>
      </Card>
      <Card title="3. Guarantor signature">
        <div className="card-body stack">
          <SignaturePad ref={pad} hint="Guarantor signature" />
          <div className="page-actions">
            <button className="btn" type="button" onClick={() => pad.current.clear()}>Clear signature</button>
            <BusyButton className="btn primary" onClick={submit}>Submit co-signature</BusyButton>
          </div>
          {msg ? <AlertBox kind="error">{msg}</AlertBox> : null}
        </div>
      </Card>
    </>
  );
}
