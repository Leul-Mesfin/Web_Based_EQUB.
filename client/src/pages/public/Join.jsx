/**
 * Public self-registration page (change request 2026-12), opened from a one-time link or QR code.
 *   1. Your details  - identity, contact, payout account (verified with Chapa), password, photos
 *   2. Agreement     - read to the end and accept
 *   3. Sign & submit - signature; the application then waits for staff approval
 */
import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { EMAIL_RE, PHONE_RE, fmt, trimmed } from '../../lib/format.js';
import { useForm, useLoader } from '../../lib/hooks.js';
import { toast } from '../../components/feedback.jsx';
import PhotoPicker from '../../components/PhotoPicker.jsx';
import { AgreementStep, SIGNATURE_KEYS, usePayoutAccount } from '../../components/Registration.jsx';
import SignaturePad from '../../components/SignaturePad.jsx';
import { AlertBox, BusyButton, Card, Dl, Field, Input, Loading, PasswordInput, Stepper, ThemeToggle } from '../../components/ui.jsx';

const STEPS = ['1. Your details', '2. Agreement', '3. Sign & submit'];

function Header({ sub }) {
  return (
    <div className="join-head">
      <div className="auth-logo">E</div>
      <h1>Join Addis Digital Ekub</h1>
      <p className="sub">{sub}</p>
    </div>
  );
}

function Page({ children }) {
  return <><div className="auth-theme"><ThemeToggle /></div><div className="join-page">{children}</div></>;
}

export default function Join() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const state = useLoader(() => api(`/registrations/public/${encodeURIComponent(token)}`), [token]);

  if (state.error) {
    return (
      <Page>
        <Header sub="Member registration" />
        <Card><div className="card-body stack">
          <AlertBox kind="error" title="This link cannot be used.">{state.error.message}</AlertBox>
          <p className="muted">Registration links are given by the Addis Digital Ekub office (Merkato). Each link works for one person, one time.</p>
          <Link className="btn" to="/login">Go to sign in</Link>
        </div></Card>
      </Page>
    );
  }
  if (!state.data) return <Page><Header sub="Member registration" /><Loading /></Page>;
  return <JoinWizard token={token} info={state.data} />;
}

