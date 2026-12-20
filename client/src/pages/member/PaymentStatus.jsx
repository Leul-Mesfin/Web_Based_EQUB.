/** Return page after Chapa checkout: polls payment status until confirmed (status polling fallback). */
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, download } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { toast } from '../../components/feedback.jsx';
import { AlertBox, Badge, Card, Dl, Loading, Mono, PageHead } from '../../components/ui.jsx';

export default function PaymentStatus() {
  const [params] = useSearchParams();
  const txRef = params.get('tx_ref');
  const [status, setStatus] = useState(null); // API response
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!txRef) return undefined;
    let tries = 0;
    let timer = null;
    let alive = true;
    const check = async () => {
      tries++;
      try {
        const s = await api(`/contributions/payments/${encodeURIComponent(txRef)}`);
        if (!alive) return;
        setStatus(s);
        if (s.status !== 'CONFIRMED' && s.status !== 'ABANDONED' && tries < 20) timer = setTimeout(check, Math.min(1500 * tries, 6000));
      } catch (e) { if (alive) setError(e.message); }
    };
    check();
    return () => { alive = false; clearTimeout(timer); };
  }, [txRef]);

  let body;
  if (!txRef) body = <AlertBox kind="error">No payment reference was provided.</AlertBox>;
  else if (error) body = <AlertBox kind="error" title="Could not check the payment.">{error}</AlertBox>;
  else if (status && status.status === 'CONFIRMED') {
    const c = status.contribution;
    body = (
      <Card><div className="card-body stack">
        <AlertBox kind="success" title="Payment confirmed.">Chapa confirmed your payment and your contribution has been recorded.</AlertBox>
        <Dl items={[['Group', c.group_name], ['Round', c.round_number], ['Amount', fmt.etb(c.amount)], ['Late penalty', Number(c.penalty_amount) ? fmt.etb(c.penalty_amount) : '-'],
          ['Status', <Badge status={c.status} />], ['Receipt', c.receipt_number], ['Chapa tx_ref', <Mono>{txRef}</Mono>], ['Confirmed', fmt.datetime(c.paid_at)]]} />
        <div className="page-actions">
          <button className="btn" type="button" onClick={() => download(`/contributions/receipts/${c.receipt_number}/pdf`, `${c.receipt_number}.pdf`).catch((e) => toast(e.message, 'error'))}>Download receipt</button>
          <Link className="btn primary" to="/member/dashboard">Back to dashboard</Link>
        </div>
      </div></Card>
    );
  } else if (status && status.status === 'ABANDONED') {
    body = (
      <>
        <AlertBox kind="warning" title="Payment not completed.">This checkout expired without a confirmed payment. No contribution was recorded. You can start a new payment.</AlertBox>
        <Link className="btn primary" to="/member/pay">Pay contribution</Link>
      </>
    );
  } else {
    body = (
      <Card><div className="card-body stack">
        <Loading text="Waiting for confirmation from Chapa..." />
        <p className="small muted">Your contribution is recorded only after Chapa confirms the charge. If you closed the Chapa page without paying, the checkout will expire after 24 hours.</p>
        <Link className="btn" to="/member/dashboard">Back to dashboard</Link>
      </div></Card>
    );
  }

  return (
    <>
      <PageHead title="Payment status" subtitle={`Chapa reference ${txRef || '-'}`} />
      {body}
    </>
  );
}
