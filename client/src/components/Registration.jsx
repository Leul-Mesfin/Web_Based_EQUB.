/**
 * Parts shared by the two registration wizards: the desk registration by staff (UC-02) and
 * the public self-registration page (change request 2026-12).
 */
import { useState } from 'react';
import { toast } from './feedback.jsx';
import { BusyButton, Checkbox, ContractBox, Field, Input, Select } from './ui.jsx';

/**
 * Payout account with Chapa verification (BR-M-02). The form must hold bankCode,
 * accountNumber and accountName. verify(body) calls the server and returns
 * { verified, bankName, reason }.
 * Returns { verified, element, bankLabel, syncName } - call syncName(fullName) when the full
 * name changes: the account holder name follows it until the user edits that field.
 */
export function usePayoutAccount(form, banks, verify, { idleHint, verifiedText }) {
  const [verifiedKey, setVerifiedKey] = useState(null);
  const [touchedName, setTouchedName] = useState(false);
  const [bankName, setBankName] = useState('');
  const v = form.values;
  const keyOf = (x) => `${x.bankCode}|${x.accountNumber.trim()}|${x.accountName.trim()}`;
  const verified = verifiedKey !== null && verifiedKey === keyOf(v);

  const run = async () => {
    form.clearErrors();
    const body = { bankCode: v.bankCode, accountNumber: v.accountNumber.trim(), accountName: v.accountName.trim() };
    try {
      const r = await verify(body);
      if (r.verified) { setVerifiedKey(keyOf(v)); setBankName(r.bankName); } else { setVerifiedKey(null); form.setErrors({ accountNumber: r.reason }); }
    } catch (e) { if (!form.fail(e)) toast(e.message, 'error'); }
  };

  const status = verified
    ? <><span className="badge green">Verified</span>{` ${bankName} ${verifiedText}`}</>
    : verifiedKey !== null ? 'Account details changed. Verify again.' : idleHint;

  const element = (
    <div className="form-grid">
      <Field label="Bank or mobile wallet" error={form.errors.bankCode}>
        <Select {...form.bind('bankCode')} options={[{ value: '', label: 'Select bank or wallet' }, ...banks.map((b) => ({ value: b.id, label: `${b.name}${b.type === 'WALLET' ? ' (mobile wallet)' : ''}` }))]} />
      </Field>
      <Field label="Account / wallet number" error={form.errors.accountNumber}>
        <Input {...form.bind('accountNumber')} inputMode="numeric" placeholder="Account or wallet number" />
      </Field>
      <Field label="Account holder name" error={form.errors.accountName}>
        <Input {...form.bind('accountName')} placeholder="Name on the account" onChange={(e) => { setTouchedName(true); form.set('accountName', e.target.value); }} />
      </Field>
      <div className="field">
        <label>&nbsp;</label>
        <BusyButton className="btn" onClick={run}>Verify account</BusyButton>
        <div className="field-hint">{status}</div>
      </div>
    </div>
  );
  const bank = banks.find((b) => String(b.id) === String(v.bankCode));
  const bankLabel = bank ? `${bank.name}${bank.type === 'WALLET' ? ' (mobile wallet)' : ''}` : '';
  const syncName = (fullName) => { if (!touchedName) form.set('accountName', fullName); };
  return { verified, element, bankLabel, syncName };
}

/** Agreement text that must be scrolled to the end before it can be accepted (FR-2.3). */
export function AgreementStep({ text, accepted, onAccept, acceptLabel, readyHint, idleHint, label }) {
  const [atEnd, setAtEnd] = useState(false);
  return (
    <>
      <ContractBox text={text} label={label} onEnd={() => setAtEnd(true)} />
      <div style={{ marginTop: 14 }}>
        <Checkbox checked={accepted} disabled={!atEnd} onChange={(e) => onAccept(e.target.checked)} label={acceptLabel} />
      </div>
      <div className="field-hint">{atEnd ? readyHint : idleHint}</div>
    </>
  );
}

/** Keys of server field errors that belong to the signature step, not the details step. */
export const SIGNATURE_KEYS = ['signature', 'signatureDataUrl'];
