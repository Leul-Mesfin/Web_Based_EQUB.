/**
 * Contract Registration Workflow (UC-02, Figure 2.17):
 *   1. Member Details  - identity, payout account (verified with Chapa), group admission
 *   2. Terms Review    - the contract must be scrolled to the end and acknowledged
 *   3. Sign & Submit   - canvas signature, persisted with the contract in one transaction
 */
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, roleBase } from '../../lib/api.js';
import { EMAIL_RE, PHONE_RE, fmt, trimmed } from '../../lib/format.js';
import { useForm, useLoader } from '../../lib/hooks.js';
import { toast } from '../../components/feedback.jsx';
import PhotoPicker from '../../components/PhotoPicker.jsx';
import { AgreementStep, SIGNATURE_KEYS, usePayoutAccount } from '../../components/Registration.jsx';
import { useUser } from '../../components/Shell.jsx';
import SignaturePad from '../../components/SignaturePad.jsx';
import { AlertBox, Async, BusyButton, Card, Dl, Field, Input, Mono, PageHead, Stepper } from '../../components/ui.jsx';

const STEPS = ['1. Member Details', '2. Terms Review', '3. Sign & Submit'];

export default function Register() {
  const state = useLoader(() => Promise.all([api('/chapa/banks'), api('/groups', { query: { status: 'OPEN' } }), api('/contracts/templates/member')]), []);
  return <Async state={state}>{([banks, groups, template]) => <RegisterWizard banks={banks} groups={groups} template={template} />}</Async>;
}

function Done({ r, d }) {
  const user = useUser();
  const base = roleBase(user.role);
  return (
    <>
      <PageHead title="Member registered" subtitle="The member record, signed contract, payout account and group admission were saved in one transaction." />
      <Card title="Confirmation">
        <div className="card-body stack">
          <AlertBox kind="success" title={`${d.fullName} is now an active member.`}>{`Member ID ${r.memberCode}. Contract #${r.contractId} signed.`}</AlertBox>
          <Dl items={[['Member number', r.memberCode], ['Username (email)', r.username], ['Temporary password', <Mono>{r.temporaryPassword}</Mono>]]} />
          <AlertBox kind="warning" title="Give the temporary password to the member now.">It is shown only once. The member signs in with their email address and should change the password after the first sign-in. A welcome email was sent.</AlertBox>
          <div className="page-actions no-print">
            <button className="btn" type="button" onClick={() => window.print()}>Print</button>
            <Link className="btn" to={`${base}/members/${r.memberId}`}>View member</Link>
            {base === '/admin'
              ? <Link className="btn primary" to="/admin/members">Back to members</Link>
              : <a className="btn primary" href="/officer/register">Register another member</a>}
          </div>
        </div>
      </Card>
    </>
  );
}