function JoinWizard({ token, info }) {
  const [step, setStep] = useState(1);
  const [acknowledged, setAcknowledged] = useState(false);
  const [photo, setPhoto] = useState('');
  const [idPhoto, setIdPhoto] = useState('');
  const [msg, setMsg] = useState(null);
  const [doneEmail, setDoneEmail] = useState(null);
  const pad = useRef(null);
  const form = useForm({ fullName: '', nationalId: '', dateOfBirth: '', phone: '', email: '', address: '', bankCode: '', accountNumber: '', accountName: '', password: '', confirm: '' });
  const account = usePayoutAccount(form, info.banks,
    (body) => api(`/registrations/public/${encodeURIComponent(token)}/verify-account`, { method: 'POST', body }),
    { idleHint: 'Your winnings are paid to this account. It must be verified.', verifiedText: 'account confirmed.' });
  const g = info.group;
  const d = trimmed(form.values);

  const go = (n) => { setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const validateStep1 = () => {
    const errs = {};
    if (d.fullName.length < 3) errs.fullName = 'Enter your full name.';
    if (d.nationalId.length < 5) errs.nationalId = 'Enter your national ID number.';
    if (!d.dateOfBirth) errs.dateOfBirth = 'Enter your date of birth.';
    if (!PHONE_RE.test(d.phone)) errs.phone = 'Enter an Ethiopian phone number, for example 0911223344.';
    if (!EMAIL_RE.test(d.email)) errs.email = 'Enter a valid email address.';
    if (!photo) errs.photo = 'Add a photo of yourself.';
    if (!idPhoto) errs.idPhoto = 'Add a photo of your ID card.';
    if (!d.bankCode) errs.bankCode = 'Select a bank or wallet.';
    if (!account.verified) errs.accountNumber = 'Verify your payout account before continuing.';
    if (d.password.length < 8 || !/[A-Za-z]/.test(d.password) || !/\d/.test(d.password)) errs.password = 'Use at least 8 characters with letters and numbers.';
    else if (d.password !== d.confirm) errs.confirm = 'The passwords do not match.';
    form.setErrors(errs);
    return !Object.keys(errs).length;
  };

  const next = () => {
    if (step === 1 && validateStep1()) go(2);
    else if (step === 2) { if (!acknowledged) toast('Scroll through and accept the agreement to continue.', 'error'); else go(3); }
  };

  const submit = async () => {
    setMsg(null);
    if (pad.current.isEmpty()) { setMsg({ text: 'Please sign on the signature pad.' }); return; }
    try {
      await api('/registrations/public', { method: 'POST', body: {
        token, fullName: d.fullName, nationalId: d.nationalId, phone: d.phone, email: d.email, address: d.address, dateOfBirth: d.dateOfBirth,
        account: { bankCode: d.bankCode, accountNumber: d.accountNumber, accountName: d.accountName },
        password: form.values.password, photoDataUrl: photo, idPhotoDataUrl: idPhoto,
        signatureDataUrl: pad.current.toDataURL(), textHash: info.contract.hash, acknowledged: true,
      } });
      setDoneEmail(d.email);
      window.scrollTo({ top: 0 });
    } catch (e) {
      const fields = (e.details && e.details.fields) || {};
      if (Object.keys(fields).some((k) => !SIGNATURE_KEYS.includes(k))) { go(1); form.fail(e, ['photo', 'idPhoto']); }
      setMsg({ title: 'Your registration was not sent.', text: e.message });
    }
  };

  if (doneEmail) {
    return (
      <Page>
        <Header sub="Registration sent" />
        <Card><div className="card-body stack">
          <AlertBox kind="success" title="Thank you. Your registration was sent.">
            {`We emailed a confirmation to ${doneEmail}. A Record Officer will check your details and photos. When you are approved you will get another email, and you can sign in with your email address and the password you chose.`}
          </AlertBox>
          <p className="muted">This registration link has now been used and will not work again.</p>
          <Link className="btn primary" to="/login">Go to sign in</Link>
        </div></Card>
      </Page>
    );
  }

  const h3 = (text, first) => <h3 style={{ margin: first ? '14px 0 14px' : '22px 0 12px' }}>{text}</h3>;

  return (
    <Page>
      <Header sub="Fill in your details, read the agreement and sign. It takes about 5 minutes." />
      <div style={{ marginBottom: 14 }}>{msg ? <AlertBox kind="error" title={msg.title}>{msg.text}</AlertBox> : null}</div>
      <section className="card">
        <div className="card-body"><Stepper steps={STEPS} step={step} /></div>
        <div className="card-body">
          {/* Step 1 */}
          <form noValidate autoComplete="on" className={step === 1 ? '' : 'hidden'} onSubmit={(e) => e.preventDefault()}>
            {g ? <AlertBox kind="info" title={`You are joining "${g.name}".`}>{`${fmt.etb(g.contributionAmount)} ${g.cycleInterval.toLowerCase()}, starting ${fmt.date(g.startDate)} (${g.memberCount}/${g.maxMembers} members).`}</AlertBox> : null}
            {h3('Your details', true)}
            <div className="form-grid">
              <Field label="Full name" full error={form.errors.fullName}>
                <Input {...form.bind('fullName')} onChange={(e) => { form.set('fullName', e.target.value); account.syncName(e.target.value); }} placeholder="First, father and grandfather name" autoComplete="name" />
              </Field>
              <Field label="National ID number" error={form.errors.nationalId}><Input {...form.bind('nationalId')} placeholder="As written on your ID card" /></Field>
              <Field label="Date of birth" error={form.errors.dateOfBirth}><Input type="date" max={fmt.todayEat()} {...form.bind('dateOfBirth')} /></Field>
              <Field label="Phone number" error={form.errors.phone}><Input type="tel" placeholder="0911223344" autoComplete="tel" {...form.bind('phone')} /></Field>
              <Field label="Email address" hint="This is your username for signing in. We email your due dates, penalties and lottery results here." error={form.errors.email}>
                <Input type="email" placeholder="you@example.com" autoComplete="email" {...form.bind('email')} />
              </Field>
              <Field label="Address" full optional error={form.errors.address}><Input placeholder="Sub-city, woreda, shop location" autoComplete="street-address" {...form.bind('address')} /></Field>
            </div>
            {h3('Photos')}
            <div className="form-grid">
              <Field label="Your photo (face clearly visible)" error={form.errors.photo}>
                <PhotoPicker value={photo} onChange={setPhoto} buttonText="Take or choose photo" placeholder="Your photo" capture="user" />
              </Field>
              <Field label="Your ID card (front, readable)" error={form.errors.idPhoto}>
                <PhotoPicker value={idPhoto} onChange={setIdPhoto} buttonText="Photo of ID card" placeholder="ID card" capture="environment" />
              </Field>
            </div>
            {h3('Payout account (Chapa)')}
            {account.element}
            {h3('Choose a password')}
            <div className="form-grid">
              <Field label="Password" hint="At least 8 characters with letters and numbers." error={form.errors.password}><PasswordInput {...form.bind('password')} autoComplete="new-password" /></Field>
              <Field label="Confirm password" error={form.errors.confirm}><PasswordInput {...form.bind('confirm')} autoComplete="new-password" /></Field>
            </div>
          </form>

          {/* Step 2 */}
          <div className={step === 2 ? '' : 'hidden'}>
            <h3 style={{ marginBottom: 6 }}>{`Member Agreement ${info.contract.version}`}</h3>
            <p className="small muted" style={{ marginBottom: 12 }}>Read the agreement. It explains your duties, the contribution schedule, late penalties and the lottery.</p>
            <AgreementStep text={info.contract.text} label="Member agreement" accepted={acknowledged} onAccept={setAcknowledged}
              acceptLabel="I have read the Agreement of Duties and Financial Obligations and I accept its terms."
              idleHint="Scroll to the end of the agreement to accept it." readyHint="You may now accept the agreement." />
          </div>

          {/* Step 3 */}
          <div className={step === 3 ? 'stack' : 'hidden'}>
            <h3>Sign and submit</h3>
            <SignaturePad ref={pad} hint="Sign here" />
            <div className="page-actions"><button type="button" className="btn" onClick={() => pad.current.clear()}>Clear signature</button></div>
            {step === 3 ? (
              <div className="receipt">
                <h4>Your registration</h4>
                <Dl items={[['Name', d.fullName], ['National ID', d.nationalId], ['Phone', d.phone], ['Email (username)', d.email],
                  ['Payout account', `${account.bankLabel} ${d.accountNumber}`], ['Group', g ? g.name : 'Assigned by the office']]} />
              </div>
            ) : null}
            <div className="field-hint">After you submit, a Record Officer checks your photos and ID. You will get an email when you are approved.</div>
            <div><BusyButton className="btn primary" onClick={submit}>Submit registration</BusyButton></div>
          </div>
        </div>
        <div className="modal-foot">
          {step > 1 ? <button type="button" className="btn" onClick={() => go(step - 1)}>Back</button> : null}
          {step < 3 ? <button type="button" className="btn primary" onClick={next}>Continue</button> : null}
        </div>
      </section>
      <p className="auth-org">Addis Digital Ekub Association, Merkato, Addis Ababa</p>
    </Page>
  );
}
