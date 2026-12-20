/** Member: view the signed contract (text, hash, signature). */
import { api } from '../../lib/api.js';
import { fmt } from '../../lib/format.js';
import { useLoader } from '../../lib/hooks.js';
import { SignatureImage } from '../../components/ProtectedImage.jsx';
import { AlertBox, Async, Badge, Card, Dl, Mono, PageHead } from '../../components/ui.jsx';

export default function MyContract() {
  const state = useLoader(() => Promise.all([api('/members/me'), api('/contracts/templates/member')]), []);
  return (
    <>
      <PageHead title="My Contract" subtitle="Your electronically signed Member Agreement of Duties and Financial Obligations." />
      <Async state={state} errorTitle="Could not load your contract.">
        {([m, tpl]) => {
          const c = (m.contracts || []).find((x) => x.status === 'SIGNED');
          return (
            <>
              {c ? (
                <Card title="Signature record">
                  <div className="card-body grid grid-2">
                    <Dl items={[['Contract', `#${c.contract_id} (${c.template_version})`], ['Status', <Badge status={c.status} />], ['Signed (EAT)', fmt.datetime(c.signed_at)],
                      ['Text fingerprint (SHA-256)', <Mono>{c.contract_text_hash}</Mono>],
                      ['Matches current template', c.contract_text_hash === tpl.hash ? 'Yes' : 'No - you signed an earlier version']]} />
                    <div><SignatureImage signatureRef={c.signature_image_ref} alt="Your signature" /></div>
                  </div>
                </Card>
              ) : <AlertBox kind="warning" title="No signed contract on record.">Visit the Merkato office to sign your contract.</AlertBox>}
              <Card title="Agreement text"><div className="card-body"><div className="contract-text">{tpl.text}</div></div></Card>
            </>
          );
        }}
      </Async>
    </>
  );
}