function RegisterWizard({ banks, groups, template }) {
  const [step, setStep] = useState(1);
  const [acknowledged, setAcknowledged] = useState(false);
  const [groupIds, setGroupIds] = useState([]);
  const [photo, setPhoto] = useState('');
  const [idPhoto, setIdPhoto] = useState('');
  const [idChecked, setIdChecked] = useState('');
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(null);
  const pad = useRef(null);
  const form = useForm({ fullName: '', nationalId: '', dateOfBirth: '', phone: '', email: '', address: '', bankCode: '', accountNumber: '', accountName: '' });
  const account = usePayoutAccount(form, banks, (body) => api('/chapa/verify-account', { method: 'POST', body }),
    { idleHint: 'The payout account must be verified before registration (BR-M-02).', verifiedText: 'account confirmed by Chapa account lookup.' });
  const d = trimmed(form.values);

  if (done) return <Done r={done.r} d={done.d} />;

  const go = (n) => { setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  // National ID uniqueness and blacklist check when the field loses focus.
  const checkId = async () => {
    const v = d.nationalId;
    if (v.length < 5 || v === idChecked) return;
    try {
      await api('/members/validate', { method: 'POST', body: { nationalId: v } });
      setIdChecked(v);
      form.setErrors((e) => ({ ...e, nationalId: undefined }));
    } catch (e) { form.fail(e); }
  };

  const validateStep1 = () => {
    const errs = {};
    if (d.fullName.length < 3) errs.fullName = 'Enter the member\'s full name.';
    if (d.nationalId.length < 5) errs.nationalId = 'Enter a valid national ID number.';
    if (!d.dateOfBirth) errs.dateOfBirth = 'Enter the date of birth.';
    if (!PHONE_RE.test(d.phone)) errs.phone = 'Enter an Ethiopian phone number, for example 0911223344.';
    if (!EMAIL_RE.test(d.email)) errs.email = 'Enter a valid email address.';
    if (!d.bankCode) errs.bankCode = 'Select a bank or wallet.';
    if (!account.verified) errs.accountNumber = 'Verify the payout account before continuing.';
    if (!groupIds.length) errs.groupIds = 'Select at least one Equb group.';
    form.setErrors(errs);
    return !Object.keys(errs).length;
  };

  const next = async () => {
    if (step === 1) {
      if (!validateStep1()) return;
      try { await api('/members/validate', { method: 'POST', body: { nationalId: d.nationalId } }); } catch (e) { form.fail(e); toast(e.message, 'error'); return; }
      go(2);
    } else if (step === 2) {
      if (!acknowledged) { toast('The member must scroll through and accept the agreement.', 'error'); return; }
      go(3);
    }
  };

  const persist = async () => {
    setMsg(null);
    if (pad.current.isEmpty()) { setMsg({ text: 'A valid signature is required. Ask the member to sign on the pad.' }); return; }
    try {
      const r = await api('/members', { method: 'POST', body: {
        fullName: d.fullName, nationalId: d.nationalId, phone: d.phone, email: d.email, address: d.address, dateOfBirth: d.dateOfBirth,
        account: { bankCode: d.bankCode, accountNumber: d.accountNumber, accountName: d.accountName }, groupIds,
        signatureDataUrl: pad.current.toDataURL(), textHash: template.hash, acknowledged: true,
        photoDataUrl: photo || undefined, idPhotoDataUrl: idPhoto || undefined,
      } });
      setDone({ r, d });
      window.scrollTo({ top: 0 });
    } catch (e) {
      const fields = (e.details && e.details.fields) || {};
      if (Object.keys(fields).some((k) => !SIGNATURE_KEYS.includes(k))) { go(1); form.fail(e, ['groupIds', 'photo', 'idPhoto']); }
      setMsg({ title: 'Registration was not saved.', text: e.message });
    }
  };

  const toggleGroup = (gid, on) => setGroupIds((list) => (on ? [...list, gid] : list.filter((x) => x !== gid)));
  const h3 = (text, first) => <h3 style={{ margin: first ? '0 0 14px' : '22px 0 12px' }}>{text}</h3>;

  return (
    <>
      <PageHead title="Contract Registration Workflow" subtitle="Enter member details, manage contract terms acceptance, and capture an electronic signature." />
      <div style={{ marginBottom: 14 }}>{msg ? <AlertBox kind="error" title={msg.title}>{msg.text}</AlertBox> : null}</div>
      <section className="card">
        <div className="card-body"><Stepper steps={STEPS} step={step} /></div>
        <div className="card-body">
          {/* Step 1 */}
          <form noValidate autoComplete="off" className={step === 1 ? '' : 'hidden'} onSubmit={(e) => e.preventDefault()}>
            {h3('1. Member Details', true)}
            <div className="form-grid">
              <Field label="Full name" full error={form.errors.fullName}>
                <Input {...form.bind('fullName')} onChange={(e) => { form.set('fullName', e.target.value); account.syncName(e.target.value); }} placeholder="First, father and grandfather name" />
              </Field>
              <Field label="National ID number" hint="Checked for uniqueness and against the blacklist." error={form.errors.nationalId}>
                <Input {...form.bind('nationalId')} onBlur={checkId} placeholder="Government-issued ID number" />
              </Field>
              <Field label="Date of birth" error={form.errors.dateOfBirth}><Input type="date" max={fmt.todayEat()} {...form.bind('dateOfBirth')} /></Field>
              <Field label="Phone number" error={form.errors.phone}><Input type="tel" placeholder="0911223344" {...form.bind('phone')} /></Field>
              <Field label="Email address" hint="Used as the portal username, and for due-date, penalty and lottery emails." error={form.errors.email}>
                <Input type="email" placeholder="The member signs in with this email" {...form.bind('email')} />
              </Field>
              <Field label="Address" full optional error={form.errors.address}><Input placeholder="Sub-city, woreda, shop location" {...form.bind('address')} /></Field>
            </div>
            {h3('Photos')}
            <div className="form-grid">
              <Field label="Member photo" optional error={form.errors.photo}><PhotoPicker value={photo} onChange={setPhoto} buttonText="Take or choose photo" placeholder="Member photo" capture="user" /></Field>
              <Field label="ID card" optional error={form.errors.idPhoto}><PhotoPicker value={idPhoto} onChange={setIdPhoto} buttonText="Photo of ID card" placeholder="ID card" capture="environment" /></Field>
            </div>
            {h3('Payout account (Chapa)')}
            {account.element}
            {h3('Equb group admission')}
            <div className={`field${form.errors.groupIds ? ' invalid' : ''}`}>
              <div className="stack">
                {!groups.length ? <AlertBox kind="warning">There are no groups accepting members. An Admin must create a group first.</AlertBox> : null}
                {groups.map((g) => {
                  const full = g.member_count >= g.max_members;
                  return (
                    <label key={g.group_id} className="check">
                      <input type="checkbox" disabled={full} checked={groupIds.includes(g.group_id)} onChange={(e) => toggleGroup(g.group_id, e.target.checked)} />
                      <span><strong>{g.name}</strong><span className="muted">{` - ${fmt.etb(g.contribution_amount)} ${g.cycle_interval.toLowerCase()}, ${g.member_count}/${g.max_members} members, starts ${fmt.date(g.start_date)}${full ? ' (full)' : ''}`}</span></span>
                    </label>
                  );
                })}
              </div>
              {form.errors.groupIds ? <div className="field-error">{form.errors.groupIds}</div> : null}
            </div>
          </form>

          {/* Step 2 */}
          <div className={step === 2 ? '' : 'hidden'}>
            <div className="page-head">
              <div><h3>2. Contract Terms</h3><p className="small">{`Member Agreement ${template.version}. The member must read the agreement before signing (FR-2.3).`}</p></div>
              <span className={`badge ${acknowledged ? 'green' : 'gray'}`}>{`Accepted: ${acknowledged ? 'Yes' : 'No'}`}</span>
            </div>
            <AgreementStep text={template.text} accepted={acknowledged} onAccept={setAcknowledged}
              acceptLabel="The member has read the Agreement of Duties and Financial Obligations and accepts its terms."
              idleHint="Scroll to the end of the agreement to enable acceptance." readyHint="The member may now accept the agreement." />
          </div>

          {/* Step 3 */}
          <div className={step === 3 ? '' : 'hidden'}>
            <h3 style={{ marginBottom: 12 }}>3. Member Signature</h3>
            <div className="split">
              <div>
                <SignaturePad ref={pad} hint="Member signature" />
                <div className="page-actions" style={{ marginTop: 10 }}><button className="btn" type="button" onClick={() => pad.current.clear()}>Clear Signature</button></div>
              </div>
              <div>
                {step === 3 ? (
                  <div className="receipt">
                    <h4>Registration summary</h4>
                    <Dl items={[
                      ['Name', d.fullName], ['National ID', d.nationalId], ['Phone', d.phone], ['Payout account', `${account.bankLabel} ${d.accountNumber}`],
                      ['Groups', groups.filter((g) => groupIds.includes(g.group_id)).map((g) => g.name).join(', ')], ['Contract', `${template.version}, accepted`],
                    ]} />
                  </div>
                ) : null}
                <div className="field-hint">Clicking Persist Contract captures the signature as a PNG and saves the member, contract, signature, payout account and group admission in one transaction.</div>
                <BusyButton className="btn primary" style={{ marginTop: 12 }} onClick={persist}>Persist Contract</BusyButton>
              </div>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          {step > 1 ? <button type="button" className="btn" onClick={() => go(step - 1)}>Back</button> : null}
          {step < 3 ? <BusyButton className="btn primary" onClick={next}>Continue</BusyButton> : null}
        </div>
      </section>
    </>
  );
}
