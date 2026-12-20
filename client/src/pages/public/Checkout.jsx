/**
 * Local Chapa sandbox checkout (CHAPA_MODE=sandbox-sim). Stands in for the hosted Chapa
 * checkout page during development: the member chooses telebirr, CBE Birr, bank transfer or
 * card, and a signed charge.success webhook is sent to the API server exactly as Chapa would.
 */
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { AlertBox, BusyButton, Loading, Mono, Row } from '../../components/ui.jsx';
import { AuthFrame } from './Login.jsx';

const BASE = '/api/v1/chapa-sim';
const METHODS = [['telebirr', 'telebirr'], ['cbebirr', 'CBE Birr'], ['bank', 'Bank transfer'], ['card', 'Debit card']];

async function load(txRef) {
  const res = await fetch(`${BASE}/checkout/${encodeURIComponent(txRef || '')}`);
  const data = await res.json();
  if (!res.ok) throw new Error((data.error && data.error.message) || 'Unknown checkout.');
  return data;
}

export default function Checkout() {
  const [params] = useSearchParams();
  const txRef = params.get('tx_ref');
  const state = useLoader(() => load(txRef), [txRef]);
  const [chosen, setChosen] = useState('telebirr');
  const [error, setError] = useState(null);

  const frame = (children) => (
    <AuthFrame title="Chapa Checkout" sub="Sandbox simulator - no real money is moved" logo="C" logoStyle={{ background: '#7dc400' }} themeToggle={false}>
      {children}
    </AuthFrame>
  );

  if (state.error) return frame(<AlertBox kind="error">{state.error.message}</AlertBox>);
  if (!state.data) return frame(<Loading />);
  const info = state.data;
  if (info.status !== 'PENDING') {
    return frame(<><AlertBox kind="info">{`This checkout is ${info.status.toLowerCase()}.`}</AlertBox><a className="btn block" href={info.returnUrl}>Return to Ekub</a></>);
  }

  const pay = async () => {
    setError(null);
    const res = await fetch(`${BASE}/checkout/${encodeURIComponent(txRef)}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method: chosen }) });
    const data = await res.json();
    if (!res.ok) { setError((data.error && data.error.message) || 'Payment failed.'); return; }
    location.href = data.returnUrl;
  };

  return frame(
    <>
      <div className="receipt" style={{ marginBottom: 16 }}>
        <Row label="Merchant">Addis Digital Ekub Association</Row>
        <Row label="Payer">{info.payer}</Row>
        <Row label="For">{info.description}</Row>
        <Row label="Reference"><Mono>{info.txRef}</Mono></Row>
        <Row label="Amount"><strong>{fmt.etb(info.amount)}</strong></Row>
      </div>
      <h3>Choose a payment method</h3>
      <div className="small muted">&nbsp;</div>
      <div className="pay-methods">
        {METHODS.map(([v, label]) => (
          <label key={v} className={`pay-method${v === chosen ? ' selected' : ''}`}>
            <input type="radio" name="m" value={v} checked={v === chosen} onChange={() => setChosen(v)} />{label}
          </label>
        ))}
      </div>
      {error ? <AlertBox kind="error">{error}</AlertBox> : null}
      <BusyButton className="btn primary block" style={{ marginTop: 18 }} onClick={pay}>{`Pay ${fmt.etb(info.amount)}`}</BusyButton>
      <a className="btn ghost block" style={{ marginTop: 8 }} href={info.returnUrl}>Cancel and return</a>
    </>,
  );
}
